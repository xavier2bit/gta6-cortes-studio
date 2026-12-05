import os
import subprocess
import json

with open("cortes 20 novos/especificacao_20_cortes.json", "r", encoding="utf-8") as f:
    cortes = json.load(f)

raw_dir = "cortes 20 novos/RAW"
ass_dir = "cortes 20 novos/ASS"
videos_dir = "cortes 20 novos/VIDEOS"
meta_dir = "cortes 20 novos/METADADOS"
header_pill = "assets/brand/processed/header_pill_clean.png"

os.makedirs(videos_dir, exist_ok=True)
os.makedirs(meta_dir, exist_ok=True)

for c in cortes:
    cid = c["id"]
    criador = c["criador"]
    titulo = c["titulo"]
    tema = c["tema"]
    raw_path = os.path.join(raw_dir, f"{cid}_raw.mp4").replace("\\", "/")
    ass_path = os.path.join(ass_dir, f"{cid}.ass").replace("\\", "/").replace(":", "\\:")
    out_video = os.path.join(videos_dir, f"{cid}.mp4").replace("\\", "/")
    copy_path = os.path.join(meta_dir, f"{cid}-copy.txt")
    
    # 1. Gerar arquivo de copy / metadados
    copy_text = f"""Título Oficial: {titulo}
Tema: {tema}
Criador Original: {criador}
Formato: Split-Screen Padrão Ouro 1080x1920 (Webcam Calibrada no Topo + Gameplay 1080p sem Legenda Original + Header Pill + Legendas ASS)

Copy / Legenda de Publicação (1 Clique):
{titulo} 🔥
Momento inacreditável no GTA 6 com {criador}!
O que você achou dessa cena? Você faria diferente? Deixe seu comentário! 👇

Tags Oficiais:
#GTA6 #{criador.replace(' ', '').replace('(', '').replace(')', '')} #Leonida #ViceCity #GTA #GGnoChat
"""
    with open(copy_path, "w", encoding="utf-8") as f_copy:
        f_copy.write(copy_text)
        
    # 2. Renderizar vídeo se ainda nao existir
    if os.path.exists(out_video) and os.path.getsize(out_video) > 2 * 1024 * 1024:
        print(f"[{cid}] Video ja renderizado: {os.path.getsize(out_video)/(1024*1024):.2f} MB")
        continue
        
    print(f"\n==================== Renderizando {cid} ({criador}) ====================")
    print(f"Titulo: {titulo} | Modo: {c['webcam_type']}")
    
    # Filtro de gameplay: descarta os 80px inferiores onde reside a legenda original do jogo
    # crop=910:1000:505:0 -> corta altura 1000 a partir do topo y=0, eliminando y=1000..1080 (onde ficam as legendas do jogo)
    # e escala para 1080:1280 da base split-screen
    game_filter = "[0:v]crop=910:1000:505:0,scale=1080:1280[game_bot];"
    
    if c["webcam_type"] == "dual":
        # Webcam dupla do Flow Games (SanInPlay 540x640 + Davy Jones 540x640)
        cam_filter = (
            "[0:v]crop=360:340:1550:140,scale=540:640:force_original_aspect_ratio=increase,crop=540:640[cam_left];"
            "[0:v]crop=360:340:1550:490,scale=540:640:force_original_aspect_ratio=increase,crop=540:640[cam_right];"
            "[cam_left][cam_right]hstack=inputs=2[cam_top];"
        )
    else:
        cam_crop = c["cam_crop"]
        cam_filter = f"[0:v]{cam_crop}[cam_top];"
        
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
        print(f"[{cid}] Render concluido com sucesso: {sz:.2f} MB")
    else:
        print(f"[{cid}] ERRO no render! Detalhes: {res.stderr[-300:] if res.stderr else 'Desconhecido'}")

print("\nRenderização dos 20 cortes finalizada!")
