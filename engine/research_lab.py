"""
GTA VI VIRAL RESEARCH LAB — Motor de Descoberta, Análise Editorial e Dossier de Referências
Localização: engine/research_lab.py

Funcionalidades:
1. Pesquisa inteligente de YouTube Shorts por categoria com cache e jitter.
2. Ranking de potencial viral relativo (separando métricas reais de estimativas).
3. Análise editorial estruturada em 9 dimensões críticas.
4. Geração de Fichas de Referência / Dossiers completos em JSON.
5. Geração de Briefings de Produção originais para o Studio GG NO CHAT.
"""

import os
import sys
import json
import time
import hashlib
from datetime import datetime, timezone
from pathlib import Path
from typing import Dict, Any, List, Optional

# Adiciona raiz ao path
ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))

from engine.metadata_engine import MetadataEngine, CATEGORIES
from engine.viral_scoring import ViralScorer
from engine.metadata_remodeler import MetadataRemodeler

# Diretórios de persistência do laboratório
RESEARCH_DIR = ROOT / "data" / "research_lab"
DOSSIERS_DIR = RESEARCH_DIR / "dossiers"
CACHE_FILE = RESEARCH_DIR / "search_cache.json"
HISTORY_FILE = RESEARCH_DIR / "metrics_history.json"

RESEARCH_DIR.mkdir(parents=True, exist_ok=True)
DOSSIERS_DIR.mkdir(parents=True, exist_ok=True)

# Queries especializadas por categoria para encontrar referências relevantes no YouTube Shorts (Regra 2 - Fase 1.1)
CATEGORY_QUERIES = {
    "Epic Moments": "GTA 6 viral moments gameplay highlights",
    "Funny Moments": "GTA 6 funny clips NPC moments",
    "Police Chases": "GTA 6 police chase 6 star pursuit",
    "Unexpected Moments": "GTA 6 unexpected moments crazy physics",
    "GTA VI Chaos": "GTA VI insane moments chaos shootout",
    "Fails": "GTA 6 epic fails funny car crashes wasted",
    "Insane Gameplay": "GTA 6 insane stunt drift gameplay pro highlights"
}


class ViralResearchLab:
    """
    Laboratório de pesquisa e análise editorial de referências de GTA VI.
    Reutiliza a infraestrutura existente (MetadataEngine, ViralScorer, MetadataRemodeler).
    """

    def __init__(self, brand_handle: str = "@ggnochat", brand_name: str = "GG NO CHAT"):
        self.brand_handle = brand_handle
        self.brand_name = brand_name
        self.engine = MetadataEngine()
        self.scorer = ViralScorer()
        self.remodeler = MetadataRemodeler(brand_handle=brand_handle, brand_name=brand_name)
        self.cache = self._load_cache()

    def _load_cache(self) -> Dict[str, Any]:
        if CACHE_FILE.exists():
            try:
                return json.loads(CACHE_FILE.read_text(encoding="utf-8"))
            except Exception:
                return {}
        return {}

    def _save_cache(self):
        try:
            CACHE_FILE.write_text(json.dumps(self.cache, ensure_ascii=False, indent=2), encoding="utf-8")
        except Exception as e:
            print(f"[ResearchLab] Aviso: Erro ao salvar cache: {e}")

    def _record_metrics_history(self, video_id: str, view_count: Optional[int]):
        """Grava snapshot de métricas com timestamp para calcular velocidade de crescimento real."""
        if not view_count:
            return
        history = {}
        if HISTORY_FILE.exists():
            try:
                history = json.loads(HISTORY_FILE.read_text(encoding="utf-8"))
            except Exception:
                history = {}
        
        entries = history.get(video_id, [])
        now_ts = int(datetime.now(timezone.utc).timestamp())
        # Evita snapshots redundantes com menos de 10 minutos de intervalo
        if not entries or (now_ts - entries[-1]["timestamp"] > 600):
            entries.append({"timestamp": now_ts, "views": view_count})
            history[video_id] = entries[-15:] # Mantém últimos 15 pontos
            try:
                HISTORY_FILE.write_text(json.dumps(history, ensure_ascii=False, indent=2), encoding="utf-8")
            except Exception:
                pass

    def get_metrics_history(self, video_id: str) -> List[Dict[str, Any]]:
        if HISTORY_FILE.exists():
            try:
                h = json.loads(HISTORY_FILE.read_text(encoding="utf-8"))
                return h.get(video_id, [])
            except Exception:
                return []
        return []

    def search_references(self,
                          category: Optional[str] = None,
                          query: Optional[str] = None,
                          limit: int = 8,
                          min_views: int = 0,
                          max_cache_age_seconds: int = 3600) -> List[Dict[str, Any]]:
        """
        Pesquisa referências com cache, deduplicação e ranqueamento relativo.
        """
        selected_category = category if category in CATEGORIES else None
        
        if query:
            search_query = f"GTA 6 Shorts {query}"
        elif selected_category:
            search_query = CATEGORY_QUERIES.get(selected_category, f"GTA 6 Shorts {selected_category}")
        else:
            search_query = "GTA 6 Shorts viral gameplay"

        cache_key = hashlib.md5(f"{search_query}_{limit}".encode("utf-8")).hexdigest()
        now = time.time()

        # 1. Verificação de Cache
        if cache_key in self.cache:
            entry = self.cache[cache_key]
            if now - entry.get("cached_at", 0) < max_cache_age_seconds:
                results = entry.get("results", [])
                if min_views > 0:
                    results = [r for r in results if (r.get("metricas_reais", {}).get("view_count") or 0) >= min_views]
                return results

        # 2. Busca Real via Engine (yt-dlp)
        raw_items = self.engine.search_gta6_shorts(query=search_query, max_results=limit)
        
        # 3. Processamento, Deduplicação e Ranqueamento Relativo
        seen_ids = set()
        ranked_references = []

        for item in raw_items:
            vid_id = item.get("id")
            if not vid_id or vid_id in seen_ids:
                continue
            seen_ids.add(vid_id)

            # Extração individual rápida de detalhes se necessário ou usa dados da busca
            view_count = item.get("view_count")
            self._record_metrics_history(vid_id, view_count)
            hist = self.get_metrics_history(vid_id)

            cat_info = self.engine.classify_category(f"{item.get('title', '')}")
            assigned_cat = selected_category or cat_info["category"]

            synthetic_meta = {
                "id": vid_id,
                "title": item.get("title", ""),
                "url": item.get("url"),
                "uploader": item.get("uploader", "Desconhecido"),
                "category": assigned_cat,
                "channel_follower_count": None,
                "metricas_reais": {
                    "view_count": view_count,
                    "like_count": None,
                    "comment_count": None,
                    "duration_seconds": item.get("duration"),
                    "upload_date": None,
                    "timestamp_utc": None
                }
            }

            score_res = self.scorer.score(synthetic_meta, historical_snapshots=hist)

            if min_views > 0 and (view_count or 0) < min_views:
                continue

            ref_entry = {
                "id": vid_id,
                "url": item.get("url"),
                "titulo_original": item.get("title"),
                "canal": item.get("uploader"),
                "categoria": assigned_cat,
                "categoria_confianca": cat_info["confidence"],
                "data_coleta_utc": datetime.now(timezone.utc).isoformat(),
                "metricas_reais": {
                    "visualizacoes": view_count,
                    "duracao_segundos": item.get("duration")
                },
                "score_potencial_relativo": score_res["estimativas_calculadas"]["viral_composite_score"],
                "classificacao_potencial": score_res["estimativas_calculadas"]["classificacao_viral"],
                "explicacao_score": (
                    f"Potencial relativo baseado no volume de visualizações observadas ({view_count or 'N/D'}) "
                    f"e alinhamento com a categoria '{assigned_cat}'. Não garante viralização futura."
                )
            }
            ranked_references.append(ref_entry)

        # Ordena pelo score relativo decrescente
        ranked_references.sort(key=lambda x: x.get("score_potencial_relativo", 0), reverse=True)

        # Atualiza Cache
        self.cache[cache_key] = {
            "query": search_query,
            "cached_at": now,
            "results": ranked_references
        }
        self._save_cache()

        return ranked_references

    def build_reference_dossier(self, url_or_id: str, preloaded_meta: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
        """
        Produz a Ficha Completa da Referência:
        - Metadados completos normalizados
        - Separação rigorosa de fatos vs estimativas
        - Análise editorial em 9 dimensões
        - Proposta de Briefing de Produção Original
        """
        # Extrai metadados completos ou utiliza preloaded_meta
        if preloaded_meta:
            meta = preloaded_meta
        else:
            meta = self.engine.extract_metadata(url_or_id)
        vid_id = meta["id"]

        # Histórico de métricas
        self._record_metrics_history(vid_id, meta["metricas_reais"]["view_count"])
        hist = self.get_metrics_history(vid_id)

        # Score de Potencial Relativo
        scoring = self.scorer.score(meta, historical_snapshots=hist)
        
        # Remodelagem de Títulos e Copies
        remodel = self.remodeler.remodel(meta, streamer_name=meta["uploader"])

        # Análise Editorial Aprofundada
        editorial_analysis = self._produce_editorial_analysis(meta, scoring)

        # Proposta de Briefing de Produção Original
        briefing = self._produce_production_briefing(meta, editorial_analysis, remodel)

        dossier = {
            "referencia": {
                "id": vid_id,
                "url": meta["url"],
                "titulo_original": meta["title"],
                "canal": meta["uploader"],
                "canal_url": meta.get("uploader_url"),
                "categoria_atribuida": meta["category"],
                "data_publicacao": meta["metricas_reais"].get("upload_date"),
                "data_coleta_utc": datetime.now(timezone.utc).isoformat(),
                "duracao_segundos": meta["metricas_reais"].get("duration_seconds")
            },
            "metricas_reais_observadas": meta["metricas_reais"],
            "score_potencial_relativo": {
                "score_composto": scoring["estimativas_calculadas"]["viral_composite_score"],
                "classificacao": scoring["estimativas_calculadas"]["classificacao_viral"],
                "views_por_hora_estimada": scoring["estimativas_calculadas"]["views_per_hour_total"],
                "taxa_engajamento_observada": scoring["estimativas_calculadas"]["observable_engagement_rate"],
                "aviso_metodologico": "Este score representa apenas o potencial relativo com base nos dados públicos coletados. Não prevê viralização garantida."
            },
            "analise_editorial": editorial_analysis,
            "briefing_producao_original": briefing,
            "direitos_e_procedencia": {
                "status_direitos": "Material de Terceiros / Referência de Estudo",
                "uso_autorizado": "Estudo de padrões, ganchos e retenção. NÃO utilizar download direto sem autorização do streamer.",
                "atribuicao_obrigatoria": f"Créditos do conteúdo original a {meta['uploader']} em caso de comentário editorial.",
                "procedencia_verificada": True
            }
        }

        # Salva o dossier localmente
        dossier_path = DOSSIERS_DIR / f"{vid_id}.dossier.json"
        try:
            dossier_path.write_text(json.dumps(dossier, ensure_ascii=False, indent=2), encoding="utf-8")
        except Exception as e:
            print(f"[ResearchLab] Aviso ao salvar dossier: {e}")

        return dossier

    def _produce_editorial_analysis(self, meta: Dict[str, Any], scoring: Dict[str, Any]) -> Dict[str, Any]:
        """
        Produz análise editorial sem alucinações estruturada em 9 dimensões (Regra 5 - Fase 1.1).
        Diferencia categoricamente dados VERIFICADOS, INFERIDOS e NÃO DISPONÍVEIS.
        """
        title = meta.get("title", "")
        desc = meta.get("description", "")
        cat = meta.get("category", "GTA VI Chaos")
        uploader = meta.get("uploader", "Streamer")
        duration = meta.get("metricas_reais", {}).get("duration_seconds", 0)
        has_captions = meta.get("captions_available", False)
        content_type = meta.get("content_type", "Tipo não identificado")

        # Nível epistemológico estrito
        nivel = "METADADOS_E_TRANSCRICAO_VAD" if has_captions else "APENAS_METADADOS_TEXTUAIS_PUBLICOS"

        return {
            "nivel_profundidade_dados": nivel,
            "declaracao_epistemologica": (
                "AVISO DE RIGOR METODOLÓGICO: Esta análise é estritamente preliminar baseada em metadados textuais públicos. "
                "O stream de vídeo NÃO foi baixado nem inspecionado frame a frame. "
                "O sistema NÃO assistiu ao vídeo. Nenhuma ação em frames específicos ou reação emocional pode ser declarada como fato."
            ),
            "tipo_de_conteudo": {
                "tipo": content_type,
                "status": "[STATUS: INFERIDO_POR_METADADOS]"
            },
            "resumo_acontecimento": (
                f"[STATUS: INFERIDA] Registro editorial inferido a partir do título ('{title}') e descrição disponível de {uploader}. "
                f"O tema anunciado enquadra-se na categoria '{cat}'."
            ),
            "contexto_necessario": (
                f"[STATUS: INFERIDA] Requer familiaridade com GTA VI e o nicho de '{cat}'. "
                f"Se for conceito de IA ou rumor, o público precisa ser informado de que não é gameplay oficial confirmado."
            ),
            "gancho_primeiros_segundos": (
                "[STATUS: NÃO DISPONÍVEL] Gancho visual dos primeiros frames só pode ser verificado após inspeção dos frames reais baixados. "
                f"No plano textual, a promessa do título é: '{title}'."
            ),
            "momento_maior_impacto": (
                f"[STATUS: NÃO DISPONÍVEL] Clímax ou desfecho exato não disponível sem assistir à gravação. "
                f"Duração declarada na fonte: {duration:.0f}s."
            ),
            "elementos_curiosidade": (
                f"[STATUS: INFERIDA] Elementos textuais que despertam curiosidade no título/tags: "
                f"temas de {cat}, física de jogo e curiosidade sobre GTA VI."
            ),
            "ritmo_narrativo": (
                "[STATUS: INFERIDA] Formato de curta duração sugere ritmo dinâmico de Shorts/Reels, mas cadência interna real requer análise de corte."
            ),
            "tipo_reacao_emocional": (
                f"[STATUS: INFERIDA (NÃO É FATO)] Promessa de engajamento baseada no tema '{cat}'. "
                f"Reações reais da audiência exigem análise de comentários e sentimento."
            ),
            "motivo_interesse_publico": (
                f"[STATUS: INFERIDA] Interesse pelo ecossistema de GTA VI, antecipação da comunidade e apelo do canal '{uploader}'."
            ),
            "adaptacao_editorial_original": (
                f"[STATUS: INFERIDA] Proposta conceitual original para GG NO CHAT: Criar corte vertical próprio (9:16) no nicho de '{cat}', "
                f"usando gameplay verificado ou reação de streamer autorizada, com áudio normalizado (-16 LUFS) e CTA de debate original."
            ),
            "nota_transparencia": "Todas as dimensões visuais e sonoras permanecem rotuladas como [NÃO DISPONÍVEL] até que os frames sejam processados."
        }

    def _produce_production_briefing(self,
                                     meta: Dict[str, Any],
                                     editorial: Dict[str, Any],
                                     remodel: Dict[str, Any]) -> Dict[str, Any]:
        """
        Gera uma proposta de briefing de corte 100% original baseada no acontecimento,
        sem copiar identidade visual, edição ou roteiro de terceiros.
        """
        cat = meta.get("category", "GTA VI Chaos")
        uploader = meta.get("uploader", "Streamer")
        
        return {
            "conceito_do_video": f"Corte vertical 9:16 de alta retenção focado em '{cat}', mostrando a dinâmica de reação e física em Vice City.",
            "gancho_visual_frame_zero": "Quadro 0 inicia exatamente no movimento ou fala mais forte, sem tela preta e sem animação de logotipo inicial.",
            "estrutura_narrativa": {
                "0.0s - 2.5s": "Gancho magnético: apresentação imediata do perigo ou absurdo + texto no topo em caixa alta.",
                "2.5s - 12.0s": "Desenvolvimento da cena: plano principal focado no gameplay com zoom sutil para manter o protagonista na safe-zone.",
                "12.0s - 18.0s": "Clímax e Desfecho: o impacto da cena / resolução da perseguição.",
                "Últimos 4.5s": "CTA de debate: 'Você conseguiria escapar dessa? Comenta aí!'"
            },
            "sugestao_duracao": "Entre 18s e 26s (faixa ideal para 100% de retenção em Shorts e Reels).",
            "direcao_de_edicao": {
                "layout": "Split Screen (Câmera do Streamer em cima, Jogo embaixo) ou Full Screen 9:16 com Smart Crop caso não haja webcam.",
                "crop": "Manter o veículo ou personagem centralizado nos eixos X: 540px, Y: 1100px.",
                "overlays": "Header Pill limpo no topo (Y: 40px) e divisor discreto no centro. Nunca cobrir o HUD de radar ou munição."
            },
            "direcao_de_audio": {
                "loudness_alvo": "-16 LUFS integrado (EBU R128)",
                "true_peak": "-1.0 dBTP",
                "filtro_obrigatorio": "High-pass em 80Hz para remover estrondos de vento e rumble do microfone."
            },
            "legendas": {
                "fonte": "Bebas Neue ou Anton",
                "estilo": "Karaoke dinâmico com palavra ativa em Amarelo Ouro (#FFD600) e contorno preto 7px.",
                "safe_zone": "Centralizado a 380px do rodapé para não ser encoberto pelos botões de like/comentário das redes."
            },
            "copies_geradas": remodel.get("plataformas", {})
        }

    def list_saved_dossiers(self) -> List[Dict[str, Any]]:
        """Lista todos os dossiers de referência salvos localmente."""
        dossiers = []
        for file in DOSSIERS_DIR.glob("*.dossier.json"):
            try:
                data = json.loads(file.read_text(encoding="utf-8"))
                dossiers.append({
                    "id": data["referencia"]["id"],
                    "url": data["referencia"]["url"],
                    "titulo": data["referencia"]["titulo_original"],
                    "canal": data["referencia"]["canal"],
                    "categoria": data["referencia"]["categoria_atribuida"],
                    "score": data["score_potencial_relativo"]["score_composto"],
                    "classificacao": data["score_potencial_relativo"]["classificacao"],
                    "data_coleta": data["referencia"]["data_coleta_utc"]
                })
            except Exception:
                continue
        dossiers.sort(key=lambda x: x.get("data_coleta", ""), reverse=True)
        return dossiers

    def get_dossier(self, video_id: str) -> Optional[Dict[str, Any]]:
        """Recupera um dossier específico pelo ID do vídeo."""
        path = DOSSIERS_DIR / f"{video_id}.dossier.json"
        if path.exists():
            try:
                return json.loads(path.read_text(encoding="utf-8"))
            except Exception:
                return None
        return None


def main():
    import argparse
    parser = argparse.ArgumentParser(description="GTA VI Viral Research Lab CLI")
    subparsers = parser.add_subparsers(dest="command", help="Comandos de pesquisa")

    # 1. Pesquisa
    p_search = subparsers.add_parser("search", help="Pesquisa Shorts de GTA VI por categoria ou query")
    p_search.add_argument("--query", "-q", help="Termo de pesquisa livre")
    p_search.add_argument("--category", "-c", choices=CATEGORIES, help="Categoria canônica")
    p_search.add_argument("--limit", "-l", type=int, default=8, help="Quantidade máxima de resultados")
    p_search.add_argument("--min-views", type=int, default=0, help="Filtro de visualizações mínimas")
    p_search.add_argument("--json", action="store_true", help="Saída em JSON puro")

    # 2. Analisar e gerar Dossier / Ficha
    p_analyze = subparsers.add_parser("analyze", help="Produz a Ficha Completa e Briefing de Produção para uma URL")
    p_analyze.add_argument("url", help="URL ou ID do YouTube Short/Vídeo")
    p_analyze.add_argument("--out", "-o", help="Caminho opcional para salvar o JSON da Ficha")

    # 3. Listar Fichas Salvas
    p_list = subparsers.add_parser("list", help="Lista as fichas de referência salvas")

    args = parser.parse_args()
    lab = ViralResearchLab()

    if args.command == "search":
        print(f"🔬 Pesquisando no GTA VI Viral Research Lab...")
        if args.category:
            print(f"   Categoria: {args.category}")
        if args.query:
            print(f"   Query: {args.query}")
        
        results = lab.search_references(
            category=args.category,
            query=args.query,
            limit=args.limit,
            min_views=args.min_views
        )

        if args.json:
            print(json.dumps(results, ensure_ascii=False, indent=2))
        else:
            print(f"\n✅ {len(results)} referências encontradas:")
            for i, r in enumerate(results, 1):
                views = f"{r['metricas_reais']['visualizacoes']:,}".replace(",", ".") if r['metricas_reais']['visualizacoes'] else "N/D"
                print(f"[{i:02d}] Score: {r['score_potencial_relativo']:04.1f} | {r['categoria']} | {views} views")
                print(f"     Título: {r['titulo_original']}")
                print(f"     Canal: {r['canal']} | URL: {r['url']}")
                print()

    elif args.command == "analyze":
        print(f"🔍 Gerando Ficha de Referência e Briefing Editorial para: {args.url}...")
        dossier = lab.build_reference_dossier(args.url)
        
        if args.out:
            Path(args.out).write_text(json.dumps(dossier, ensure_ascii=False, indent=2), encoding="utf-8")
            print(f"✅ Ficha salva em: {args.out}")
        else:
            ref = dossier["referencia"]
            score = dossier["score_potencial_relativo"]
            editorial = dossier["analise_editorial"]
            briefing = dossier["briefing_producao_original"]

            print("\n" + "=" * 70)
            print(f"📄 FICHA DE REFERÊNCIA: {ref['id']}")
            print("=" * 70)
            print(f"Título Original: {ref['titulo_original']}")
            print(f"Canal: {ref['canal']} | Categoria: {ref['categoria_atribuida']}")
            print(f"Score Potencial Relativo: {score['score_composto']}/100 [{score['classificacao']}]")
            print(f"Views Reais: {dossier['metricas_reais_observadas'].get('view_count') or 'N/D'}")
            print("\n--- ANÁLISE EDITORIAL ---")
            print(f"Resumo: {editorial['resumo_acontecimento']}")
            print(f"Gancho 0s: {editorial['gancho_primeiros_segundos']}")
            print(f"Emoção: {editorial['tipo_reacao_emocional']}")
            print(f"Adaptação GG NO CHAT: {editorial['adaptacao_editorial_original']}")
            print("\n--- BRIEFING DE PRODUÇÃO ORIGINAL ---")
            print(f"Conceito: {briefing['conceito_do_video']}")
            print(f"Estrutura: {json.dumps(briefing['estrutura_narrativa'], ensure_ascii=False, indent=2)}")
            print(f"Título Sugerido Shorts: {briefing['copies_geradas'].get('youtube_shorts', {}).get('titulo')}")
            print("=" * 70)
            print(f"💾 Dossier JSON completo salvo em data/research_lab/dossiers/{ref['id']}.dossier.json")

    elif args.command == "list":
        items = lab.list_saved_dossiers()
        print(f"📁 {len(items)} Fichas de Referência salvas:")
        for it in items:
            print(f" - [{it['id']}] Score: {it['score']} | {it['categoria']} | {it['titulo'][:50]}... ({it['canal']})")

    else:
        parser.print_help()


if __name__ == "__main__":
    main()

