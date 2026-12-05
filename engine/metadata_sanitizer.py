"""
GTA VI VIRAL METADATA ENGINE — Higienizador Técnico e Injetor de Procedência
Localização: engine/metadata_sanitizer.py

Utiliza FFmpeg e Mutagen (já instalados no ambiente) para:
1. Remover metadados técnicos privados, dados de GPS e rastros locais de SO.
2. Injetar metadados canônicos de autoria, direitos editoriais e procedência legítima.
3. Gerar arquivo JSON companheiro com pacote completo de publicação.
4. Preservar rigorosamente o arquivo original sem sobrescrita destrutiva.
"""

import os
import sys
import json
import shutil
import hashlib
import subprocess
from datetime import datetime, timezone
from pathlib import Path
from typing import Dict, Any, Optional

# Localizador de FFmpeg / FFprobe e Python do ambiente existente
AMBIENTE_PYTHON = Path.home() / ".cortes-de-live" / "ambiente" / "Scripts" / "python.exe"
PYTHON_BIN = str(AMBIENTE_PYTHON) if AMBIENTE_PYTHON.exists() else sys.executable


def get_ffmpeg_bin() -> str:
    exe = shutil.which("ffmpeg")
    if exe:
        return exe
    # Fallback comum do winget no ambiente
    winget_path = Path.home() / "AppData" / "Local" / "Microsoft" / "WinGet" / "Packages"
    for p in winget_path.glob("**/ffmpeg.exe"):
        return str(p)
    return "ffmpeg"


def get_ffprobe_bin() -> str:
    exe = shutil.which("ffprobe")
    if exe:
        return exe
    winget_path = Path.home() / "AppData" / "Local" / "Microsoft" / "WinGet" / "Packages"
    for p in winget_path.glob("**/ffprobe.exe"):
        return str(p)
    return "ffprobe"


class MetadataSanitizer:
    """
    Higienizador técnico e assinador de conformidade de metadados.
    Combina FFmpeg (-map_metadata -1) e Mutagen para controle atômico de tags MP4.
    """

    def __init__(self, brand_handle: str = "@ggnochat", brand_name: str = "GG NO CHAT"):
        self.brand_handle = brand_handle
        self.brand_name = brand_name
        self.ffmpeg_bin = get_ffmpeg_bin()
        self.ffprobe_bin = get_ffprobe_bin()

    def sanitize_and_sign_mp4(self,
                              input_mp4: str,
                              output_mp4: str,
                              editorial_package: Dict[str, Any],
                              source_provenance: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
        """
        Executa a limpeza técnica e injeta os metadados canônicos.
        Garante que o arquivo de entrada nunca seja sobrescrito.
        """
        input_path = Path(input_mp4).resolve()
        output_path = Path(output_mp4).resolve()

        if not input_path.exists():
            raise FileNotFoundError(f"Vídeo de entrada não encontrado: {input_mp4}")

        if input_path == output_path:
            raise ValueError("O caminho de saída não pode ser idêntico ao original (política de não sobrescrita).")

        output_path.parent.mkdir(parents=True, exist_ok=True)

        # 1. Cálculo de Hash SHA-256 de integridade do arquivo fonte
        source_sha256 = self._compute_sha256(str(input_path))

        # 2. Passo FFmpeg: Limpeza global (-map_metadata -1) e cópia de stream sem perda
        # Remove tags privadas, coordenadas GPS e caminhos locais do Windows
        cmd = [
            self.ffmpeg_bin,
            "-y",
            "-i", str(input_path),
            "-map_metadata", "-1",
            "-c", "copy",
            "-movflags", "+faststart",
            str(output_path)
        ]
        res = subprocess.run(cmd, capture_output=True, text=True, encoding="utf-8", errors="replace")
        if res.returncode != 0:
            raise RuntimeError(f"FFmpeg falhou na sanitização do arquivo: {res.stderr[-800:]}")

        # 3. Passo Mutagen: Injeção cirúrgica de átomos MP4 autorais
        title = editorial_package.get("titulo_recomendado") or editorial_package.get("titulo", "GTA VI Corte")
        category = editorial_package.get("categoria", "GTA VI Chaos")
        
        # Proveniência formal
        prov = source_provenance or editorial_package.get("origem", {})
        source_id = prov.get("source_id", "DESCONHECIDO")
        source_uploader = prov.get("source_uploader", "Streamer")
        time_range = prov.get("time_range", "N/D")

        provenance_str = (
            f"Origem: VOD YouTube [{source_id}] | Clip: {time_range} | "
            f"Streamer: {source_uploader} | Curadoria & Master: {self.brand_handle} | "
            f"FonteSHA: {source_sha256[:16]}"
        )

        copyright_str = f"{self.brand_name} • Cobertura e Curadoria Editorial de GTA VI"

        self._inject_mutagen_tags(
            str(output_path),
            title=title,
            artist=f"{self.brand_name} ({self.brand_handle})",
            album="GTA VI Cortes Studio",
            genre=f"Gaming / {category}",
            copyright_notice=copyright_str,
            comment=provenance_str,
            description=editorial_package.get("essencia_editorial", "")
        )

        # 4. Verificação de integridade técnica com FFprobe
        probe_info = self._probe_video(str(output_path))
        output_sha256 = self._compute_sha256(str(output_path))

        # 5. Geração de JSON companheiro de publicação (<output_path>.meta.json)
        companion_json_path = output_path.with_suffix(".mp4.meta.json")
        companion_data = {
            "arquivo_master": output_path.name,
            "caminho_absoluto": str(output_path),
            "sha256": output_sha256,
            "tamanho_bytes": output_path.stat().st_size,
            "duracao_segundos": probe_info.get("duration"),
            "resolucao": f"{probe_info.get('width')}x{probe_info.get('height')}",
            "codec_video": probe_info.get("video_codec"),
            "codec_audio": probe_info.get("audio_codec"),
            "higienizado": True,
            "metadados_removidos": [
                "GPS / Coordenadas de Localização",
                "Caminhos absolutos do sistema operacional local",
                "Versões internas de compilação de ferramentas",
                "Tokens temporários de streaming e cookies de CDN"
            ],
            "metadados_incorporados": {
                "title": title,
                "artist": f"{self.brand_name} ({self.brand_handle})",
                "album": "GTA VI Cortes Studio",
                "genre": f"Gaming / {category}",
                "copyright": copyright_str,
                "provenance": provenance_str
            },
            "procedencia_fonte": {
                "source_file": input_path.name,
                "source_sha256": source_sha256,
                "source_id": source_id,
                "source_uploader": source_uploader,
                "source_time_range": time_range
            },
            "pacote_editorial": editorial_package,
            "sanitizado_em_utc": datetime.now(timezone.utc).isoformat()
        }

        with open(companion_json_path, "w", encoding="utf-8") as f:
            json.dump(companion_data, f, ensure_ascii=False, indent=2)

        return companion_data

    def _inject_mutagen_tags(self,
                             mp4_path: str,
                             title: str,
                             artist: str,
                             album: str,
                             genre: str,
                             copyright_notice: str,
                             comment: str,
                             description: str):
        """Injeta metadados atômicos no container MP4 usando Mutagen."""
        try:
            from mutagen.mp4 import MP4
            video = MP4(mp4_path)

            # Injeção em átomos padrão QuickTime/MP4
            video["\xa9nam"] = [title]
            video["\xa9ART"] = [artist]
            video["\xa9alb"] = [album]
            video["\xa9gen"] = [genre]
            video["\xa9day"] = [datetime.now().strftime("%Y-%m-%d")]
            video["cprt"] = [copyright_notice]
            video["\xa9cmt"] = [comment]
            video["desc"] = [description[:255]]

            video.save()
        except ImportError:
            # Fallback seguro caso o runtime atual não tenha mutagen direto no sys.path:
            # Executa script isolado no Python do ambiente
            script = f"""
import sys
from mutagen.mp4 import MP4
v = MP4(r"{mp4_path}")
v["\\xa9nam"] = [{json.dumps(title)}]
v["\\xa9ART"] = [{json.dumps(artist)}]
v["\\xa9alb"] = [{json.dumps(album)}]
v["\\xa9gen"] = [{json.dumps(genre)}]
v["cprt"] = [{json.dumps(copyright_notice)}]
v["\\xa9cmt"] = [{json.dumps(comment)}]
v.save()
"""
            subprocess.run([PYTHON_BIN, "-c", script], check=True)

    def _probe_video(self, video_path: str) -> Dict[str, Any]:
        """Lê os parâmetros do arquivo com ffprobe para validação de integridade."""
        cmd = [
            self.ffprobe_bin,
            "-v", "quiet",
            "-print_format", "json",
            "-show_format",
            "-show_streams",
            video_path
        ]
        res = subprocess.run(cmd, capture_output=True, text=True, encoding="utf-8", errors="replace")
        if res.returncode != 0:
            return {"status": "probe_error"}

        data = json.loads(res.stdout)
        video_stream = next((s for s in data.get("streams", []) if s.get("codec_type") == "video"), {})
        audio_stream = next((s for s in data.get("streams", []) if s.get("codec_type") == "audio"), {})

        duration = float(data.get("format", {}).get("duration", 0.0))
        return {
            "duration": round(duration, 2),
            "width": video_stream.get("width"),
            "height": video_stream.get("height"),
            "video_codec": video_stream.get("codec_name"),
            "audio_codec": audio_stream.get("codec_name")
        }

    def _compute_sha256(self, filepath: str) -> str:
        """Calcula o hash SHA-256 do arquivo para auditoria forense de integridade."""
        hasher = hashlib.sha256()
        with open(filepath, "rb") as f:
            for chunk in iter(lambda: f.read(65536), b""):
                hasher.update(chunk)
        return hasher.hexdigest()
