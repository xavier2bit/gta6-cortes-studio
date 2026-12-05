const express = require('express');
const path = require('path');
const fs = require('fs');
const { getVideoInfo, getSubtitles, downloadSegment } = require('./lib/downloader');
const { findViralMoments } = require('./lib/ai_moments');
const { renderClip } = require('./lib/renderer');
const { inspectVideoQA, generateContactSheet } = require('./lib/qa_checker');
const { renderFromBrief, approveCut, rejectCut, resetCutToPending, validateBrief, getRenderHistory, getJobStatus, cleanupInterruptedJobs } = require('./lib/brief_renderer');
const { resolveVideoPath, getRegisteredVideos } = require('./lib/video_resolver');
const connectorManager = require('./lib/connectors');
const { getCatalog, upsertCandidates, filterCatalog, linkLocalFile, runAnalysisOnCandidate } = require('./lib/ingestion_pipeline');
const liveCutsOrchestrator = require('./lib/live_cuts_orchestrator');
const config = require('./lib/config');

// Saneamento automático na inicialização: recupera jobs que ficaram interrompidos por crash/desligamento
cleanupInterruptedJobs();

const RESEARCH_PY_BIN = fs.existsSync(path.join(process.env.USERPROFILE || 'C:\\Users\\Admin', '.cortes-de-live', 'ambiente', 'Scripts', 'python.exe'))
  ? path.join(process.env.USERPROFILE || 'C:\\Users\\Admin', '.cortes-de-live', 'ambiente', 'Scripts', 'python.exe')
  : 'python';

const app = express();
const PORT = process.env.PORT || 3333;

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));
app.use('/output', express.static(config.paths.output));
app.use('/assets', express.static(config.paths.assets));

let cachedSubtitles = {};

// 1. API: Get & Update Brand Settings
app.get('/api/brand', (req, res) => {
  try {
    const brand = JSON.parse(fs.readFileSync(path.join(__dirname, 'brand.json'), 'utf8'));
    res.json({ success: true, brand });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/brand', (req, res) => {
  try {
    const current = JSON.parse(fs.readFileSync(path.join(__dirname, 'brand.json'), 'utf8'));
    const updated = { ...current, ...req.body };
    fs.writeFileSync(path.join(__dirname, 'brand.json'), JSON.stringify(updated, null, 2), 'utf8');
    config.brand = updated;
    res.json({ success: true, brand: updated });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 2. API: Analyze video and return metadata + viral moments
app.post('/api/analyze', async (req, res) => {
  try {
    const { url } = req.body;
    if (!url) return res.status(400).json({ error: 'URL do vídeo é obrigatória' });

    console.log(`[API] Analisando vídeo: ${url}`);
    const info = await getVideoInfo(url);
    const subtitles = await getSubtitles(url);
    cachedSubtitles[info.id] = subtitles;

    const viralMoments = findViralMoments(subtitles, { targetCount: 6 });

    res.json({
      success: true,
      info,
      moments: viralMoments,
      hasSubtitles: subtitles.length > 0
    });
  } catch (err) {
    console.error('[API] Erro ao analisar:', err);
    res.status(500).json({ error: err.message });
  }
});

// 3. API: Render clip with V2 intelligent controls & QA checks
app.post('/api/render', async (req, res) => {
  try {
    const brand = config.brand || require('./brand.json');
    const {
      url,
      videoId,
      model = 'split',
      startSec,
      durationSec = 15,
      hookText,
      badgeText = brand.display_name,
      channelTag = brand.handle,
      newsTitle,
      newsCategory = 'GG NO CHAT • ANÁLISE EDITORIAL',
      lofiVolume = 0.08,
      fontName = 'Bebas Neue',
      framePreset = (model === 'split' ? 'vice_pink' : (model === 'web' ? 'wide_16x9' : 'subtle_dark')),
      pipMode = false,
      gameplayCrop = { x: 0.07, y: 0.23, w: 0.50, h: 0.77 }
    } = req.body;

    if (!url && !fs.existsSync('hd_clip.mp4')) {
      return res.status(400).json({ error: 'URL ou vídeo fonte não encontrado' });
    }

    const subtitles = (videoId && cachedSubtitles[videoId]) ? cachedSubtitles[videoId] : [];
    const timestamp = Date.now();
    const clipFilename = `v2_${model}_${startSec || 600}s_${timestamp}.mp4`;
    const tempRawClip = path.join(config.paths.temp, `raw_${clipFilename}`);
    const finalOutputPath = path.join(config.paths.output, clipFilename);

    let sourcePath = tempRawClip;

    // Use local HD clip if url is Davy Jones test clip and hd_clip.mp4 exists
    if (fs.existsSync('hd_clip.mp4') && (!url || url.includes('chge7GrCNc0'))) {
      sourcePath = path.resolve('hd_clip.mp4');
      console.log(`[API] Utilizando clipe HD local pré-carregado: ${sourcePath}`);
    } else {
      console.log(`[API] Baixando trecho de ${startSec}s (${durationSec}s)...`);
      await downloadSegment(url, parseFloat(startSec), parseFloat(durationSec), tempRawClip);
    }

    console.log(`[API V2] Renderizando modelo: ${model} com normalização -16 LUFS...`);
    await renderClip({
      inputVideoPath: sourcePath,
      model,
      outputPath: finalOutputPath,
      subtitles,
      clipStartSec: parseFloat(startSec || 600),
      clipDurationSec: parseFloat(durationSec || 15),
      hookText: hookText || 'LUCIA NA CELA: "CARACA, QUE ISSO?"',
      badgeText: badgeText || brand.display_name,
      channelTag: channelTag || brand.handle,
      newsTitle: newsTitle || hookText || 'LUCIA NA CELA: DETALHES DE LEONIDA',
      newsCategory,
      lofiVolume: parseFloat(lofiVolume),
      fontName,
      framePreset,
      pipMode,
      gameplayCrop
    });

    if (sourcePath === tempRawClip) {
      try { fs.unlinkSync(tempRawClip); } catch (_) {}
    }

    // Run automated QA check
    console.log(`[API V2] Executando auditoria QA e gerando Contact Sheet...`);
    const qa = await inspectVideoQA(finalOutputPath, {
      sourceUrl: url || 'https://www.youtube.com/watch?v=chge7GrCNc0',
      sourceIn: startSec || 600,
      sourceOut: (startSec || 600) + durationSec,
      brandHandle: channelTag || brand.handle
    });

    const sheetFilename = `contact_sheet_${timestamp}.jpg`;
    const sheetPath = path.join(config.paths.output, sheetFilename);
    await generateContactSheet(finalOutputPath, sheetPath);

    res.json({
      success: true,
      videoUrl: `/output/${clipFilename}`,
      contactSheetUrl: `/output/${sheetFilename}`,
      filename: clipFilename,
      qa
    });
  } catch (err) {
    console.error('[API] Erro ao renderizar:', err);
    res.status(500).json({ error: err.message });
  }
});

// 4. API: Get Latest QA Report
app.get('/api/qa', (req, res) => {
  try {
    const qaReportPath = path.join(config.paths.output, 'qa_report.json');
    if (fs.existsSync(qaReportPath)) {
      const data = JSON.parse(fs.readFileSync(qaReportPath, 'utf8'));
      return res.json({ success: true, data });
    }
    res.json({ success: false, message: 'Nenhum relatório QA gerado ainda.' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 5. API: List Generated Clips
app.get('/api/clips', (req, res) => {
  try {
    fs.mkdirSync(config.paths.output, { recursive: true });
    const files = fs.readdirSync(config.paths.output)
      .filter(f => f.endsWith('.mp4'))
      .map(f => {
        const stats = fs.statSync(path.join(config.paths.output, f));
        return {
          filename: f,
          url: `/output/${f}`,
          sizeMB: (stats.size / (1024 * 1024)).toFixed(1),
          createdAt: stats.mtime
        };
      })
      .sort((a, b) => b.createdAt - a.createdAt);

    res.json({ clips: files });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 6. API: Radar de Highlights - Get Current Highlights & Heatmap
app.get('/api/radar/highlights', (req, res) => {
  try {
    const radarPath = path.join(config.paths.output, 'radar_highlights.json');
    const benchPath = path.join(config.paths.output, 'benchmark_57min_report.json');

    if (fs.existsSync(radarPath)) {
      const data = JSON.parse(fs.readFileSync(radarPath, 'utf8'));
      return res.json({ success: true, data });
    } else if (fs.existsSync(benchPath)) {
      const data = JSON.parse(fs.readFileSync(benchPath, 'utf8'));
      return res.json({ success: true, data });
    }
    res.json({ success: false, message: 'Nenhuma varredura do Radar realizada ainda.' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 7. API: Radar de Highlights - Trigger Scan
app.post('/api/radar/scan', async (req, res) => {
  try {
    const { videoPath, video_path, videoId, chatUrl, maxDuration = 3600 } = req.body;
    const target = videoPath || video_path || videoId;

    if (!target) {
      return res.status(400).json({
        error: 'Parâmetro de vídeo não informado. Selecione ou informe o arquivo de vídeo para executar o Radar.',
        requested: null,
        checkedPaths: []
      });
    }

    const resolved = resolveVideoPath(target);
    if (!resolved.valid) {
      const statusCode = resolved.error.includes('não suportado') ? 400 : 404;
      return res.status(statusCode).json({
        error: resolved.error,
        requested: resolved.requested,
        checkedPaths: resolved.checkedPaths
      });
    }

    const inputPath = resolved.resolvedPath;
    const outputPath = path.join(config.paths.output, 'radar_highlights.json');
    const pythonBin = RESEARCH_PY_BIN;

    console.log(`[Radar] Iniciando varredura multimodal em: ${inputPath} (Solicitado: '${target}')`);

    const args = [
      path.join(__dirname, 'engine', 'highlight_detector.py'),
      '--input', inputPath,
      '--output', outputPath,
      '--ffmpeg', config.bin.ffmpeg,
      '--ffprobe', config.bin.ffprobe
    ];

    if (chatUrl) {
      args.push('--chat', chatUrl);
    }
    if (maxDuration && Number(maxDuration) > 0) {
      args.push('--max-duration', String(maxDuration));
    }

    const { spawn } = require('child_process');
    const proc = spawn(pythonBin, args, {
      cwd: __dirname,
      env: { ...process.env, PYTHONUTF8: '1', PYTHONIOENCODING: 'utf-8' }
    });

    let stdout = '';
    let stderr = '';
    proc.stdout.on('data', d => { stdout += d.toString(); });
    proc.stderr.on('data', d => { stderr += d.toString(); });

    proc.on('close', code => {
      if (code === 0 && fs.existsSync(outputPath)) {
        try {
          const results = JSON.parse(fs.readFileSync(outputPath, 'utf8'));
          return res.json({ success: true, data: results, video_resolved: inputPath });
        } catch (e) {
          return res.status(500).json({ error: 'Erro ao analisar JSON de saída do Radar' });
        }
      } else {
        console.error('[Radar Error]', stderr || stdout);
        return res.status(500).json({ error: `Radar falhou com código ${code}: ${stderr || stdout}` });
      }
    });
  } catch (err) {
    console.error('[Radar] Erro ao disparar varredura:', err);
    res.status(500).json({ error: err.message });
  }
});

// ==========================================
// 7.1 RADAR DE HIGHLIGHTS MULTIPLATAFORMA V2
// ==========================================

// Status das plataformas e credenciais
app.get('/api/radar/platforms/status', (req, res) => {
  try {
    const status = connectorManager.getConnectorsStatus();
    res.json({ success: true, platforms: status });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Pesquisa automática nas plataformas
app.post('/api/radar/search', async (req, res) => {
  try {
    const { platforms, query, keywords, hashtags, category, periodDays, limit, order, regionCode, relevanceLanguage, pageToken, forceRefresh } = req.body;
    
    // Suporte a período numérico ou "all" (sem filtro temporal)
    let parsedPeriod = 30;
    if (periodDays === 0 || periodDays === '0' || periodDays === 'all') {
      parsedPeriod = 0;
    } else if (periodDays !== undefined && periodDays !== null) {
      parsedPeriod = parseInt(periodDays, 10);
    }

    const searchResult = await connectorManager.searchAll({
      platforms: platforms || ['youtube'],
      query: query || keywords,
      keywords,
      hashtags,
      category,
      periodDays: parsedPeriod,
      limit: limit ? parseInt(limit, 10) : 10,
      order: order || 'relevance',
      regionCode: regionCode || 'BR',
      relevanceLanguage: relevanceLanguage || 'pt',
      pageToken: pageToken || '',
      forceRefresh: Boolean(forceRefresh)
    });

    let upsertResult = { added: 0, updated: 0, total: 0 };
    if (searchResult.items && searchResult.items.length > 0) {
      upsertResult = upsertCandidates(searchResult.items);
    }

    res.json({
      success: true,
      total_items: searchResult.total_items,
      items: searchResult.items,
      platform_reports: searchResult.platform_reports,
      catalog_sync: upsertResult
    });
  } catch (err) {
    console.error('[Radar] Erro na pesquisa multiplataforma:', err.message);
    res.status(500).json({ error: err.message });
  }
});

// Validação de chave da YouTube Data API v3
app.post('/api/radar/youtube/validate-key', async (req, res) => {
  try {
    const { apiKey } = req.body;
    const ytConnector = connectorManager.getConnector('youtube');
    if (!ytConnector) {
      return res.status(500).json({ error: 'Conector YouTube não inicializado.' });
    }
    const result = await ytConnector.validateApiKey(apiKey);
    res.json({ success: result.valid, ...result });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Auditoria e validação de links manuais (sem persistir imediatamente)
app.post('/api/radar/links/audit', async (req, res) => {
  try {
    const { links } = req.body;
    if (!links) {
      return res.status(400).json({ error: 'Nenhum link fornecido para validação.' });
    }
    const audited = await connectorManager.parseAndAuditLinks(links);
    res.json({
      success: true,
      count: audited.length,
      links: audited
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Importação e normalização de links manuais para o catálogo
app.post('/api/radar/links/import', async (req, res) => {
  try {
    const { links } = req.body;
    if (!links) {
      return res.status(400).json({ error: 'Nenhum link fornecido para importação.' });
    }
    const audited = await connectorManager.parseAndAuditLinks(links);
    const validCandidates = audited
      .filter(l => l.metadata && l.video_id)
      .map(l => l.metadata);

    const upsertResult = upsertCandidates(validCandidates);
    res.json({
      success: true,
      audited,
      catalog_sync: upsertResult
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Consulta do catálogo de candidatos
app.get('/api/radar/catalog', (req, res) => {
  try {
    const items = filterCatalog(req.query);
    res.json({ success: true, count: items.length, items });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Vinculação de arquivo local físico a um candidato do catálogo
app.post('/api/radar/link-local-file', (req, res) => {
  try {
    const { platform, videoId, localPathOrName, provenance_status, verified_evidence, reason, local_duration } = req.body;
    if (!platform || !videoId || !localPathOrName) {
      return res.status(400).json({ error: 'Campos platform, videoId e localPathOrName são obrigatórios.' });
    }
    const result = linkLocalFile(platform, videoId, localPathOrName, {
      provenance_status,
      verified_evidence,
      reason,
      local_duration
    });
    if (!result.success) {
      return res.status(400).json(result);
    }
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Análise multimodal real de um candidato do catálogo
app.post('/api/radar/analyze-candidate', async (req, res) => {
  try {
    const { platform, videoId, maxDuration } = req.body;
    if (!platform || !videoId) {
      return res.status(400).json({ error: 'Campos platform e videoId são obrigatórios.' });
    }
    const result = await runAnalysisOnCandidate(platform, videoId, { maxDuration });
    if (!result.success) {
      return res.status(400).json(result);
    }
    res.json(result);
  } catch (err) {
    console.error('[Radar] Erro ao analisar candidato:', err);
    res.status(500).json({ error: err.message });
  }
});

// ==========================================
// 7.2 GERADOR INTELIGENTE DE CORTES DE LIVE
// ==========================================

// Iniciar fluxo inteligente de cortes de uma live/vídeo com ingestão automática para VIDEOS RAIZ/
app.post('/api/radar/live-cuts/start', async (req, res) => {
  try {
    const { platform, videoId, maxCuts, maxAnalysisDuration, sourcePath } = req.body;
    if (!platform || !videoId) {
      return res.status(400).json({ error: 'Parâmetros platform e videoId são obrigatórios.' });
    }
    const result = await liveCutsOrchestrator.startLiveCutsJob(platform, videoId, { maxCuts, maxAnalysisDuration, sourcePath });
    if (!result.success && (result.requires_local_file || result.requires_manual_action)) {
      return res.status(400).json(result);
    }
    res.json(result);
  } catch (err) {
    console.error('[Radar LiveCuts] Erro ao iniciar job:', err);
    res.status(500).json({ error: err.message });
  }
});

// Consultar status de um job de corte de live por ID
app.get('/api/radar/live-cuts/status/:job_id', (req, res) => {
  try {
    const job = liveCutsOrchestrator.getJobStatus(req.params.job_id);
    if (!job) {
      return res.status(404).json({ success: false, error: 'Job de corte de live não encontrado.' });
    }
    res.json({ success: true, job });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Consultar status e histórico de cortes de um candidato específico
app.get('/api/radar/live-cuts/candidate/:platform/:videoId', (req, res) => {
  try {
    const { platform, videoId } = req.params;
    const result = liveCutsOrchestrator.getCandidateLiveCutsStatus(platform, videoId);
    res.json({ success: true, ...result });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Aprovação humana de um corte da live (dispara limpeza segura automática se todos os cortes foram decididos)
app.post('/api/radar/live-cuts/approve', (req, res) => {
  try {
    const { corte_id, approver, notes = 'Aprovado na revisão editorial da Live', job_id } = req.body;
    if (!corte_id || !approver) {
      return res.status(400).json({ error: 'Parâmetros corte_id e approver são obrigatórios.' });
    }
    const result = liveCutsOrchestrator.approveLiveCut(corte_id, approver.trim(), notes, job_id);
    res.json({ success: true, message: `Corte '${corte_id}' aprovado formalmente.`, ...result });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Reprovação humana de um corte da live (dispara limpeza segura automática se todos os cortes foram decididos)
app.post('/api/radar/live-cuts/reject', (req, res) => {
  try {
    const { corte_id, operator, reason = 'Reprovado na revisão editorial da Live', job_id } = req.body;
    if (!corte_id || !operator || !reason) {
      return res.status(400).json({ error: 'Parâmetros corte_id, operator e reason são obrigatórios.' });
    }
    const result = liveCutsOrchestrator.rejectLiveCut(corte_id, operator.trim(), reason.trim(), job_id);
    res.json({ success: true, message: `Corte '${corte_id}' reprovado formalmente.`, ...result });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Encerramento formal da revisão de uma live e disparo de limpeza segura
app.post('/api/radar/live-cuts/conclude-review', (req, res) => {
  try {
    const { job_id, operator = 'Operador' } = req.body;
    if (!job_id) {
      return res.status(400).json({ error: 'Parâmetro job_id é obrigatório.' });
    }
    const result = liveCutsOrchestrator.concludeLiveReview(job_id, operator);
    if (!result.success) {
      return res.status(400).json(result);
    }
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Limpeza segura manual/re-tentativa para um job específico
app.post('/api/radar/live-cuts/cleanup', (req, res) => {
  try {
    const { job_id } = req.body;
    if (!job_id) {
      return res.status(400).json({ error: 'Parâmetro job_id é obrigatório.' });
    }
    const result = liveCutsOrchestrator.cleanupSourceAfterReview(job_id);
    if (!result.success) {
      return res.status(400).json(result);
    }
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ==========================================
// 8. API: GTA VI VIRAL RESEARCH LAB
// ==========================================

const RESEARCH_SCRIPT = path.resolve(__dirname, 'engine', 'research_lab.py');
const HYBRID_SCRIPT = path.resolve(__dirname, 'engine', 'hybrid_search_engine.py');

// 8.1 Categorias canônicas
app.get('/api/research/categories', (req, res) => {
  res.json({
    success: true,
    categories: [
      "Epic Moments",
      "Funny Moments",
      "Police Chases",
      "Unexpected Moments",
      "GTA VI Chaos",
      "Fails",
      "Insane Gameplay"
    ]
  });
});

// 8.2 Pesquisa inteligente com filtros (Manual & Híbrida)
app.post('/api/research/search', (req, res) => {
  try {
    const { category, query, limit = 8, minViews = 0, period = '30d', onlyVertical = false } = req.body;
    let proc;
    const { spawnSync } = require('child_process');

    if (query) {
      // Modo Manual via HybridSearchEngine
      const args = [HYBRID_SCRIPT, 'search', query, '--json', '--period', period, '--limit', String(limit)];
      if (minViews) args.push('--min-views', String(minViews));
      if (onlyVertical) args.push('--only-vertical');

      proc = spawnSync(RESEARCH_PY_BIN, args, {
        encoding: 'utf-8',
        env: { ...process.env, PYTHONUTF8: '1', PYTHONIOENCODING: 'utf-8' },
        maxBuffer: 50 * 1024 * 1024
      });
      if (proc.status !== 0) {
        return res.status(500).json({ error: proc.stderr || 'Falha na pesquisa manual' });
      }
      const parsed = JSON.parse(proc.stdout);
      return res.json({ success: true, count: parsed.total_retornados, data: parsed.results, meta: parsed });
    } else {
      // Busca por categoria via ResearchLab com cache
      const args = [RESEARCH_SCRIPT, 'search', '--json', '--limit', String(limit)];
      if (category) args.push('--category', category);
      if (minViews) args.push('--min-views', String(minViews));

      proc = spawnSync(RESEARCH_PY_BIN, args, {
        encoding: 'utf-8',
        env: { ...process.env, PYTHONUTF8: '1', PYTHONIOENCODING: 'utf-8' },
        maxBuffer: 50 * 1024 * 1024
      });
      if (proc.status !== 0) {
        return res.status(500).json({ error: proc.stderr || 'Falha na pesquisa do Research Lab' });
      }
      const results = JSON.parse(proc.stdout);
      return res.json({ success: true, count: results.length, data: results });
    }
  } catch (err) {
    console.error('[ResearchLab Error]', err);
    res.status(500).json({ error: err.message });
  }
});

// 8.2b Pesquisa Automática nas 7 Categorias Canônicas (Modo A)
app.post('/api/research/auto', (req, res) => {
  try {
    const { period = '30d', limitPerCat = 3, minViews = 0, onlyVertical = true } = req.body;
    const { spawnSync } = require('child_process');
    const args = [HYBRID_SCRIPT, 'auto', '--json', '--period', period, '--limit-per-cat', String(limitPerCat)];
    if (minViews) args.push('--min-views', String(minViews));
    if (onlyVertical) args.push('--only-vertical');

    const proc = spawnSync(RESEARCH_PY_BIN, args, {
      encoding: 'utf-8',
      env: { ...process.env, PYTHONUTF8: '1', PYTHONIOENCODING: 'utf-8' },
      maxBuffer: 50 * 1024 * 1024
    });

    if (proc.status !== 0) {
      return res.status(500).json({ error: proc.stderr || 'Falha na busca automática' });
    }

    const parsed = JSON.parse(proc.stdout);
    res.json({ success: true, ...parsed });
  } catch (err) {
    console.error('[ResearchLab Auto Error]', err);
    res.status(500).json({ error: err.message });
  }
});

// 8.2c Ranqueamento do Banco Relacional (SQLite)
app.get('/api/research/ranking', (req, res) => {
  try {
    const { orderBy = 'score', category, period = '30d', minViews = 0, limit = 20, onlyVertical } = req.query;
    const { spawnSync } = require('child_process');
    const args = [HYBRID_SCRIPT, 'ranking', '--json', '--order-by', orderBy, '--limit', String(limit)];
    if (category) args.push('--category', category);
    if (period && period !== 'all') args.push('--period', period);
    if (minViews) args.push('--min-views', String(minViews));
    if (onlyVertical === 'true') args.push('--only-vertical');

    const proc = spawnSync(RESEARCH_PY_BIN, args, {
      encoding: 'utf-8',
      env: { ...process.env, PYTHONUTF8: '1', PYTHONIOENCODING: 'utf-8' },
      maxBuffer: 50 * 1024 * 1024
    });

    if (proc.status !== 0) {
      return res.status(500).json({ error: proc.stderr || 'Falha ao buscar ranking' });
    }

    const ranking = JSON.parse(proc.stdout);
    res.json({ success: true, count: ranking.length, ranking });
  } catch (err) {
    console.error('[ResearchLab Ranking Error]', err);
    res.status(500).json({ error: err.message });
  }
});

// 8.2d Ficha de Oportunidade Inicial (7 Pontos Analíticos)
app.get('/api/research/opportunity/:id', (req, res) => {
  try {
    const { id } = req.params;
    const { spawnSync } = require('child_process');
    const proc = spawnSync(RESEARCH_PY_BIN, [HYBRID_SCRIPT, 'opportunity', id, '--json'], {
      encoding: 'utf-8',
      env: { ...process.env, PYTHONUTF8: '1', PYTHONIOENCODING: 'utf-8' },
      maxBuffer: 50 * 1024 * 1024
    });

    if (proc.status !== 0) {
      return res.status(500).json({ error: proc.stderr || 'Falha ao gerar ficha de oportunidade' });
    }

    const ficha = JSON.parse(proc.stdout);
    res.json({ success: true, ficha });
  } catch (err) {
    console.error('[Opportunity Error]', err);
    res.status(500).json({ error: err.message });
  }
});

// 8.3 Análise e geração de Dossier / Ficha
app.post('/api/research/analyze', (req, res) => {
  try {
    const { url } = req.body;
    if (!url) return res.status(400).json({ error: 'URL ou ID é obrigatório' });

    const { spawnSync } = require('child_process');
    const proc = spawnSync(RESEARCH_PY_BIN, [RESEARCH_SCRIPT, 'analyze', url], {
      encoding: 'utf-8',
      env: { ...process.env, PYTHONUTF8: '1', PYTHONIOENCODING: 'utf-8' },
      maxBuffer: 50 * 1024 * 1024
    });

    if (proc.status !== 0) {
      return res.status(500).json({ error: proc.stderr || 'Falha ao analisar referência' });
    }

    // Procura o ID extraído para carregar o arquivo de dossier salvo
    const match = proc.stdout.match(/data\/research_lab\/dossiers\/([^\s]+)\.dossier\.json/);
    if (match) {
      const dossierFile = path.resolve(__dirname, 'data', 'research_lab', 'dossiers', `${match[1]}.dossier.json`);
      if (fs.existsSync(dossierFile)) {
        const dossier = JSON.parse(fs.readFileSync(dossierFile, 'utf8'));
        return res.json({ success: true, dossier });
      }
    }

    res.json({ success: true, message: 'Ficha gerada com sucesso', rawOutput: proc.stdout });
  } catch (err) {
    console.error('[ResearchLab Analyze Error]', err);
    res.status(500).json({ error: err.message });
  }
});

// 8.4 Listar Fichas e Dossiers Salvos
app.get('/api/research/dossiers', (req, res) => {
  try {
    const dossiersDir = path.resolve(__dirname, 'data', 'research_lab', 'dossiers');
    if (!fs.existsSync(dossiersDir)) {
      return res.json({ success: true, dossiers: [] });
    }

    const files = fs.readdirSync(dossiersDir).filter(f => f.endsWith('.dossier.json'));
    const dossiers = files.map(f => {
      try {
        const d = JSON.parse(fs.readFileSync(path.join(dossiersDir, f), 'utf8'));
        return {
          id: d.referencia.id,
          url: d.referencia.url,
          titulo: d.referencia.titulo_original,
          canal: d.referencia.canal,
          categoria: d.referencia.categoria_atribuida,
          score: d.score_potencial_relativo.score_composto,
          classificacao: d.score_potencial_relativo.classificacao,
          views: d.metricas_reais_observadas.view_count,
          data_coleta: d.referencia.data_coleta_utc
        };
      } catch (e) {
        return null;
      }
    }).filter(Boolean);

    res.json({ success: true, count: dossiers.length, dossiers });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 8.5 Obter um Dossier específico
app.get('/api/research/dossier/:id', (req, res) => {
  try {
    const file = path.resolve(__dirname, 'data', 'research_lab', 'dossiers', `${req.params.id}.dossier.json`);
    if (!fs.existsSync(file)) {
      return res.status(404).json({ error: 'Ficha de referência não encontrada' });
    }
    const dossier = JSON.parse(fs.readFileSync(file, 'utf8'));
    res.json({ success: true, dossier });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ============================================================================
// 9. ENDPOINTS DA FASE 2: MOTOR DE INTELIGÊNCIA AUDIOVISUAL (STUDIO V2)
// ============================================================================

// 9.1 Listar Vídeos Próprios / Autorizados Disponíveis no Workspace
app.get('/api/audiovisual/videos', (req, res) => {
  try {
    const videos = getRegisteredVideos();
    res.json({ success: true, count: videos.length, videos });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Alias para o Radar de Highlights
app.get('/api/radar/videos', (req, res) => {
  try {
    const videos = getRegisteredVideos();
    res.json({ success: true, count: videos.length, videos });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 9.2 Iniciar Análise Audiovisual de um Vídeo
app.post('/api/audiovisual/analyze', (req, res) => {
  try {
    const { video_path, videoPath, max_duration, no_cache } = req.body;
    const target = video_path || videoPath;
    if (!target) {
      return res.status(400).json({ error: 'Parâmetro video_path é obrigatório.' });
    }

    const resolved = resolveVideoPath(target);
    if (!resolved.valid) {
      return res.status(404).json({ error: resolved.error, requested: resolved.requested, checkedPaths: resolved.checkedPaths });
    }
    const resolvedPath = resolved.resolvedPath;

    const { spawnSync } = require('child_process');
    const runnerScript = path.resolve(__dirname, 'engine', 'run_audiovisual_pipeline.py');

    const args = [runnerScript, '--video', resolvedPath];
    if (max_duration && Number(max_duration) > 0) {
      args.push('--max-duration', String(max_duration));
    }
    if (no_cache) {
      args.push('--no-cache');
    }

    console.log(`[Audiovisual] Analisando ativo: ${resolvedPath}...`);
    const proc = spawnSync(RESEARCH_PY_BIN, args, {
      cwd: __dirname,
      encoding: 'utf8',
      maxBuffer: 50 * 1024 * 1024,
      env: { ...process.env, PYTHONUTF8: '1', PYTHONIOENCODING: 'utf-8' }
    });

    if (proc.error) {
      return res.status(500).json({ error: `Falha ao executar pipeline audiovisual: ${proc.error.message}` });
    }

    if (proc.status !== 0) {
      return res.status(500).json({ error: `Erro no pipeline: ${proc.stderr || proc.stdout}` });
    }

    const stdout = proc.stdout || '';
    const match = stdout.match(/JSON_OUTPUT_START\s*([\s\S]*?)\s*JSON_OUTPUT_END/);
    if (!match) {
      return res.status(500).json({ error: 'Saída JSON não encontrada no pipeline.', raw: stdout });
    }

    const result = JSON.parse(match[1]);
    res.json({ success: true, asset_id: result.asset_id, result });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 9.3 Listar Análises Audiovisuais Concluídas
app.get('/api/audiovisual/analyses', (req, res) => {
  try {
    const dataDir = path.resolve(__dirname, 'data', 'audiovisual_intelligence');
    if (!fs.existsSync(dataDir)) {
      return res.json({ success: true, count: 0, analyses: [] });
    }

    const entries = fs.readdirSync(dataDir, { withFileTypes: true });
    const analyses = entries
      .filter(d => d.isDirectory())
      .map(d => {
        const fullFile = path.join(dataDir, d.name, 'full_analysis.json');
        if (fs.existsSync(fullFile)) {
          const content = JSON.parse(fs.readFileSync(fullFile, 'utf8'));
          return {
            asset_id: content.asset_id,
            nome_arquivo: content.metadados_tecnicos.nome_arquivo,
            duracao_segundos: content.metadados_tecnicos.duracao_segundos,
            largura: content.metadados_tecnicos.largura,
            altura: content.metadados_tecnicos.altura,
            orientacao_status: content.metadados_tecnicos.orientacao_status,
            total_highlights: content.highlights ? content.highlights.length : 0,
            top_score: content.highlights && content.highlights[0] ? content.highlights[0].highlight_score : 0.0,
            tempo_processamento_segundos: content.tempo_processamento_segundos
          };
        }
        return null;
      })
      .filter(Boolean);

    res.json({ success: true, count: analyses.length, analyses });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 9.4 Obter Análise Completa de um Ativo
app.get('/api/audiovisual/analysis/:asset_id', (req, res) => {
  try {
    const file = path.resolve(__dirname, 'data', 'audiovisual_intelligence', req.params.asset_id, 'full_analysis.json');
    if (!fs.existsSync(file)) {
      return res.status(404).json({ error: 'Análise audiovisual não encontrada para este asset_id.' });
    }
    const analysis = JSON.parse(fs.readFileSync(file, 'utf8'));
    res.json({ success: true, analysis });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 9.5 Obter Dossiê Editorial de um Highlight
app.get('/api/audiovisual/dossier/:asset_id/:highlight_id', (req, res) => {
  try {
    const file = path.resolve(__dirname, 'data', 'audiovisual_intelligence', req.params.asset_id, 'dossiers', `${req.params.highlight_id}.dossier.json`);
    if (!fs.existsSync(file)) {
      return res.status(404).json({ error: 'Dossiê editorial não encontrado.' });
    }
    const dossier = JSON.parse(fs.readFileSync(file, 'utf8'));
    res.json({ success: true, dossier });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 9.6 Obter Brief de Produção de um Highlight
app.get('/api/audiovisual/brief/:asset_id/:highlight_id', (req, res) => {
  try {
    const file = path.resolve(__dirname, 'data', 'audiovisual_intelligence', req.params.asset_id, 'briefs', `${req.params.highlight_id}.brief.json`);
    if (!fs.existsSync(file)) {
      return res.status(404).json({ error: 'Brief de produção não encontrado.' });
    }
    const brief = JSON.parse(fs.readFileSync(file, 'utf8'));
    res.json({ success: true, brief });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 9.7 Renderizar Corte Vertical 9:16 a partir de Production Brief (Fase 3 & 3.1)
app.post('/api/audiovisual/render', async (req, res) => {
  try {
    const { asset_id, highlight_id, brief: customBrief, customSlug, wait = false } = req.body;
    let targetBrief = customBrief;

    if (!targetBrief) {
      if (!asset_id || !highlight_id) {
        return res.status(400).json({ error: 'É necessário fornecer asset_id e highlight_id ou um brief completo.' });
      }
      const briefPath = path.resolve(__dirname, 'data', 'audiovisual_intelligence', asset_id, 'briefs', `${highlight_id}.brief.json`);
      if (!fs.existsSync(briefPath)) {
        return res.status(404).json({ error: `Brief não encontrado: ${briefPath}` });
      }
      targetBrief = JSON.parse(fs.readFileSync(briefPath, 'utf8'));
    }

    const hlId = targetBrief.highlight_id || targetBrief.brief_id || highlight_id || 'hl1';
    const jobId = `job_${targetBrief.asset_id}_${hlId}_${Date.now()}`;
    console.log(`[API Audiovisual] Iniciando renderização do corte: ${targetBrief.brief_id || highlight_id} (Job: ${jobId})...`);

    if (wait === true || wait === 'true') {
      // Modo Síncrono (aguarda conclusão)
      const renderResult = await renderFromBrief(targetBrief, { customSlug, jobId });
      return res.json({
        success: true,
        job_id: jobId,
        message: 'Corte vertical 9:16 renderizado e auditado com sucesso.',
        result: renderResult
      });
    }

    // Modo Assíncrono com Polling em Tempo Real (Padrão para Dashboard)
    renderFromBrief(targetBrief, { customSlug, jobId }).catch(err => {
      console.error(`[API Audiovisual] Erro assíncrono no job ${jobId}:`, err.message);
    });

    res.json({
      success: true,
      job_id: jobId,
      status: 'Em renderização',
      message: `Renderização iniciada. Acompanhe o progresso em /api/audiovisual/render-status/${jobId}`
    });
  } catch (err) {
    console.error('[API Audiovisual Render Error]', err);
    res.status(500).json({ error: err.message });
  }
});

// 9.7.1 Consultar Status em Tempo Real da Renderização (Fase 3.1)
app.get('/api/audiovisual/render-status/:job_id', (req, res) => {
  try {
    const job = getJobStatus(req.params.job_id);
    if (!job) {
      return res.status(404).json({ success: false, error: 'Job de renderização não encontrado.' });
    }
    res.json({ success: true, job });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 9.8 Listar Cortes Verticais Renderizados (Catálogo de Masters Audiovisuais)
app.get('/api/audiovisual/rendered-cuts', (req, res) => {
  try {
    const mastersDir = path.resolve(__dirname, 'output', 'audiovisual_masters');
    const catalogFile = path.join(mastersDir, 'masters_catalog.json');

    if (!fs.existsSync(catalogFile)) {
      return res.json({ success: true, count: 0, cuts: [] });
    }

    const cuts = JSON.parse(fs.readFileSync(catalogFile, 'utf8'));
    res.json({ success: true, count: cuts.length, cuts });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 9.9 Registrar Aprovação Humana do Corte
app.post('/api/audiovisual/approve-cut', (req, res) => {
  try {
    const { corte_id, approver, notes = 'Aprovado para exportação' } = req.body;
    if (!corte_id) {
      return res.status(400).json({ error: 'Parâmetro corte_id é obrigatório.' });
    }
    if (!approver || typeof approver !== 'string' || approver.trim().length < 2) {
      return res.status(400).json({ error: 'Identificação do operador humano (approver) é obrigatória.' });
    }

    const meta = approveCut(corte_id, approver.trim(), notes);
    res.json({
      success: true,
      message: `Corte '${corte_id}' aprovado formalmente por ${approver}.`,
      meta
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 9.9.1 Registrar Reprovação Humana do Corte (Fase 3.2)
app.post('/api/audiovisual/reject-cut', (req, res) => {
  try {
    const { corte_id, operator, reason = 'Reprovado na revisão editorial' } = req.body;
    if (!corte_id) {
      return res.status(400).json({ error: 'Parâmetro corte_id é obrigatório.' });
    }
    if (!operator || typeof operator !== 'string' || operator.trim().length < 2) {
      return res.status(400).json({ error: 'Identificação do operador humano (operator) é obrigatória.' });
    }
    if (!reason || typeof reason !== 'string' || reason.trim().length < 3) {
      return res.status(400).json({ error: 'Motivo da reprovação (reason) é obrigatório.' });
    }

    const meta = rejectCut(corte_id, operator.trim(), reason.trim());
    res.json({
      success: true,
      message: `Corte '${corte_id}' reprovado formalmente por ${operator}.`,
      meta
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 9.10 Obter Histórico do Ciclo de Vida de Renderização
app.get('/api/audiovisual/render-history', (req, res) => {
  try {
    const history = getRenderHistory();
    res.json({ success: true, count: history.length, history });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`
🌴 GG NO CHAT — GTA 6 CORTES STUDIO V2 INICIADO!
🌐 Acesse no seu navegador: http://localhost:${PORT}
    `);
  });
}

module.exports = app;
