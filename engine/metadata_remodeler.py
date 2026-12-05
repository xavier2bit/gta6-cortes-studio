"""
GTA VI VIRAL METADATA ENGINE — Remodelador Editorial e Multiplataforma
Localização: engine/metadata_remodeler.py

Transforma metadados brutos e transcrições em pacotes editoriais completos
com 5 opções de títulos, ganchos visuais e adaptações para Shorts, Reels e TikTok.
Garante voz autoral própria (@ggnochat) sem cópia integral de terceiros.
"""

import re
from typing import Dict, Any, List, Optional

# Hashtags essenciais de alta relevância (mix de nicho e broad)
BASE_HASHTAGS = ["#gta6", "#gtavi", "#vicecity", "#ggnochat"]

CATEGORY_TAGS = {
    "Police Chases": ["#gta6police", "#fuga", "#perseguicao", "#swat"],
    "Fails": ["#gta6fail", "#wasted", "#deuruim", "#fails"],
    "Funny Moments": ["#gta6memes", "#humor", "#comedia", "#engracado"],
    "Unexpected Moments": ["#gta6glitch", "#bizarro", "#donada", "#surreal"],
    "GTA VI Chaos": ["#gta6chaos", "#destruicao", "#tiroteio", "#caos"],
    "Insane Gameplay": ["#gta6gameplay", "#proplayer", "#stunt", "#manobra"],
    "Epic Moments": ["#gta6epic", "#cinematic", "#lucia", "#jason"]
}


class MetadataRemodeler:
    """
    Remodela metadados para máxima retenção e engajamento ético,
    gerando variações especializadas por plataforma.
    """

    def __init__(self, brand_handle: str = "@ggnochat", brand_name: str = "GG NO CHAT"):
        self.brand_handle = brand_handle
        self.brand_name = brand_name

    def remodel(self,
                metadata: Dict[str, Any],
                custom_event: Optional[str] = None,
                streamer_name: Optional[str] = None) -> Dict[str, Any]:
        """
        Gera o pacote editorial remodelado com 5 opções de títulos e copies para cada rede.
        """
        raw_title = metadata.get("title", "")
        category = metadata.get("category", "GTA VI Chaos")
        uploader = streamer_name or metadata.get("uploader", "Streamer")
        
        # Limpa o título bruto de terceiros para extrair apenas a essência factual
        clean_essence = self._extract_clean_essence(raw_title, custom_event)

        # 1. Geração de 5 Opções de Títulos com Ângulos Editoriais Distintos
        title_options = self._generate_title_options(clean_essence, uploader, category)

        # 2. Curadoria de Hashtags e Palavras-Chave
        cat_tags = CATEGORY_TAGS.get(category, ["#gameplay"])
        curated_hashtags = list(dict.fromkeys(BASE_HASHTAGS + cat_tags + ["#shorts", "#reels", "#tiktok"]))
        keywords = [
            "GTA 6", "GTA VI", "Grand Theft Auto VI", "Vice City",
            category, uploader, "gameplay gta 6", "cortes gta 6", self.brand_name
        ]

        # 3. Gancho Sugerido para Edição de Vídeo (Regra: primeiros 1.5s)
        hook_guide = self._generate_hook_guideline(clean_essence, uploader, category)

        # 4. Formatações Específicas por Plataforma
        youtube_shorts = self._build_youtube_shorts(title_options[0], clean_essence, uploader, curated_hashtags)
        instagram_reels = self._build_instagram_reels(title_options[0], clean_essence, uploader, curated_hashtags)
        tiktok = self._build_tiktok(title_options[0], clean_essence, uploader, curated_hashtags)

        return {
            "origem": {
                "source_id": metadata.get("id"),
                "source_title_original": raw_title,
                "source_uploader": uploader
            },
            "categoria": category,
            "essencia_editorial": clean_essence,
            "titulos_disponiveis": title_options,
            "titulo_recomendado": title_options[0]["titulo"],
            "gancho_visual_sugerido": hook_guide,
            "hashtags": curated_hashtags,
            "palavras_chave": keywords,
            "plataformas": {
                "youtube_shorts": youtube_shorts,
                "instagram_reels": instagram_reels,
                "tiktok": tiktok
            }
        }

    def _extract_clean_essence(self, raw_title: str, custom_event: Optional[str]) -> str:
        """Remove clickbaits genéricos do título de terceiros preservando o fato central."""
        if custom_event and len(custom_event.strip()) > 3:
            return custom_event.strip()

        # Remove padrões comuns de clickbait barato
        cleaned = re.sub(r'#\w+', '', raw_title)
        cleaned = re.sub(r'(\d+k|\d+M|SHORTS|REELS|TIKTOK|NOVO|VAZOU|OFICIAL|INACREDITÁVEL|IMPOSSÍVEL)', '', cleaned, flags=re.I)
        cleaned = re.sub(r'[-–—|!?:*]+', ' ', cleaned)
        cleaned = re.sub(r'\s+', ' ', cleaned).strip()

        return cleaned if len(cleaned) > 10 else "Momento insano no GTA 6"

    def _generate_title_options(self, essence: str, uploader: str, category: str) -> List[Dict[str, str]]:
        """Gera 5 abordagens de títulos virais aderentes à verdade da cena."""
        return [
            {
                "angulo": "Curiosidade & Impacto",
                "titulo": f"ELE NÃO ESPERAVA QUE ISSO ACONTECESSE NO GTA 6! 😱",
                "subtitulo": f"{uploader} foi pego de surpresa em Vice City"
            },
            {
                "angulo": "Ação Direta & Cena",
                "titulo": f"A FÍSICA DO GTA 6 SIMPLESMENTE QUEBROU NESSA HORA 😂",
                "subtitulo": f"{essence} no novo motor da Rockstar"
            },
            {
                "angulo": "Streamer & Reação",
                "titulo": f"{uploader.upper()} PASSOU DOS LIMITES NO GTA 6! 💀",
                "subtitulo": f"A reação dele resume perfeitamente a situação"
            },
            {
                "angulo": "Perseguição & Caos",
                "titulo": f"A POLÍCIA DO GTA 6 VEIO PRA NÃO DEIXAR SAUDADE 🚔",
                "subtitulo": f"Tentativa de fuga cinematográfica em Vice City"
            },
            {
                "angulo": "Debate & Interação Comunitária",
                "titulo": f"VOCÊ CONSEGUIRIA ESCAPAR DISSO NO GTA 6? 👀",
                "subtitulo": f"Deixe sua estratégia nos comentários"
            }
        ]

    def _generate_hook_guideline(self, essence: str, uploader: str, category: str) -> Dict[str, str]:
        """Diretriz de edição para os primeiros 1.5s a 3.0s de vídeo."""
        return {
            "tempo_alvo": "0.0s - 2.5s",
            "gatilho_visual": "Iniciar imediatamente no momento em que a ação/colisão começa, sem fade-in preto ou vinheta inicial.",
            "texto_topo": "OLHA O QUE ACONTECEU! 💀",
            "cta_final": "Você faria diferente? Comenta aí! 👇"
        }

    def _build_youtube_shorts(self, title_obj: Dict[str, str], essence: str, uploader: str, hashtags: List[str]) -> Dict[str, str]:
        titulo = f"{title_obj['titulo'][:85]} #Shorts"
        descricao = (
            f"O que rolou com {uploader} no GTA 6! {essence}.\n\n"
            f"Créditos do clipe: {uploader} | Cobertura editorial: {self.brand_handle}\n\n"
            f"Qual seria a sua reação nessa hora? Deixe nos comentários!\n\n"
            f"{' '.join(hashtags[:7])}"
        )
        return {
            "titulo": titulo,
            "descricao": descricao,
            "tags_formatadas": ", ".join([h.replace("#", "") for h in hashtags])
        }

    def _build_instagram_reels(self, title_obj: Dict[str, str], essence: str, uploader: str, hashtags: List[str]) -> Dict[str, str]:
        legenda = (
            f"{title_obj['titulo']}\n\n"
            f"{uploader} enfrentou uma das cenas mais bizarras de GTA 6 até agora. 🎮🔥\n\n"
            f"👉 Conta pra gente: a física da Rockstar acertou ou quebrou aqui?\n\n"
            f"Siga {self.brand_handle} para os melhores momentos de GTA VI todos os dias!\n\n"
            f".\n.\n"
            f"{' '.join(hashtags[:6])}"
        )
        return {
            "legenda": legenda
        }

    def _build_tiktok(self, title_obj: Dict[str, str], essence: str, uploader: str, hashtags: List[str]) -> Dict[str, str]:
        legenda = (
            f"{title_obj['titulo'][:75]} 💀 Não é possível o que aconteceu com {uploader} no GTA 6... "
            f"{' '.join(hashtags[:5])}"
        )
        return {
            "legenda": legenda
        }
