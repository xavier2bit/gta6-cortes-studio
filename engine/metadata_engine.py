"""
GTA VI VIRAL METADATA ENGINE — Módulo de Extração e Inteligência de Metadados
Localização: engine/metadata_engine.py

Extrai, valida e categoriza metadados reais de vídeos e YouTube Shorts de GTA VI
utilizando a infraestrutura existente (yt-dlp e ambiente Python do projeto).
"""

import os
import sys
import json
import re
import subprocess
import time
from datetime import datetime, timezone
from pathlib import Path
from typing import Dict, Any, List, Optional

# Tenta usar o python do ambiente existente (.cortes-de-live) ou o global
AMBIENTE_PYTHON = Path.home() / ".cortes-de-live" / "ambiente" / "Scripts" / "python.exe"
PYTHON_BIN = str(AMBIENTE_PYTHON) if AMBIENTE_PYTHON.exists() else sys.executable

# 7 Categorias Canônicas Obrigatórias
CATEGORIES = [
    "Epic Moments",
    "Funny Moments",
    "Police Chases",
    "Unexpected Moments",
    "GTA VI Chaos",
    "Fails",
    "Insane Gameplay"
]

# Classificação Explícita de Tipo de Conteúdo (Regra 3 / Fase 1.2)
CONTENT_TYPES = [
    "Trailer oficial confirmado",
    "Conteúdo com indícios de IA",
    "Reação de streamer",
    "Compilação ou montagem",
    "Notícias e rumores",
    "Conteúdo especulativo",
    "Gameplay aparentemente real, mas não verificada",
    "Conteúdo não identificado"
]

# Regras léxicas para classificação de tipo de conteúdo
CONTENT_TYPE_RULES = {
    "Trailer oficial confirmado": [
        r'\b(official trailer|trailer oficial|trailer 1|trailer 2|first trailer)\b'
    ],
    "Conteúdo com indícios de IA": [
        r'\b(ai|ia|unreal engine|ue5|sora|midjourney|concept trailer|fan made|fake|fan-made|concept|gerado por ia|criação ia|deepfake|ai generated)\b'
    ],
    "Reação de streamer": [
        r'\b(react|reagindo|reacao|reação|reaction|streamer|streamers|twitch|live|facecam|webcam|coringa|speed|ishowspeed|paulinho|alanzoka|lipao|kai cenat|xqc|gaules|casimiro)\b'
    ],
    "Notícias e rumores": [
        r'\b(noticia|notícia|noticias|notícias|news|rumor|rumores|vazamento|leak|leaks|data de lancamento|data de lançamento|release date|preco|preço|mapa vazado|novidades)\b'
    ],
    "Compilação ou montagem": [
        r'\b(compilation|compilação|montage|montagem|melhores momentos|best moments|top 10|top 5|edit|edits|tribute|wtf and funny moments|funny moments|fails #|moments #)\b'
    ],
    "Conteúdo especulativo": [
        r'\b(teoria|theory|especulacao|especulação|sera que|será que|easter egg|easter eggs|misterio|mistério|o que esperar|segredos|what if|e se)\b'
    ],
    "Gameplay aparentemente real, mas não verificada": [
        r'\b(gameplay|gameplay 4k|gameplay 60fps|missao|missão|mission|jogando|walkthrough|playthrough|pilotando|dirigindo|tiroteio|policia|police chase|fuga)\b'
    ]
}

COMPILED_CONTENT_RULES = {
    c_type: [re.compile(p, re.IGNORECASE) for p in patterns]
    for c_type, patterns in CONTENT_TYPE_RULES.items()
}

GTA6_RELEVANCE_PATTERNS = [
    re.compile(r'\b(gta\s*6|gta\s*vi|grand theft auto\s*vi|grand theft auto\s*6|vice city|leonida|lucia|jason)\b', re.IGNORECASE)
]

# Regras léxicas para classificação determinística nas 7 categorias
CATEGORY_RULES = {
    "Police Chases": [
        r'\b(polic[eia]|cop|cops|chase|pursuit|viatura|perseguicao|perseguição|sirene|estrelas?|wanted|fuga|fugin|swat|busted|preso|algema)\b'
    ],
    "Fails": [
        r'\b(fail|fails|deu ruim|errou|wasted|morri|morreu|bateu|capotou|caiu|explosao|burro|patetico|patético|desastre|perdeu tudo)\b'
    ],
    "Funny Moments": [
        r'\b(funny|engracado|engraçado|hilarious|comedia|humor|kkkk|risada|meme|piada|zueira|zoeira|npc loco|npc burro|louco|sarcastico)\b'
    ],
    "Unexpected Moments": [
        r'\b(unexpected|do nada|inacreditavel|inacreditável|surpresa|surreal|glitch|bug|bizarro|estranho|plot twist|imprevisto|what the|wtf)\b'
    ],
    "GTA VI Chaos": [
        r'\b(chaos|caos|massacre|guerra|destruicao|destruição|tiroteio|granada|rpg|bazuca|fogo|chamas|tanque|barricada|carnificina)\b'
    ],
    "Insane Gameplay": [
        r'\b(insane|skill|pro|pro player|clutch|manobra|stunt|salto|drift|acrobacia|mira|headshot|pilotagem|velocidade maxima|recorde)\b'
    ],
    "Epic Moments": [
        r'\b(epic|epico|épico|cinematic|cinematografico|cinematográfico|hype|lendario|lendário|trailer|lucia|jason|historia|missao|final)\b'
    ]
}

COMPILED_RULES = {
    cat: [re.compile(p, re.IGNORECASE) for p in patterns]
    for cat, patterns in CATEGORY_RULES.items()
}


class MetadataEngine:
    """
    Motor de extração e inteligência de metadados para GTA VI Shorts e vídeos.
    Aproveita diretamente o yt-dlp e o ambiente já configurado.
    """

    def __init__(self, cookies_browser: Optional[str] = None):
        self.cookies_browser = cookies_browser
        self._yt_dlp_lib = None

    def _get_ytdlp(self):
        """Carrega a biblioteca yt_dlp se disponível no runtime atual."""
        if self._yt_dlp_lib is None:
            try:
                import yt_dlp
                self._yt_dlp_lib = yt_dlp
            except ImportError:
                self._yt_dlp_lib = False
        return self._yt_dlp_lib

    def _exec_ytdlp_cli(self, args: List[str], timeout: int = 45) -> Dict[str, Any]:
        """Executa yt-dlp via CLI do ambiente existente com proteção UTF-8."""
        cmd = [PYTHON_BIN, "-m", "yt_dlp", "--no-warnings"]
        if self.cookies_browser:
            cmd += ["--cookies-from-browser", self.cookies_browser]
        cmd += args

        env = os.environ.copy()
        env["PYTHONUTF8"] = "1"
        env["PYTHONIOENCODING"] = "utf-8"

        res = subprocess.run(
            cmd,
            capture_output=True,
            text=True,
            encoding="utf-8",
            errors="replace",
            timeout=timeout,
            env=env
        )
        if res.returncode != 0:
            err_msg = res.stderr[-1000:] if res.stderr else "Erro desconhecido no yt-dlp"
            raise RuntimeError(f"Falha ao consultar yt-dlp (código {res.returncode}): {err_msg}")
        return json.loads(res.stdout)

    def extract_metadata(self, url_or_id: str, preferred_category: Optional[str] = None) -> Dict[str, Any]:
        """
        Extrai metadados completos de um vídeo ou Short do YouTube.
        Separa estritamente dados reais de inferências.
        """
        # Normalização de URL
        if not url_or_id.startswith("http"):
            url = f"https://www.youtube.com/shorts/{url_or_id}"
        else:
            url = url_or_id

        ytdlp = self._get_ytdlp()
        if ytdlp and sys.executable == PYTHON_BIN:
            # Uso direto da biblioteca em memória quando rodando no venv
            opts = {
                "skip_download": True,
                "quiet": True,
                "no_warnings": True,
                "extract_flat": False
            }
            if self.cookies_browser:
                opts["cookiesfrombrowser"] = (self.cookies_browser, None, None, None)
            with ytdlp.YoutubeDL(opts) as ydl:
                raw = ydl.extract_info(url, download=False)
        else:
            # Fallback seguro via CLI do ambiente isolado
            raw = self._exec_ytdlp_cli(["-J", "--skip-download", url])

        return self.normalize_metadata(raw, preferred_category=preferred_category)

    def search_gta6_shorts(self, query: str = "GTA 6 Shorts", max_results: int = 10) -> List[Dict[str, Any]]:
        """
        Pesquisa Shorts de GTA VI e extrai metadados estruturados.
        """
        search_target = f"ytsearch{max_results}:{query}"
        raw = self._exec_ytdlp_cli([
            "-J",
            "--flat-playlist",
            search_target
        ], timeout=60)

        entries = raw.get("entries", [])
        results = []
        for e in entries:
            norm = {
                "id": e.get("id"),
                "url": e.get("url") or f"https://www.youtube.com/shorts/{e.get('id')}",
                "title": e.get("title", "").strip(),
                "duration": e.get("duration"),
                "view_count": e.get("view_count"),
                "uploader": e.get("uploader") or e.get("channel"),
                "uploader_id": e.get("uploader_id"),
                "extracted_at": datetime.now(timezone.utc).isoformat()
            }
            norm["category"] = self.classify_category(
                f"{norm['title']} {e.get('description', '')}"
            )
            results.append(norm)
        return results

    def normalize_metadata(self, raw: Dict[str, Any], preferred_category: Optional[str] = None) -> Dict[str, Any]:
        """
        Normaliza e estrutura os dados brutos da extração.
        Garante fidelidade aos fatos sem inventar métricas.
        """
        video_id = raw.get("id", "")
        title = raw.get("title", "").strip()
        description = raw.get("description", "").strip()
        tags = raw.get("tags") or []
        view_count = raw.get("view_count")
        like_count = raw.get("like_count")
        comment_count = raw.get("comment_count")
        duration = raw.get("duration", 0)
        upload_date = raw.get("upload_date")
        timestamp = raw.get("timestamp")

        # Se não houver timestamp mas houver upload_date YYYYMMDD
        if not timestamp and upload_date and len(upload_date) == 8:
            try:
                dt = datetime.strptime(upload_date, "%Y%m%d").replace(tzinfo=timezone.utc)
                timestamp = int(dt.timestamp())
            except Exception:
                timestamp = None

        # Coleta de legendas/captions quando disponíveis
        captions_available = bool(raw.get("subtitles") or raw.get("automatic_captions"))

        text_corpus = f"{title} {description} {' '.join(tags)}"
        category_match = self.classify_category(text_corpus, preferred_category=preferred_category)
        uploader_name = raw.get("uploader") or raw.get("channel") or "Unknown"
        content_type_info = self.classify_content_type(
            title=title,
            description=description,
            tags=tags,
            uploader=uploader_name
        )
        relevance_info = self.check_gta6_relevance(
            title=title,
            description=description,
            tags=tags
        )
        url_actual = raw.get("webpage_url") or f"https://www.youtube.com/shorts/{video_id}"
        orientation_info = self.classify_video_orientation(
            raw=raw,
            url=url_actual,
            title=title,
            duration=float(duration) if duration else 0.0
        )

        normalized = {
            "id": video_id,
            "url": url_actual,
            "title": title,
            "description": description,
            "uploader": uploader_name,
            "uploader_id": raw.get("uploader_id") or raw.get("channel_id"),
            "uploader_url": raw.get("uploader_url") or raw.get("channel_url"),
            "channel_follower_count": raw.get("channel_follower_count"),
            "duration": float(duration) if duration else 0.0,
            "duration_seconds": orientation_info["duration_seconds"],
            "tags": tags,
            "category": category_match["category"],
            "category_confidence": category_match["confidence"],
            "matched_keywords": category_match["matched_keywords"],
            "content_type": content_type_info["tipo"],
            "content_type_confidence": content_type_info["confianca"],
            "content_type_motivo": content_type_info["motivo"],
            "content_type_evidencias": content_type_info.get("evidencias", []),
            "content_type_confirmacao_externa": content_type_info.get("confirmacao_externa", False),
            "content_type_metodo": content_type_info.get("metodo", "REGRAS_LEXICAS_METADADOS_TEXTUAIS"),
            "is_gta6_relevant": relevance_info["is_relevant"],
            "relevance_score": relevance_info["relevance_score"],
            "orientation_status": orientation_info["orientation_status"],
            "is_vertical": orientation_info["is_vertical"],
            "youtube_short_signal": orientation_info["youtube_short_signal"],
            "youtube_short_status": orientation_info["youtube_short_status"],
            "aspect_ratio": orientation_info["aspect_ratio"],
            "width": orientation_info["width"],
            "height": orientation_info["height"],
            "orientation_motivo": orientation_info["motivo"],
            "captions_available": captions_available,
            "track_info": {
                "track": raw.get("track"),
                "artist": raw.get("artist"),
                "album": raw.get("album")
            },
            "metricas_reais": {
                "view_count": int(view_count) if view_count is not None else None,
                "like_count": int(like_count) if like_count is not None else None,
                "comment_count": int(comment_count) if comment_count is not None else None,
                "duration_seconds": orientation_info["duration_seconds"],
                "upload_date": upload_date,
                "timestamp_utc": timestamp,
                "width": orientation_info["width"],
                "height": orientation_info["height"],
                "aspect_ratio": orientation_info["aspect_ratio"],
                "orientation_status": orientation_info["orientation_status"],
                "is_vertical": orientation_info["is_vertical"],
                "youtube_short_signal": orientation_info["youtube_short_signal"],
                "youtube_short_status": orientation_info["youtube_short_status"]
            },
            "extracted_at": datetime.now(timezone.utc).isoformat()
        }
        return normalized

    def classify_content_type(self, title: str, description: str = "", tags: Optional[List[str]] = None, uploader: str = "") -> Dict[str, Any]:
        """
        Classifica o tipo de conteúdo com evidências explícitas, método e confirmação externa (Regra 5 - Fase 1.2).
        A classificação indica evidências e confiança sem afirmar autenticidade que metadados não comprovam.
        """
        tags_str = " ".join(tags or [])
        text = f"{title} {description} {tags_str}".lower()
        up_lower = uploader.lower()

        # 1. Trailer Oficial Confirmado (Requer canal oficial comprovado da desenvolvedora/publisher)
        is_official_channel = ("rockstar games" in up_lower or "playstation" in up_lower or "xbox" in up_lower)
        trailer_matches = []
        for pat in COMPILED_CONTENT_RULES["Trailer oficial confirmado"]:
            finds = pat.findall(text)
            if finds:
                trailer_matches.extend(finds)

        if trailer_matches and is_official_channel:
            return {
                "tipo": "Trailer oficial confirmado",
                "evidencias": list(set(trailer_matches + [uploader])),
                "metodo": "CANAL_OFICIAL_E_REGRAS_LEXICAS",
                "confianca": 0.98,
                "confirmacao_externa": True,
                "motivo": f"Publicado no canal oficial verificado ({uploader}) com marcadores autênticos de Trailer."
            }

        # 2. Conteúdo com indícios de IA
        ai_matches = []
        for pat in COMPILED_CONTENT_RULES["Conteúdo com indícios de IA"]:
            finds = pat.findall(text)
            if finds:
                ai_matches.extend(finds)
        if ai_matches:
            return {
                "tipo": "Conteúdo com indícios de IA",
                "evidencias": list(set(ai_matches)),
                "metodo": "REGRAS_LEXICAS_METADADOS_TEXTUAIS",
                "confianca": 0.92,
                "confirmacao_externa": False,
                "motivo": f"Detecção explícita de termos associados a IA, render conceitual ou fan-made: {list(set(ai_matches))}"
            }

        # 3. Reação de streamer
        streamer_matches = []
        for pat in COMPILED_CONTENT_RULES["Reação de streamer"]:
            finds = pat.findall(text)
            if finds:
                streamer_matches.extend(finds)
        if streamer_matches:
            return {
                "tipo": "Reação de streamer",
                "evidencias": list(set(streamer_matches)),
                "metodo": "REGRAS_LEXICAS_METADADOS_TEXTUAIS",
                "confianca": 0.88,
                "confirmacao_externa": False,
                "motivo": f"Presença de reação, live ou streamer identificado nos metadados: {list(set(streamer_matches))}"
            }

        # 4. Compilação ou montagem
        comp_matches = []
        for pat in COMPILED_CONTENT_RULES["Compilação ou montagem"]:
            finds = pat.findall(text)
            if finds:
                comp_matches.extend(finds)
        if comp_matches:
            return {
                "tipo": "Compilação ou montagem",
                "evidencias": list(set(comp_matches)),
                "metodo": "REGRAS_LEXICAS_METADADOS_TEXTUAIS",
                "confianca": 0.86,
                "confirmacao_externa": False,
                "motivo": f"Compilação de múltiplos momentos, edição rítmica ou compilação seriada: {list(set(comp_matches))}"
            }

        # 5. Notícias e rumores
        news_matches = []
        for pat in COMPILED_CONTENT_RULES["Notícias e rumores"]:
            finds = pat.findall(text)
            if finds:
                news_matches.extend(finds)
        if news_matches or (trailer_matches and not is_official_channel):
            evid = list(set(news_matches + trailer_matches))
            return {
                "tipo": "Notícias e rumores",
                "evidencias": evid,
                "metodo": "REGRAS_LEXICAS_METADADOS_TEXTUAIS",
                "confianca": 0.82,
                "confirmacao_externa": False,
                "motivo": f"Enquadrado como cobertura informativa, análise jornalística ou rumores da comunidade: {evid}"
            }

        # 6. Conteúdo especulativo
        spec_matches = []
        for pat in COMPILED_CONTENT_RULES["Conteúdo especulativo"]:
            finds = pat.findall(text)
            if finds:
                spec_matches.extend(finds)
        if spec_matches:
            return {
                "tipo": "Conteúdo especulativo",
                "evidencias": list(set(spec_matches)),
                "metodo": "REGRAS_LEXICAS_METADADOS_TEXTUAIS",
                "confianca": 0.78,
                "confirmacao_externa": False,
                "motivo": f"Teorias narrativas, easter eggs ou especulações sem confirmação oficial: {list(set(spec_matches))}"
            }

        # 7. Gameplay aparentemente real, mas não verificada
        # REGRA ESTRITA: Exige evidências léxicas explícitas de gameplay. NUNCA assumir por omissão!
        gp_matches = []
        for pat in COMPILED_CONTENT_RULES["Gameplay aparentemente real, mas não verificada"]:
            finds = pat.findall(text)
            if finds:
                gp_matches.extend(finds)

        if gp_matches:
            return {
                "tipo": "Gameplay aparentemente real, mas não verificada",
                "evidencias": list(set(gp_matches)),
                "metodo": "REGRAS_LEXICAS_METADADOS_TEXTUAIS",
                "confianca": 0.70,
                "confirmacao_externa": False,
                "motivo": "Metadados textuais sugerem gameplay capturado em tela, mas sem inspeção audiovisual direta de frames ou confirmação externa de autenticidade."
            }

        # 8. Conteúdo não identificado
        return {
            "tipo": "Conteúdo não identificado",
            "evidencias": [],
            "metodo": "REGRAS_LEXICAS_METADADOS_TEXTUAIS",
            "confianca": 0.35,
            "confirmacao_externa": False,
            "motivo": "Metadados textuais insuficientes para tipificação determinística. Requer inspeção direta do vídeo."
        }

    def check_gta6_relevance(self, title: str, description: str = "", tags: Optional[List[str]] = None) -> Dict[str, Any]:
        """
        Verifica a relevância semântica real para GTA VI, evitando falsos positivos e spam.
        """
        tags_str = " ".join(tags or [])
        text = f"{title} {description} {tags_str}"
        matches = []
        for pat in GTA6_RELEVANCE_PATTERNS:
            finds = pat.findall(text)
            if finds:
                matches.extend(finds)

        is_relevant = len(matches) > 0
        relevance_score = min(100, len(matches) * 35) if is_relevant else 0

        return {
            "is_relevant": is_relevant,
            "relevance_score": relevance_score,
            "matched_terms": list(set(matches))
        }

    def classify_category(self, text: str, preferred_category: Optional[str] = None) -> Dict[str, Any]:
        """
        Classifica o texto em uma das 7 categorias canônicas com base em regras e pontuação.
        Se preferred_category for informada (contexto de busca) e houver empate, ela recebe precedência.
        """
        scores: Dict[str, int] = {cat: 0 for cat in CATEGORIES}
        matched: Dict[str, List[str]] = {cat: [] for cat in CATEGORIES}

        for cat, patterns in COMPILED_RULES.items():
            for pat in patterns:
                finds = pat.findall(text)
                if finds:
                    scores[cat] += len(finds) * 2
                    matched[cat].extend(list(set(finds)))

        # Se houver categoria preferencial (contexto da busca) e ela tiver pontuação igual ao máximo:
        if preferred_category and scores.get(preferred_category, 0) > 0:
            max_val = max(scores.values())
            if scores[preferred_category] >= max_val:
                confidence = min(0.95, 0.45 + (scores[preferred_category] * 0.15))
                return {
                    "category": preferred_category,
                    "confidence": round(confidence, 2),
                    "matched_keywords": matched[preferred_category]
                }

        # Se houver categoria com score
        best_cat = max(scores, key=lambda k: scores[k])
        if scores[best_cat] > 0:
            confidence = min(0.95, 0.45 + (scores[best_cat] * 0.15))
            return {
                "category": best_cat,
                "confidence": round(confidence, 2),
                "matched_keywords": matched[best_cat]
            }

        # Fallback padrão quando o texto não traz palavras-chave claras
        fallback = preferred_category if (preferred_category and preferred_category in CATEGORIES) else "GTA VI Chaos"
        return {
            "category": fallback,
            "confidence": 0.40,
            "matched_keywords": []
        }

    def classify_video_orientation(self, raw: Dict[str, Any], url: str = "", title: str = "", duration: Optional[float] = None) -> Dict[str, Any]:
        """
        Classificação Definitiva de Orientação e YouTube Shorts (Fase 1.2.1):
        Separa estritamente orientação geométrica (baseada em pixels reais) dos sinais de plataforma.

        Campos retornados:
        - orientation_status: 'vertical', 'horizontal', 'quadrado' ou 'desconhecido'
        - is_vertical: True, False ou None (null em JSON quando dimensões ausentes)
        - youtube_short_signal: True ou False (URL /shorts/ ou hashtag #shorts)
        - youtube_short_status: 'confirmado', 'sinalizado' ou 'desconhecido'
        - duration_seconds: float com a duração real observada
        - aspect_ratio: float ou None
        - width: int ou None
        - height: int ou None
        - motivo: descrição factual e auditável

        Regras inegociáveis:
        - URL /shorts/ NÃO comprova orientação vertical (is_vertical permanece None se não houver width/height).
        - Hashtag #shorts NÃO comprova orientação vertical.
        - Duração <= 60s ou <= 90s NÃO comprova orientação vertical.
        - Somente dimensões de pixel confirmadas (width < height) comprovam orientação vertical (is_vertical = True).
        - Vídeos longos (> 90s) NUNCA podem ser classificados como Short confirmado (status máximo 'sinalizado').
        """
        raw_width = raw.get("width")
        raw_height = raw.get("height")

        # 1. Duração real numérica
        dur_val = duration if duration is not None else raw.get("duration")
        duration_seconds = float(dur_val) if dur_val is not None else 0.0

        # 2. Sinais de plataforma (YouTube Short Signal)
        url_lower = (url or raw.get("webpage_url") or raw.get("url") or "").lower()
        title_lower = (title or raw.get("title") or "").lower()
        desc_lower = (raw.get("description") or "").lower()
        tags_list = [str(t).lower() for t in (raw.get("tags") or [])]

        has_short_url = "/shorts/" in url_lower
        has_short_tag = (
            ("#shorts" in title_lower)
            or ("#shorts" in desc_lower)
            or any("#shorts" in t or t == "shorts" for t in tags_list)
        )
        youtube_short_signal = bool(has_short_url or has_short_tag)

        # 3. Orientação Geométrica Rigorosa (Exclusivamente por Pixels)
        width: Optional[int] = None
        height: Optional[int] = None
        aspect_ratio: Optional[float] = None
        orientation_status: str
        is_vertical: Optional[bool]
        motivo_geo: str

        if raw_width and raw_height and int(raw_width) > 0 and int(raw_height) > 0:
            width = int(raw_width)
            height = int(raw_height)
            aspect_ratio = round(float(width) / float(height), 3)

            if width < height:
                orientation_status = "vertical"
                is_vertical = True
                motivo_geo = f"Dimensões confirmadas {width}x{height} (aspect ratio {aspect_ratio} < 1.0, vertical 9:16)."
            elif width > height:
                orientation_status = "horizontal"
                is_vertical = False
                motivo_geo = f"Dimensões confirmadas {width}x{height} (aspect ratio {aspect_ratio} > 1.0, horizontal 16:9)."
            else:
                orientation_status = "quadrado"
                is_vertical = False
                motivo_geo = f"Dimensões quadradas confirmadas {width}x{height} (aspect ratio 1.0)."
        else:
            orientation_status = "desconhecido"
            is_vertical = None  # Regra de Ouro: Sem dimensões, is_vertical é null / None
            dur_txt = f"{duration_seconds:.0f}s" if duration_seconds > 0 else "não informada"
            motivo_geo = (
                f"Dimensões ausentes nos metadados. Não é possível determinar orientação geométrica "
                f"sem resolução de pixel. Duração ({dur_txt}) não define orientação sem dados visuais."
            )

        # 4. Status de YouTube Short (Confirmado vs Sinalizado vs Desconhecido)
        youtube_short_status: str
        motivo_short: str

        # Regra restritiva de vídeos longos: vídeos > 90s NUNCA são confirmados como Short
        if duration_seconds > 90.0:
            if youtube_short_signal:
                youtube_short_status = "sinalizado"
                motivo_short = (
                    f"Vídeo longo de {duration_seconds:.0f}s ({duration_seconds/60.0:.1f} min) possui sinal de Short "
                    f"({'URL /shorts/' if has_short_url else 'hashtag #shorts'}), mas excede a duração máxima "
                    f"de Shorts (<= 90s). Classificado como 'sinalizado', NUNCA 'confirmado'."
                )
            else:
                youtube_short_status = "desconhecido"
                motivo_short = f"Vídeo longo de {duration_seconds:.0f}s sem sinais de Short."
        else:
            # Duração <= 90s
            if is_vertical is True:
                # Dimensões verticais confirmadas E duração <= 90s -> Short Confirmado
                youtube_short_status = "confirmado"
                motivo_short = (
                    f"YouTube Short confirmado: orientação vertical ({width}x{height}) "
                    f"e duração de {duration_seconds:.0f}s compatível (<= 90s)."
                )
            elif youtube_short_signal:
                # Há sinal de Short, mas dimensões são horizontais, quadradas ou desconhecidas
                youtube_short_status = "sinalizado"
                if is_vertical is False:
                    motivo_short = (
                        f"Sinal de Short presente ({'URL /shorts/' if has_short_url else 'hashtag #shorts'}), "
                        f"porém a geometria comprovada é {orientation_status} ({width}x{height})."
                    )
                else:
                    motivo_short = (
                        f"Sinal de Short presente ({'URL /shorts/' if has_short_url else 'hashtag #shorts'}), "
                        f"porém dimensões de pixel não estão disponíveis na extração."
                    )
            else:
                youtube_short_status = "desconhecido"
                motivo_short = "Sem sinal de Short e sem comprovação de dimensões verticais."

        return {
            "orientation_status": orientation_status,
            "is_vertical": is_vertical,
            "youtube_short_signal": youtube_short_signal,
            "youtube_short_status": youtube_short_status,
            "duration_seconds": duration_seconds,
            "aspect_ratio": aspect_ratio,
            "width": width,
            "height": height,
            "motivo": f"{motivo_geo} {motivo_short}"
        }
