import os
import sys
import json
import subprocess
import time
from faster_whisper import WhisperModel
import re

with open('scripts/selecao_20_hq_split.json', 'r', encoding='utf-8') as f:
    CORTES = json.load(f)

BASE_DIR = os.path.abspath("cortes terça dia 24")
RAW_DIR = os.path.join(BASE_DIR, "RAW_20")
ASS_DIR = os.path.join(BASE_DIR, "ASS_20")
VIDEO_DIR = os.path.join(BASE_DIR, "VIDEOS")
CONF_DIR = os.path.join(BASE_DIR, "CONFERIR")
META_DIR = os.path.join(BASE_DIR, "METADADOS")

for d in [RAW_DIR, ASS_DIR, VIDEO_DIR, CONF_DIR, META_DIR]:
    os.makedirs(d, exist_ok=True)

HEADER_PILL = os.path.abspath("assets/brand/processed/header_pill_clean.png")

def format_timestamp(seconds):
    hours = int(seconds // 3600)
    minutes = int((seconds % 3600) // 60)
    secs = int(seconds % 60)
    millis = int((seconds - int(seconds)) * 100)
    return f"{hours:01d}:{minutes:02d}:{secs:02d}.{millis:02d}"

def clean_word_text(text):
    text = re.sub(r'[^a-zA-Z0-9áàâãéèêíïóôõöúçñÁÀÂÃÉÈÊÍÏÓÔÕÖÚÇÑ!?.,-]', '', text)
    return text.upper()

def parse_time_to_seconds(t_str):
    parts = list(map(int, t_str.split(':')))
    if len(parts) == 3:
        return parts[0]*3600 + parts[1]*60 + parts[2]
    elif len(parts) == 2:
        return parts[0]*60 + parts[1]
    return int(parts[0])

def download_hq_raw(item, out_path):
    if os.path.exists(out_path) and os.path.getsize(out_path) > 1024 * 1024 * 3:
        print(f"[SKIP] RAW HQ já existe: {out_path} ({os.path.getsize(out_path)/(1024*1024):.2f} MB)")
        return True
    
    start_sec = parse_time_to_seconds(item["start"])
    end_sec = start_sec + item["dur"]
    start_fmt = f"{start_sec//3600:02d}:{(start_sec%3600)//60:02d}:{start_sec%60:02d}"
    end_fmt = f"{end_sec//3600:02d}:{(end_sec%3600)//60:02d}:{end_sec%60:02d}"
    sec_arg = f"*{start_fmt}-{end_fmt}"
    url = f"https://www.youtube.com/watch?v={item['id']}"
    
    print(f"\n[DOWNLOAD HQ] {item['label']} ({item['id']}) de {start_fmt} até {end_fmt}...")
    cmd = [
        "yt-dlp",
        "--download-sections", sec_arg,
        "-f", "bestvideo[height<=1080][fps>=60]+bestaudio/bestvideo[height<=1080]+bestaudio/best",
        "--merge-output-format", "mp4",
        "-o", out_path,
        url
    ]
    res = subprocess.run(cmd, capture_output=True, text=True, errors="ignore")
    if os.path.exists(out_path) and os.path.getsize(out_path) > 1024 * 1024 * 2:
        print(f"[OK] Baixado em HQ: {os.path.getsize(out_path)/(1024*1024):.2f} MB")
        return True
    else:
        print(f"[FALLBACK HQ] Baixando formato alternativo para {item['id']}...")
        cmd_fb = [
            "yt-dlp",
            "--download-sections", sec_arg,
            "-f", "best[height<=1080]/best",
            "--merge-output-format", "mp4",
            "-o", out_path,
            url
        ]
        res_fb = subprocess.run(cmd_fb, capture_output=True, text=True, errors="ignore")
        return os.path.exists(out_path) and os.path.getsize(out_path) > 1024 * 1024 * 2

def generate_ass_subtitles(model, raw_path, ass_path):
    print(f"[WHISPER] Transcrevendo com Lipsync por palavra: {raw_path}...")
    segments, info = model.transcribe(
        raw_path, 
        language="pt", 
        word_timestamps=True,
        vad_filter=True,
        vad_parameters=dict(min_silence_duration_ms=200)
    )
    
    words_list = []
    for segment in segments:
        for word in segment.words:
            w_text = clean_word_text(word.word)
            if w_text:
                words_list.append({
                    "word": w_text,
                    "start": max(0.0, word.start),
                    "end": max(word.start + 0.1, word.end)
                })
                
    chunks = []
    if words_list:
        current_chunk = [words_list[0]]
        for w in words_list[1:]:
            prev_w = current_chunk[-1]
            gap = w["start"] - prev_w["end"]
            chunk_duration = prev_w["end"] - current_chunk[0]["start"]
            
            # Quebra: silêncio > 0.3s, ou 3 palavras, ou duração > 1.2s
            if gap > 0.3 or len(current_chunk) >= 3 or chunk_duration >= 1.2:
                c_start = current_chunk[0]["start"]
                c_end = current_chunk[-1]["end"] + 0.1
                chunks.append({
                    "words": current_chunk,
                    "start": c_start,
                    "end": c_end
                })
                current_chunk = [w]
            else:
                current_chunk.append(w)
                
        if current_chunk:
            c_start = current_chunk[0]["start"]
            c_end = current_chunk[-1]["end"] + 0.1
            chunks.append({
                "words": current_chunk,
                "start": c_start,
                "end": c_end
            })

    # Lipsync estrito: sem sobreposição entre blocos
    for i in range(len(chunks) - 1):
        if chunks[i]["end"] > chunks[i+1]["start"]:
            chunks[i]["end"] = max(chunks[i]["start"] + 0.2, chunks[i+1]["start"] - 0.04)

    ass_header = """[Script Info]
ScriptType: v4.00+
PlayResX: 1080
PlayResY: 1920
ScaledBorderAndShadow: yes

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: TikTokYellow,Arial Black,74,&H0000FFFF,&H000000FF,&H00000000,&H90000000,-1,0,0,0,100,100,2,0,1,7,3,2,40,40,540,1
Style: TikTokWhite,Arial Black,74,&H00FFFFFF,&H000000FF,&H00000000,&H90000000,-1,0,0,0,100,100,2,0,1,7,3,2,40,40,540,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""
    events = []
    for idx, c in enumerate(chunks):
        start_str = format_timestamp(c["start"])
        end_str = format_timestamp(c["end"])
        phrase = " ".join([w["word"] for w in c["words"]])
        style = "TikTokYellow" if idx % 2 == 0 else "TikTokWhite"
        events.append(f"Dialogue: 0,{start_str},{end_str},{style},,0,0,0,,{phrase}")
        
    with open(ass_path, "w", encoding="utf-8") as f:
        f.write(ass_header + "\n".join(events) + "\n")
        
    print(f"[ASS] Gerado: {len(chunks)} blocos sincronizados.")
    return len(chunks)

def render_hq_split_cut(raw_path, ass_path, out_video_path, item):
    print(f"[RENDER HQ SPLIT] Renderizando {out_video_path}...")
    ass_escaped = ass_path.replace("\\", "/").replace(":", "\\:")
    creator = item["creator"]
    
    # Coordenadas calibradas de webcam e gameplay:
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
    
    res = subprocess.run(cmd, capture_output=True, text=True, errors="ignore")
    if res.returncode == 0 and os.path.exists(out_video_path):
        print(f"[OK] Renderizado em Alta Definição: {os.path.getsize(out_video_path)/(1024*1024):.2f} MB")
        return True
    else:
        print(f"[ERRO FFmpeg]:\n{res.stderr[-400:]}")
        return False

def generate_qa_and_meta(video_path, conf_path, meta_path, item, idx):
    vf_contact = "select='not(mod(n\\,60))',scale=360:640,tile=3x3"
    cmd_qa = [
        "ffmpeg", "-y",
        "-i", video_path,
        "-vf", vf_contact,
        "-vframes", "1",
        "-update", "1",
        conf_path
    ]
    subprocess.run(cmd_qa, capture_output=True)
    
    creator = item["creator"]
    title = item["title"]
    tags = f"#gta6 #gtavi #gta #gameplay #shorts #reels #tiktok #jogos #{creator.lower().replace(' ', '')}"
    
    copy_content = f"""Título: {title}
Criador: {creator}
Formato: Split-Screen 1080x1920 (Webcam Topo + Gameplay 1080p Nativo + Legendas Lipsync)
Horário Sugerido: Terça-feira (24/11) - Slot {idx+1:02d}

Descrição Oficial:
{title}
Gameplay épica de GTA 6 com {creator} no canal GG NO CHAT! 🔥
O que você achou dessa cena de Leonida? Deixa nos comentários!

Tags / Hashtags:
{tags}
"""
    with open(meta_path, "w", encoding="utf-8") as f:
        f.write(copy_content)

def process_batch(start_idx=0, end_idx=20):
    print(f"=== INICIANDO PIPELINE HQ SPLIT ({start_idx+1} A {end_idx}) ===")
    print("[INIT] Carregando modelo Faster-Whisper base...")
    model = WhisperModel("base", device="cpu", compute_type="int8")
    
    for i in range(start_idx, end_idx):
        item = CORTES[i]
        corte_num = f"corte_{i+1:02d}"
        print(f"\n=======================================================")
        print(f"[{i+1}/{len(CORTES)}] {corte_num} -> {item['title']} ({item['creator']})")
        print(f"=======================================================")
        
        raw_file = os.path.join(RAW_DIR, f"{corte_num}_{item['label']}.mp4")
        ass_file = os.path.join(ASS_DIR, f"{corte_num}_{item['label']}.ass")
        out_video = os.path.join(VIDEO_DIR, f"{corte_num}.mp4")
        conf_file = os.path.join(CONF_DIR, f"{corte_num}-conferir.jpg")
        meta_file = os.path.join(META_DIR, f"{corte_num}-copy.txt")
        
        # 1. Download HQ
        if not download_hq_raw(item, raw_file):
            print(f"[PULAR] Falha no download HQ de {item['id']}")
            continue
            
        # 2. Legendas ASS
        generate_ass_subtitles(model, raw_file, ass_file)
        
        # 3. Renderização HQ Split
        success = render_hq_split_cut(raw_file, ass_file, out_video, item)
        
        # 4. QA & Metadados
        if success:
            generate_qa_and_meta(out_video, conf_file, meta_file, item, i)
            print(f"[SUCESSO] {corte_num} 100% finalizado com Qualidade Máxima!")

if __name__ == "__main__":
    start = int(sys.argv[1]) if len(sys.argv) > 1 else 0
    end = int(sys.argv[2]) if len(sys.argv) > 2 else len(CORTES)
    process_batch(start, end)
