import os
import sys
import json
import re
import time
from faster_whisper import WhisperModel

RAW_DIR = "cortes quinta dia 26/RAW"
ASS_DIR = "cortes quinta dia 26/ASS"
os.makedirs(ASS_DIR, exist_ok=True)

def clean_word_text(text):
    text = re.sub(r'[^a-zA-Z0-9áàâãéèêíïóôõöúçñÁÀÂÃÉÈÊÍÏÓÔÕÖÚÇÑ!?.,-]', '', text)
    return text.upper()

def format_timestamp(seconds):
    hours = int(seconds // 3600)
    minutes = int((seconds % 3600) // 60)
    secs = int(seconds % 60)
    millis = int((seconds - int(seconds)) * 100)
    return f"{hours:01d}:{minutes:02d}:{secs:02d}.{millis:02d}"

def transcribe_one(model, raw_path, ass_path):
    print(f"\n[WHISPER] Transcrevendo {raw_path}...")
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
                
    print(f"[WHISPER] {len(words_list)} palavras detectadas.")
    
    chunks = []
    if words_list:
        current_chunk = [words_list[0]]
        for w in words_list[1:]:
            prev_w = current_chunk[-1]
            gap = w["start"] - prev_w["end"]
            chunk_duration = prev_w["end"] - current_chunk[0]["start"]
            
            if gap > 0.3 or len(current_chunk) >= 3 or chunk_duration >= 1.2:
                c_start = current_chunk[0]["start"]
                c_end = current_chunk[-1]["end"] + 0.08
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
            c_end = current_chunk[-1]["end"] + 0.08
            chunks.append({
                "words": current_chunk,
                "start": c_start,
                "end": c_end
            })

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
        t_start = format_timestamp(c["start"])
        t_end = format_timestamp(c["end"])
        txt = " ".join([w["word"] for w in c["words"]])
        style = "TikTokYellow" if (idx % 2 == 0) else "TikTokWhite"
        line = f"Dialogue: 0,{t_start},{t_end},{style},,0,0,0,,{txt}"
        events.append(line)
        
    with open(ass_path, "w", encoding="utf-8") as f:
        f.write(ass_header + "\n".join(events) + "\n")
    print(f"[OK] Legenda salva em {ass_path} ({len(chunks)} blocos).")

print("[INICIANDO TRANSCRIÇÃO PROGRESSIVA]")
model = WhisperModel("base", device="cpu", compute_type="int8")

# Processar arquivos RAW que ja existam
for i in range(1, 11):
    corte_id = f"corte_{i:02d}"
    raw_p = os.path.join(RAW_DIR, f"{corte_id}.mp4")
    ass_p = os.path.join(ASS_DIR, f"{corte_id}.ass")
    if os.path.exists(raw_p) and os.path.getsize(raw_p) > 1000000 and not os.path.exists(ass_p):
        transcribe_one(model, raw_p, ass_p)

print("[TRANSCRIÇÃO PROGRESSIVA FINALIZADA]")
