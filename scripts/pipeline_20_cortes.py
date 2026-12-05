import os
import sys
import json
import subprocess
import time
from faster_whisper import WhisperModel
import re

# Carregar seleção dos 20 cortes
with open('scripts/selecao_20_cortes.json', 'r', encoding='utf-8') as f:
    CORTES = json.load(f)

# Pastas de saída
BASE_DIR = os.path.abspath("cortes terça dia 24")
RAW_DIR = os.path.join(BASE_DIR, "RAW_20")
ASS_DIR = os.path.join(BASE_DIR, "ASS_20")
VIDEO_DIR = os.path.join(BASE_DIR, "VIDEOS")
CONF_DIR = os.path.join(BASE_DIR, "CONFERIR")
META_DIR = os.path.join(BASE_DIR, "METADADOS")

for d in [RAW_DIR, ASS_DIR, VIDEO_DIR, CONF_DIR, META_DIR]:
    os.makedirs(d, exist_ok=True)

# Assets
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

def download_raw(item, out_path):
    if os.path.exists(out_path) and os.path.getsize(out_path) > 1024 * 500:
        print(f"[SKIP] RAW já existe: {out_path}")
        return True
    
    start_sec = parse_time_to_seconds(item["start"])
    end_sec = start_sec + item["dur"]
    start_fmt = f"{start_sec//3600:02d}:{(start_sec%3600)//60:02d}:{start_sec%60:02d}"
    end_fmt = f"{end_sec//3600:02d}:{(end_sec%3600)//60:02d}:{end_sec%60:02d}"
    
    sec_arg = f"*{start_fmt}-{end_fmt}"
    url = f"https://www.youtube.com/watch?v={item['id']}"
    
    print(f"\n[DOWNLOAD] {item['label']} ({item['id']}) de {start_fmt} até {end_fmt}...")
    cmd = [
        "yt-dlp",
        "--download-sections", sec_arg,
        "-f", "bestvideo[height<=1080]+bestaudio/best[height<=1080]/best",
        "--merge-output-format", "mp4",
        "-o", out_path,
        url
    ]
    res = subprocess.run(cmd, capture_output=True, text=True, errors="ignore")
    if os.path.exists(out_path) and os.path.getsize(out_path) > 1024 * 500:
        print(f"[OK] Baixado com sucesso: {os.path.getsize(out_path)/(1024*1024):.2f} MB")
        return True
    else:
        print(f"[FALLBACK] Tentando formato universal para {item['id']}...")
        cmd_fb = [
            "yt-dlp",
            "--download-sections", sec_arg,
            "-f", "best[height<=720]/best",
            "-o", out_path,
            url
        ]
        res_fb = subprocess.run(cmd_fb, capture_output=True, text=True, errors="ignore")
        return os.path.exists(out_path) and os.path.getsize(out_path) > 1024 * 500

def generate_ass_subtitles(model, raw_path, ass_path):
    print(f"[WHISPER] Transcrevendo com Lipsync: {raw_path}...")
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

def render_vertical_cut(raw_path, ass_path, out_video_path, item):
    print(f"[RENDER] Renderizando {out_video_path}...")
    
    ass_escaped = ass_path.replace("\\", "/").replace(":", "\\:")
    creator = item["creator"]
    
    # 1. Composição de Alta Imersão por Criador:
    if creator == "Paulinho o Loko":
        # Paulinho: Gameplay central imersivo 1080x1920 + Webcam no topo
        filter_complex = (
            f"[0:v]crop=608:1080:656:0,scale=1080:1920[gameplay];"
            f"[0:v]crop=495:280:10:10,scale=540:305[webcam];"
            f"[gameplay][webcam]overlay=(W-w)/2:120[with_cam];"
            f"[with_cam][1:v]overlay=(W-w)/2:25[with_hdr];"
            f"[with_hdr]ass='{ass_escaped}'[v_out]"
        )
    elif creator == "Davy Jones":
        # Davy Jones: Gameplay central imersivo + Webcam recortada no topo
        filter_complex = (
            f"[0:v]crop=608:1080:656:0,scale=1080:1920[gameplay];"
            f"[0:v]crop=500:350:1400:20,scale=520:364[webcam];"
            f"[gameplay][webcam]overlay=(W-w)/2:120[with_cam];"
            f"[with_cam][1:v]overlay=(W-w)/2:25[with_hdr];"
            f"[with_hdr]ass='{ass_escaped}'[v_out]"
        )
    else:
        # Sidão Games (Comparações / Análises 4K): Split com fundo blur cinematográfico para não cortar gráficos
        filter_complex = (
            f"[0:v]split=2[bg_in][fg_in];"
            f"[bg_in]scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,boxblur=25:5[bg];"
            f"[fg_in]scale=1080:1920:force_original_aspect_ratio=decrease[fg];"
            f"[bg][fg]overlay=(W-w)/2:(H-h)/2[base];"
            f"[base][1:v]overlay=(W-w)/2:25[with_hdr];"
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
        "-crf", "20",
        "-pix_fmt", "yuv420p",
        "-c:a", "aac",
        "-ar", "48000",
        "-b:a", "192k",
        "-movflags", "+faststart",
        out_video_path
    ]
    
    res = subprocess.run(cmd, capture_output=True, text=True, errors="ignore")
    if res.returncode == 0 and os.path.exists(out_video_path):
        print(f"[OK] Renderizado com sucesso: {os.path.getsize(out_video_path)/(1024*1024):.2f} MB")
        return True
    else:
        # Fallback para o layout seguro caso o crop específico do criador falhe
        print(f"[FALLBACK RENDER] Tentando layout universal seguro...")
        fb_complex = (
            f"[0:v]split=2[bg_in][fg_in];"
            f"[bg_in]scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,boxblur=25:5[bg];"
            f"[fg_in]scale=1080:1920:force_original_aspect_ratio=decrease[fg];"
            f"[bg][fg]overlay=(W-w)/2:(H-h)/2[base];"
            f"[base][1:v]overlay=(W-w)/2:25[with_hdr];"
            f"[with_hdr]ass='{ass_escaped}'[v_out]"
        )
        cmd_fb = [
            "ffmpeg", "-y",
            "-i", raw_path,
            "-i", HEADER_PILL,
            "-filter_complex", fb_complex,
            "-map", "[v_out]",
            "-map", "0:a?",
            "-af", audio_filter,
            "-c:v", "libx264",
            "-preset", "veryfast",
            "-crf", "20",
            "-pix_fmt", "yuv420p",
            "-c:a", "aac",
            "-ar", "48000",
            "-b:a", "192k",
            "-movflags", "+faststart",
            out_video_path
        ]
        res_fb = subprocess.run(cmd_fb, capture_output=True, text=True, errors="ignore")
        return res_fb.returncode == 0 and os.path.exists(out_video_path)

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
    print(f"=== INICIANDO PIPELINE DE {start_idx+1} A {end_idx} (TOTAL: {end_idx - start_idx}) ===")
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
        
        # 1. Download
        if not download_raw(item, raw_file):
            print(f"[PULAR] Falha ao baixar {item['id']}")
            continue
            
        # 2. Legendas ASS
        generate_ass_subtitles(model, raw_file, ass_file)
        
        # 3. Renderização
        success = render_vertical_cut(raw_file, ass_file, out_video, item)
        
        # 4. QA & Metadados
        if success:
            generate_qa_and_meta(out_video, conf_file, meta_file, item, i)
            print(f"[SUCESSO] {corte_num} 100% finalizado com QA e Metadados!")

if __name__ == "__main__":
    start = int(sys.argv[1]) if len(sys.argv) > 1 else 0
    end = int(sys.argv[2]) if len(sys.argv) > 2 else len(CORTES)
    process_batch(start, end)
