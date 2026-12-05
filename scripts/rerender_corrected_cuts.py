import os
import sys
import json
import subprocess
import time

BASE_DIR = os.path.abspath("cortes terça dia 24")
RAW_DIR = os.path.join(BASE_DIR, "RAW_20")
ASS_DIR = os.path.join(BASE_DIR, "ASS_20")
VIDEO_DIR = os.path.join(BASE_DIR, "VIDEOS")
CONF_DIR = os.path.join(BASE_DIR, "CONFERIR")
HEADER_PILL = os.path.abspath("assets/brand/processed/header_pill_clean.png")

with open('scripts/selecao_20_hq_split.json', 'r', encoding='utf-8') as f:
    CORTES = json.load(f)

def render_cut(idx):
    item = CORTES[idx]
    corte_num = f"corte_{idx+1:02d}"
    creator = item["creator"]
    raw_path = os.path.join(RAW_DIR, f"{corte_num}_{item['label']}.mp4")
    ass_path = os.path.join(ASS_DIR, f"{corte_num}_{item['label']}.ass")
    out_video_path = os.path.join(VIDEO_DIR, f"{corte_num}.mp4")
    conf_path = os.path.join(CONF_DIR, f"{corte_num}-conferir.jpg")
    
    if not os.path.exists(raw_path):
        print(f"[ERRO] RAW não encontrado: {raw_path}")
        return False
    if not os.path.exists(ass_path):
        print(f"[ERRO] ASS não encontrado: {ass_path}")
        return False
        
    print(f"\n=======================================================")
    print(f"[{idx+1:02d}/20] Renderizando {corte_num}: {item['title']} ({creator})")
    print(f"=======================================================")
    
    ass_escaped = ass_path.replace("\\", "/").replace(":", "\\:")
    
    if creator == "Paulinho o Loko":
        cam_crop = "crop=495:280:10:10"
        game_crop = "crop=910:1080:505:0"
    else: # Davy Jones
        cam_crop = "crop=415:240:1500:95"
        game_crop = "crop=910:1080:505:0"
        
    filter_complex = (
        f"[0:v]{cam_crop},scale=1080:640:force_original_aspect_ratio=increase,crop=1080:640[cam];"
        f"[0:v]{game_crop},scale=1080:1280[game];"
        f"[cam][game]vstack=inputs=2[stacked];"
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
        out_video_path
    ]
    
    t0 = time.time()
    res = subprocess.run(cmd, capture_output=True, text=True, errors="ignore")
    dur_render = time.time() - t0
    
    if res.returncode == 0 and os.path.exists(out_video_path):
        size_mb = os.path.getsize(out_video_path) / (1024 * 1024)
        print(f"[OK] {corte_num} renderizado em {dur_render:.1f}s ({size_mb:.2f} MB)")
        
        # Gerar folha de contato 3x3 atualizada
        vf_contact = "select='not(mod(n\\,60))',scale=360:640,tile=3x3"
        cmd_qa = [
            "ffmpeg", "-y",
            "-i", out_video_path,
            "-vf", vf_contact,
            "-vframes", "1",
            "-update", "1",
            conf_path
        ]
        subprocess.run(cmd_qa, capture_output=True)
        print(f"[QA] Folha 3x3 gerada: {conf_path}")
        return True
    else:
        print(f"[ERRO FFmpeg]: {res.stderr[-400:]}")
        return False

def main():
    start_idx = int(sys.argv[1]) if len(sys.argv) > 1 else 0
    end_idx = int(sys.argv[2]) if len(sys.argv) > 2 else len(CORTES)
    print(f"=== RE-RENDERIZANDO CORTES COM LEGENDAS CORRIGIDAS ({start_idx+1} A {end_idx}) ===")
    success_count = 0
    for i in range(start_idx, end_idx):
        if render_cut(i):
            success_count += 1
    print(f"\n=== CONCLUÍDO: {success_count}/{end_idx - start_idx} cortes renderizados com sucesso! ===")

if __name__ == "__main__":
    main()
