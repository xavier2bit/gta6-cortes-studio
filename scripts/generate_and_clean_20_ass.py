import os
import json
import re
from faster_whisper import WhisperModel

RAW_DIR = "cortes 20 novos/RAW"
ASS_DIR = "cortes 20 novos/ASS"
os.makedirs(ASS_DIR, exist_ok=True)

print("Carregando modelo Faster-Whisper base...")
model = WhisperModel("base", device="cpu", compute_type="int8")

ASS_HEADER = """[Script Info]
ScriptType: v4.00+
PlayResX: 1080
PlayResY: 1920
ScaledBorderAndShadow: yes

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Default,Arial Black,74,&H0000FFFF,&H00000000,&H00000000,&H00000000,-1,0,0,0,100,100,0,0,1,7,0,2,30,30,540,1
Style: Accent,Arial Black,74,&H00FFFFFF,&H00000000,&H00000000,&H00000000,-1,0,0,0,100,100,0,0,1,7,0,2,30,30,540,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""

def format_ass_time(seconds):
    h = int(seconds // 3600)
    m = int((seconds % 3600) // 60)
    s = seconds % 60
    return f"{h:01d}:{m:02d}:{s:05.2f}"

def clean_word(w):
    w = w.strip().upper()
    # Correção de alucinações e termos frequentes
    replacements = {
        "MONTE DE CHILE DE": "MOUNT CHILIAD",
        "CANTECÍNICA": "CUTSCENE",
        "RUDE-ME": "HUD",
        "PRELOCT": "PRELOAD",
        "VICE CITI": "VICE CITY",
        "ROQUE ESTAR": "ROCKSTAR",
        "ROCK STAR": "ROCKSTAR",
        "GTE": "GTA",
        "LIONIDA": "LEONIDA",
        "LIONIDAS": "LEONIDA",
        "SAN IN PLAY": "SANINPLAY",
        "DAVE JONES": "DAVY JONES",
        "DAY JONES": "DAVY JONES"
    }
    for k, v in replacements.items():
        if k in w:
            w = w.replace(k, v)
    return w

for i in range(1, 21):
    cid = f"corte_{i:02d}"
    raw_path = os.path.join(RAW_DIR, f"{cid}_raw.mp4")
    ass_path = os.path.join(ASS_DIR, f"{cid}.ass")
    
    if not os.path.exists(raw_path):
        print(f"[{cid}] Raw nao encontrado!")
        continue
        
    print(f"[{cid}] Transcrevendo {raw_path}...")
    segments, _ = model.transcribe(raw_path, language="pt", word_timestamps=True)
    
    words = []
    for s in segments:
        if s.words:
            for w in s.words:
                cleaned = clean_word(w.word)
                if cleaned and len(cleaned) > 0:
                    words.append({
                        "word": cleaned,
                        "start": w.start,
                        "end": w.end
                    })
                    
    # Agrupar palavras em blocos de 2 a 3 palavras para ritmo acelerado
    dialogues = []
    chunk_size = 2
    for j in range(0, len(words), chunk_size):
        chunk = words[j:j+chunk_size]
        if not chunk:
            continue
        st = format_ass_time(chunk[0]["start"])
        et = format_ass_time(chunk[-1]["end"])
        
        # Alternar estilo entre amarelo canario (Default) e branco puro (Accent)
        style = "Default" if (j // chunk_size) % 2 == 0 else "Accent"
        text = " ".join([w["word"] for w in chunk])
        
        # Prevenir repetições em loop consecutivas
        if dialogues and dialogues[-1]["text"] == text:
            continue
            
        dialogues.append({
            "start": st,
            "end": et,
            "style": style,
            "text": text
        })
        
    # Escrever arquivo .ass
    with open(ass_path, "w", encoding="utf-8") as f_ass:
        f_ass.write(ASS_HEADER)
        for d in dialogues:
            f_ass.write(f"Dialogue: 0,{d['start']},{d['end']},{d['style']},,0,0,0,,{d['text']}\n")
            
    print(f"[{cid}] ASS gerado com {len(dialogues)} eventos de fala.")

print("Todas as 20 legendas ASS foram geradas e higienizadas com sucesso!")
