import asyncio
import os
import sys
import json
import subprocess
from pathlib import Path
import edge_tts

ROOT = Path("f:/GTA 6 CORTES")
TEMP = ROOT / "temp"
TEMP.mkdir(exist_ok=True)
OUTPUT_VIDEOS = ROOT / "50_CORTES_AMANHA" / "VIDEOS"
OUTPUT_CONFERIR = ROOT / "50_CORTES_AMANHA" / "CONFERIR"
OUTPUT_METADADOS = ROOT / "50_CORTES_AMANHA" / "METADADOS"
FONTS_DIR = ROOT / "assets" / "fonts"
HEADER_PILL = ROOT / "assets" / "brand" / "processed" / "header_pill_clean.png"
LABEL_SPEED_16 = ROOT / "temp" / "label_speed_16.png"

# Dubbing scripts definition
DUBBING_CONFIGS = {
    "corte_16": {
        "id": "corte_16",
        "video_input": ROOT / "lives/OIeLbmyraRQ/trechos/speed_corte_02_sync.mp4",
        "duration": 41.0,
        "hook": "E O SPEED que DELETOU SEU SAVE! 😱💀",
        "label": "E O SPEED que DELETOU SEU SAVE",
        "cta": "O QUE VOCÊ FARIA SE APAGASSE O SAVE APÓS 52 HORAS? 👇",
        "dialogues": [
            {
                "start": 1.0,
                "speaker": "speed",
                "voice": "pt-BR-AntonioNeural",
                "rate": "+25%",
                "pitch": "+4Hz",
                "text": "Mano... mano, tô fora! Vou fechar a live agora! Você me mandou apertar..."
            },
            {
                "start": 5.4,
                "speaker": "friend",
                "voice": "pt-BR-ThalitaMultilingualNeural",
                "rate": "+15%",
                "pitch": "+0Hz",
                "text": "Não, eu mandei carregar!"
            },
            {
                "start": 7.6,
                "speaker": "speed",
                "voice": "pt-BR-AntonioNeural",
                "rate": "+25%",
                "pitch": "+5Hz",
                "text": "Mano... mano, que loucura é essa?!"
            },
            {
                "start": 16.5,
                "speaker": "speed",
                "voice": "pt-BR-AntonioNeural",
                "rate": "+25%",
                "pitch": "+4Hz",
                "text": "Ele apontou pro botão e mandou carregar! Meu cérebro... mano, tô há cinquenta e duas horas sem dormir! Meu cérebro foi lá e clicou!"
            },
            {
                "start": 25.0,
                "speaker": "friend",
                "voice": "pt-BR-ThalitaMultilingualNeural",
                "rate": "+15%",
                "pitch": "+0Hz",
                "text": "Calma, você ainda consegue voltar antes da missão final..."
            },
            {
                "start": 30.6,
                "speaker": "speed",
                "voice": "pt-BR-AntonioNeural",
                "rate": "+25%",
                "pitch": "+6Hz",
                "text": "Meu Deus, mano... EU ACABEI DE APAGAR O JOGO! Eu cliquei porque ele apontou pra tela, mano!"
            }
        ]
    },
    "corte_17": {
        "id": "corte_17",
        "video_input": ROOT / "lives/OIeLbmyraRQ/trechos/speed_corte_03_sync.mp4",
        "duration": 33.0,
        "hook": "SPEED INDIGNADO COM LUCIA E JASON NO GTA 6! 💔😂",
        "cta": "LUCIA E JASON DEVEM FICAR JUNTOS NO FINAL? 👇 VOTE!",
        "dialogues": [
            {
                "start": 1.2,
                "speaker": "game",
                "voice": "pt-BR-FranciscaNeural",
                "rate": "+5%",
                "pitch": "-2Hz",
                "text": "Pelo menos um de nós dois consegue escapar com vida..."
            },
            {
                "start": 9.2,
                "speaker": "speed",
                "voice": "pt-BR-AntonioNeural",
                "rate": "+25%",
                "pitch": "+4Hz",
                "text": "Não tem cabimento eu ter me matado cinquenta e duas horas pra vocês dois se separarem, mano! Sem chance! É melhor morrerem juntos igual Bonnie e Clyde!"
            },
            {
                "start": 21.4,
                "speaker": "speed",
                "voice": "pt-BR-AntonioNeural",
                "rate": "+25%",
                "pitch": "+5Hz",
                "text": "Não tem a menor condição de eu ter ficado acordado tanto tempo pra vocês terminarem! Que palhaçada é essa?!"
            }
        ]
    }
}

async def generate_speech_parts(cfg):
    parts = []
    cut_id = cfg["id"]
    for idx, d in enumerate(cfg["dialogues"]):
        out_file = TEMP / f"{cut_id}_part_{idx}.mp3"
        comm = edge_tts.Communicate(d["text"], d["voice"], rate=d["rate"], pitch=d["pitch"])
        await comm.save(str(out_file))
        
        # Get duration with ffprobe
        res = subprocess.check_output([
            "ffprobe", "-v", "error", "-show_entries", "format=duration",
            "-of", "default=noprint_wrappers=1:nokey=1", str(out_file)
        ])
        dur = float(res.strip())
        parts.append({
            "file": out_file,
            "start": d["start"],
            "duration": dur,
            "end": d["start"] + dur,
            "text": d["text"],
            "speaker": d["speaker"]
        })
        print(f"[{cut_id}] Part {idx} ({d['speaker']}): start={d['start']}s dur={dur:.2f}s -> {d['text'][:40]}...")
    return parts

def assemble_dubbing_audio(parts, total_duration, out_audio):
    # Assemble all speech parts using ffmpeg adelay and amix
    inputs = []
    filter_delays = []
    for idx, p in enumerate(parts):
        inputs.extend(["-i", str(p["file"])])
        delay_ms = int(p["start"] * 1000)
        filter_delays.append(f"[{idx}:a]adelay={delay_ms}|{delay_ms}[a{idx}]")
    
    amix_inputs = "".join([f"[a{i}]" for i in range(len(parts))])
    filter_str = ";".join(filter_delays) + f";{amix_inputs}amix=inputs={len(parts)}:dropout_transition=0:normalize=0[outa]"
    
    cmd = ["ffmpeg", "-y"] + inputs + [
        "-filter_complex", filter_str,
        "-map", "[outa]",
        "-t", str(total_duration),
        str(out_audio)
    ]
    subprocess.check_call(cmd)
    print(f"Assembled dubbing audio: {out_audio}")

def format_ass_time(seconds):
    h = int(seconds // 3600)
    m = int((seconds % 3600) // 60)
    s = seconds % 60
    return f"{h}:{m:02d}:{s:05.2f}"

def create_ass_subtitles(cfg, parts, ass_path):
    header = f"""[Script Info]
Title: GTA VI Cortes Studio - Speed Dubbing PT-BR
ScriptType: v4.00+
PlayResX: 1080
PlayResY: 1920
ScaledBorderAndShadow: yes

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: SpeedDefault,Montserrat ExtraBold,74,&H0000FFFF,&H0000F0FF,&H00000000,&H80000000,-1,0,0,0,100,100,0,0,1,5.5,2,2,40,40,380,1
Style: FriendDefault,Montserrat ExtraBold,70,&H00FFFFFF,&H0000F0FF,&H00000000,&H80000000,-1,0,0,0,100,100,0,0,1,5.0,2,2,40,40,380,1
Style: HookStyle,Montserrat Black,76,&H0000F0FF,&H000000FF,&H00000000,&H90000000,-1,0,0,0,100,100,0,0,1,6.0,3,8,30,30,130,1
Style: CtaStyle,Montserrat ExtraBold,66,&H0000FFFF,&H00FFFFFF,&H00000000,&H90000000,-1,0,0,0,100,100,0,0,1,5.5,2,2,40,40,400,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""
    events = []
    
    # Hook Visual (0s to 3.5s)
    events.append(f"Dialogue: 1,0:00:00.00,0:00:03.50,HookStyle,,0,0,0,,{{\\fad(200,200)}}{cfg['hook']}")
    
    # Dialogues
    for p in parts:
        st = format_ass_time(p["start"])
        et = format_ass_time(p["end"] + 0.3)
        style = "SpeedDefault" if p["speaker"] == "speed" else "FriendDefault"
        # Dynamic pop-up effect
        text = f"{{\\fscx112\\fscy112\\t(0,90,\\fscx100\\fscy100)}}{p['text']}"
        events.append(f"Dialogue: 0,{st},{et},{style},,0,0,0,,{text}")
        
    # CTA Visual (last 4 seconds)
    cta_start = format_ass_time(cfg["duration"] - 4.0)
    cta_end = format_ass_time(cfg["duration"])
    events.append(f"Dialogue: 1,{cta_start},{cta_end},CtaStyle,,0,0,0,,{{\\fad(150,150)}}{cfg['cta']}")
    
    with open(ass_path, "w", encoding="utf-8") as f:
        f.write(header + "\n".join(events) + "\n")
    print(f"Generated ASS subtitles: {ass_path}")

def create_label_png(label_text, output_png):
    svg_path = output_png.with_suffix('.svg')
    svg = f"""<svg width="1080" height="120" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="neonGrad" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="#FF2A85"/>
      <stop offset="50%" stop-color="#FFD60A"/>
      <stop offset="100%" stop-color="#00F0FF"/>
    </linearGradient>
    <filter id="shadow" x="-20%" y="-20%" width="140%" height="140%">
      <feDropShadow dx="0" dy="6" stdDeviation="8" flood-color="#000000" flood-opacity="0.9"/>
    </filter>
  </defs>
  <g filter="url(#shadow)">
    <rect x="70" y="10" width="940" height="98" rx="24" fill="#0A0616" fill-opacity="0.95" stroke="url(#neonGrad)" stroke-width="4"/>
    <text x="540" y="74" font-family="Montserrat, Anton, Arial Black, sans-serif" font-weight="900" font-size="44" fill="#FFFFFF" text-anchor="middle" letter-spacing="1.5">{label_text}</text>
  </g>
</svg>"""
    with open(svg_path, "w", encoding="utf-8") as f:
        f.write(svg)
    subprocess.check_call(["ffmpeg", "-y", "-i", str(svg_path), str(output_png)])
    print(f"Label PNG gerado: {output_png}")

def render_dubbed_video(cfg, dubbing_audio, ass_path, output_mp4):
    esc_ass = str(ass_path).replace("\\", "/").replace(":", "\\:")
    esc_fonts = str(FONTS_DIR).replace("\\", "/").replace(":", "\\:")
    esc_pill = str(HEADER_PILL).replace("\\", "/").replace(":", "\\:")
    
    inputs = [
        "-i", str(cfg["video_input"]),
        "-i", str(dubbing_audio),
        "-i", str(HEADER_PILL)
    ]
    
    has_label = bool(cfg.get("label"))
    if has_label:
        label_png = TEMP / f"label_{cfg['id']}.png"
        create_label_png(cfg["label"], label_png)
        inputs.extend(["-i", str(label_png)])
    
    # Filter graph
    filters = [
        f"[0:v]setpts=PTS-STARTPTS,crop=810:1440:875:0,scale=1080:1920:flags=lanczos,unsharp=3:3:0.5:3:3:0.0[game_base]",
        f"[0:v]setpts=PTS-STARTPTS,crop=520:340:0:610,scale=400:270:flags=lanczos,unsharp=3:3:0.5:3:3:0.0[cam_scaled]",
        f"[game_base][cam_scaled]overlay=640:110[with_pip]",
        f"[with_pip][2:v]overlay=(W-w)/2:25[with_header]"
    ]
    
    curr_v = "[with_header]"
    if has_label:
        filters.append(f"{curr_v}[3:v]overlay=0:395[with_label]")
        curr_v = "[with_label]"
        
    filters.append(f"{curr_v}subtitles='{esc_ass}':fontsdir='{esc_fonts}'[v_out]")
    filters.append(f"[0:a]volume=0.20[bg_a]")
    filters.append(f"[1:a]volume=1.25[fg_a]")
    filters.append(f"[bg_a][fg_a]amix=inputs=2:duration=first:dropout_transition=2,highpass=f=80,loudnorm=I=-16.0:TP=-1.0:LRA=11.0[a_out]")
    
    filter_complex = ";".join(filters)
    
    cmd = [
        "ffmpeg", "-y"
    ] + inputs + [
        "-filter_complex", filter_complex,
        "-map", "[v_out]",
        "-map", "[a_out]",
        "-c:v", "libx264",
        "-preset", "fast",
        "-crf", "19",
        "-c:a", "aac",
        "-b:a", "192k",
        "-pix_fmt", "yuv420p",
        "-t", str(cfg["duration"]),
        str(output_mp4)
    ]
    print(f"\n[FFMPEG] Renderizando {output_mp4.name} ({cfg['duration']}s)...")
    subprocess.check_call(cmd)
    print(f"[FFMPEG] Render finalizado: {output_mp4}")

def generate_contact_sheet(video_path, sheet_path):
    cmd = [
        "ffmpeg", "-y",
        "-i", str(video_path),
        "-vf", "select='not(mod(n\\,45))',scale=360:640,tile=3x3",
        "-frames:v", "1",
        "-q:v", "2",
        str(sheet_path)
    ]
    subprocess.check_call(cmd)
    print(f"[QA] Folha de prova gerada: {sheet_path}")

async def main():
    target_cuts = [sys.argv[1]] if len(sys.argv) > 1 else ["corte_16", "corte_17"]
    for cut_key in target_cuts:
        cfg = DUBBING_CONFIGS[cut_key]
        print(f"\n{'='*60}\nINICIANDO PROCESSO DE DUBLAGEM: {cfg['id']}\n{'='*60}")
        
        # 1. Gerar partes de fala com edge-tts
        parts = await generate_speech_parts(cfg)
        
        # 2. Montar trilha de fala sincronizada
        dub_audio = TEMP / f"{cfg['id']}_speech_track.wav"
        assemble_dubbing_audio(parts, cfg["duration"], dub_audio)
        
        # 3. Gerar legendas ASS
        ass_path = TEMP / f"{cfg['id']}_dubbed.ass"
        create_ass_subtitles(cfg, parts, ass_path)
        
        # 4. Renderizar vídeo final com áudio mixado + ducking + PiP + legendas
        out_mp4 = OUTPUT_VIDEOS / f"{cfg['id']}.mp4"
        render_dubbed_video(cfg, dub_audio, ass_path, out_mp4)
        
        # 5. Folha de prova
        sheet_path = OUTPUT_CONFERIR / f"{cfg['id']}-conferir.jpg"
        generate_contact_sheet(out_mp4, sheet_path)
        
        print(f"Sucesso total para {cfg['id']}!")

if __name__ == "__main__":
    asyncio.run(main())
