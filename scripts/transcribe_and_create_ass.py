import os
import sys
import json
import re
from faster_whisper import WhisperModel

def format_timestamp(seconds):
    hours = int(seconds // 3600)
    minutes = int((seconds % 3600) // 60)
    secs = int(seconds % 60)
    millis = int((seconds - int(seconds)) * 100)
    return f"{hours:01d}:{minutes:02d}:{secs:02d}.{millis:02d}"

def clean_word_text(text):
    text = re.sub(r'[^a-zA-Z0-9áàâãéèêíïóôõöúçñÁÀÂÃÉÈÊÍÏÓÔÕÖÚÇÑ!?.,-]', '', text)
    return text.upper()

def transcribe_and_make_ass(video_path, output_ass_path, model_size="base"):
    print(f"[WHISPER] Carregando modelo Faster-Whisper ({model_size})...")
    model = WhisperModel(model_size, device="cpu", compute_type="int8")
    
    print(f"[WHISPER] Transcrevendo {video_path}...")
    segments, info = model.transcribe(
        video_path, 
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
                
    print(f"[WHISPER] Total de palavras detectadas: {len(words_list)}")
    
    chunks = []
    if words_list:
        current_chunk = [words_list[0]]
        
        for w in words_list[1:]:
            prev_w = current_chunk[-1]
            gap = w["start"] - prev_w["end"]
            chunk_duration = prev_w["end"] - current_chunk[0]["start"]
            
            # Quebra: silêncio > 0.3s, ou atingiu 3 palavras, ou duração > 1.2s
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

    # Pós-processamento estrito de Lipsync e Anti-Sobreposição:
    # Garante que um bloco NUNCA invada o tempo do próximo bloco!
    for i in range(len(chunks) - 1):
        if chunks[i]["end"] > chunks[i+1]["start"]:
            chunks[i]["end"] = max(chunks[i]["start"] + 0.2, chunks[i+1]["start"] - 0.04)

    # Estilo Ouro TikTok / Reels:
    # Alignment=2 (inferior centralizado)
    # MarginV=540 (perfeitamente posicionado acima do rodapé da UI mobile e livre do HUD)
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
        
        # Alternância rítmica de estilo
        style = "TikTokYellow" if idx % 2 == 0 else "TikTokWhite"
        events.append(f"Dialogue: 0,{start_str},{end_str},{style},,0,0,0,,{phrase}")
        
    with open(output_ass_path, "w", encoding="utf-8") as f:
        f.write(ass_header + "\n".join(events) + "\n")
        
    print(f"[ASS] Salvo com sucesso em: {output_ass_path} ({len(chunks)} blocos limpos sem sobreposição)")
    return chunks

if __name__ == "__main__":
    if len(sys.argv) < 3:
        print("Uso: python transcribe_and_create_ass.py <video_in> <ass_out>")
        sys.exit(1)
    transcribe_and_make_ass(sys.argv[1], sys.argv[2])
