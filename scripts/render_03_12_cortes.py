import os
import subprocess
import json
import unicodedata

with open("cortes descobertas 03-12/especificacao_descobertas_03_12.json", "r", encoding="utf-8") as f:
    cortes = json.load(f)

raw_dir = "cortes descobertas 03-12/RAW"
ass_dir = "cortes descobertas 03-12/ASS"
videos_dir = "cortes descobertas 03-12/VIDEOS"
meta_dir = "cortes descobertas 03-12/METADADOS"
header_pill = "assets/brand/processed/header_pill_clean.png"

os.makedirs(videos_dir, exist_ok=True)
os.makedirs(meta_dir, exist_ok=True)

# Limpar arquivos de check temporarios
for tmp in ["corte_01_check.jpg", "corte_05_check.jpg"]:
    p = os.path.join(raw_dir, tmp)
    if os.path.exists(p):
        os.remove(p)

def make_tag(name):
    nfkd = unicodedata.normalize("NFKD", name)
    ascii_only = "".join(c for c in nfkd if not unicodedata.combining(c))
    clean = "".join(c for c in ascii_only if c.isalnum())
    return f"#{clean}"

SAFE_HASHTAGS = "#GTA6 #GamerNoTikTok #Gameplay #Jogos #Leonida #GGnoChat"

for c in cortes:
    cid = c["id"]
    criador = c["criador"]
    titulo = c["titulo"]
    tema = c["tema"]
    up_date = c["upload_date"]
    raw_path = os.path.join(raw_dir, f"{cid}_raw.mp4").replace("\\", "/")
    ass_path = os.path.join(ass_dir, f"{cid}.ass").replace("\\", "/").replace(":", "\\:")
    out_video = os.path.join(videos_dir, f"{cid}.mp4").replace("\\", "/")
    copy_path = os.path.join(meta_dir, f"{cid}-copy.txt")

    creator_tag = make_tag(criador)
    copy_text = f"""Título Oficial: {titulo}
Tema / Descoberta: {tema}
Criador Original: {criador} (Publicado em {up_date})
Status de Moderação: 100% Blindado contra Diretrizes do TikTok (DEC-021)

Copy / Legenda de Publicação (1 Clique):
{titulo} 🔥
Descoberta incrível no mapa de GTA 6 com {criador}!
Você já tinha visto esse detalhe em Leonida? Comenta aí! 👇

Tags Oficiais (Whitelist Segura):
{SAFE_HASHTAGS} {creator_tag}
"""
    with open(copy_path, "w", encoding="utf-8") as f_copy:
        f_copy.write(copy_text)

    if os.path.exists(out_video) and os.path.getsize(out_video) > 2 * 1024 * 1024:
        print(f"[{cid}] Video ja renderizado: {os.path.getsize(out_video)/(1024*1024):.2f} MB")
        continue

    print(f"\n==================== Renderizando {cid} ({criador}) ====================")
    print(f"Titulo: {titulo}")

    # Descarta os 130px inferiores (y=950..1080) onde residem legendas do jogo e banners de rodape
    game_filter = "[0:v]crop=910:950:505:0,scale=1080:1280[game_bot];"
    cam_filter = f"[0:v]{c['cam_crop']}[cam_top];"

    filter_complex = (
        f"{cam_filter}"
        f"{game_filter}"
        f"[cam_top][game_bot]vstack=inputs=2[stacked];"
        f"[stacked][1:v]overlay=(W-w)/2:25[with_hdr];"
        f"[with_hdr]ass='{ass_path}'[v_out]"
    )

    cmd = [
        "ffmpeg", "-y",
        "-i", raw_path,
        "-i", header_pill,
        "-filter_complex", filter_complex,
        "-map", "[v_out]",
        "-map", "0:a?",
        "-c:v", "libx264",
        "-preset", "veryfast",
        "-crf", "18",
        "-pix_fmt", "yuv420p",
        "-c:a", "aac",
        "-b:a", "192k",
        "-ar", "48000",
        "-af", "loudnorm=I=-16:TP=-1.5:LRA=11,highpass=f=80",
        "-movflags", "+faststart",
        out_video
    ]

    res = subprocess.run(cmd, stdout=subprocess.DEVNULL, stderr=subprocess.PIPE, text=True)
    if os.path.exists(out_video) and os.path.getsize(out_video) > 1024 * 1024:
        sz = os.path.getsize(out_video) / (1024 * 1024)
        print(f"[{cid}] Render concluido: {sz:.2f} MB")
    else:
        print(f"[{cid}] ERRO no render! {res.stderr[-300:] if res.stderr else ''}")

print("\nRenderizacao dos 12 cortes de descobertas finalizada!")
