import os
import sys
import json
import subprocess

BASE_DIR = os.path.abspath("cortes quinta dia 26")
RAW_DIR = os.path.join(BASE_DIR, "RAW")
ASS_DIR = os.path.join(BASE_DIR, "ASS")
VIDEO_DIR = os.path.join(BASE_DIR, "VIDEOS")
CONF_DIR = os.path.join(BASE_DIR, "CONFERIR")
META_DIR = os.path.join(BASE_DIR, "METADADOS")

for d in [RAW_DIR, ASS_DIR, VIDEO_DIR, CONF_DIR, META_DIR]:
    os.makedirs(d, exist_ok=True)

HEADER_PILL = os.path.abspath("assets/brand/processed/header_pill_clean.png")

with open(os.path.join(BASE_DIR, "especificacao_cortes_descobertas.json"), "r", encoding="utf-8") as f:
    CORTES = json.load(f)

def render_cut(item):
    corte_id = item["id"]
    raw_path = os.path.join(RAW_DIR, f"{corte_id}.mp4")
    ass_path = os.path.join(ASS_DIR, f"{corte_id}.ass")
    out_video = os.path.join(VIDEO_DIR, f"{corte_id}.mp4")
    out_conf = os.path.join(CONF_DIR, f"{corte_id}-conferir.jpg")
    out_meta = os.path.join(META_DIR, f"{corte_id}-copy.txt")

    if not os.path.exists(raw_path) or os.path.getsize(raw_path) < 1000000:
        print(f"[{corte_id}] RAW ainda nao disponivel.")
        return False

    if not os.path.exists(ass_path):
        print(f"[{corte_id}] ASS nao disponivel.")
        return False

    print(f"\n==================== Renderizando {corte_id} ({item['channel']}) ====================")
    print(f"Titulo: {item['title']} | Modo: {item.get('webcam_type', 'single')}")

    ass_escaped = ass_path.replace("\\", "/").replace(":", "\\:")
    wtype = item.get("webcam_type", "single")

    if wtype == "dual":
        cam1 = item["cam1_crop"]
        cam2 = item["cam2_crop"]
        filter_complex = (
            f"[0:v]{cam1},scale=540:640:force_original_aspect_ratio=increase,crop=540:640[cam_left];"
            f"[0:v]{cam2},scale=540:640:force_original_aspect_ratio=increase,crop=540:640[cam_right];"
            f"[cam_left][cam_right]hstack=inputs=2[cam_top];"
            f"[0:v]crop=910:1080:505:0,scale=1080:1280[game_bot];"
            f"[cam_top][game_bot]vstack=inputs=2[stacked];"
            f"[stacked][1:v]overlay=(W-w)/2:25[with_hdr];"
            f"[with_hdr]ass='{ass_escaped}'[v_out]"
        )
    else: # single
        cam = item["webcam_crop"]
        filter_complex = (
            f"[0:v]{cam},scale=1080:640:force_original_aspect_ratio=increase,crop=1080:640[cam_top];"
            f"[0:v]crop=910:1080:505:0,scale=1080:1280[game_bot];"
            f"[cam_top][game_bot]vstack=inputs=2[stacked];"
            f"[stacked][1:v]overlay=(W-w)/2:25[with_hdr];"
            f"[with_hdr]ass='{ass_escaped}'[v_out]"
        )

    audio_filter = "loudnorm=I=-16:TP=-1.5:LRA=11,aresample=48000"

    cmd = [
        "ffmpeg", "-y",
        "-i", raw_path,
        "-i", HEADER_PILL,
        "-filter_complex", filter_complex,
        "-map", "[v_out]",
        "-map", "0:a?",
        "-af", audio_filter,
        "-c:v", "libx264",
        "-preset", "veryfast",
        "-crf", "18",
        "-pix_fmt", "yuv420p",
        "-b:v", "8000k",
        "-maxrate", "10000k",
        "-bufsize", "16000k",
        "-c:a", "aac",
        "-ar", "48000",
        "-b:a", "192k",
        "-movflags", "+faststart",
        out_video
    ]

    res = subprocess.run(cmd, capture_output=True, text=True, errors="ignore")
    if res.returncode == 0 and os.path.exists(out_video):
        size_mb = os.path.getsize(out_video) / (1024 * 1024)
        print(f"[{corte_id}] Render concluido: {size_mb:.2f} MB")

        # Folha de contato 3x3
        vf_contact = "select='not(mod(n\\,60))',scale=360:640,tile=3x3"
        cmd_qa = [
            "ffmpeg", "-y",
            "-i", out_video,
            "-vf", vf_contact,
            "-vframes", "1",
            "-update", "1",
            out_conf
        ]
        subprocess.run(cmd_qa, capture_output=True)

        # Gerar Metadados
        tags_str = " ".join(item.get("tags", ["#GTA6", "#GGnoChat"]))
        cam_desc = "Webcam Dupla Lado a Lado (Topo)" if wtype == "dual" else "Webcam Única Nítida (Topo)"
        copy_text = f"""Título Oficial: {item['title']}
Tema / Descoberta: {item['theme']}
Criador Original: {item['channel']}
Formato: Split-Screen Padrão Ouro 1080x1920 ({cam_desc} + Gameplay 1080p Nativo + Header Pill + Legendas Dinâmicas ASS)

Copy / Legenda de Publicação (1 Clique):
{item['hook']} 🔥
Descoberta insana em Leonida na gameplay de GTA 6 do {item['channel']}!
O que você acha dessa teoria? Você já encontrou esse segredo no mapa? Comenta aí! 👇

Tags Oficiais:
{tags_str}
"""
        with open(out_meta, "w", encoding="utf-8") as f:
            f.write(copy_text)

        return True
    else:
        print(f"[{corte_id}] Erro no FFmpeg: {res.stderr[-350:]}")
        return False

if __name__ == "__main__":
    rendered = 0
    for c in CORTES:
        if render_cut(c):
            rendered += 1
    print(f"\nTotal renderizado / verificado: {rendered} de {len(CORTES)}")
