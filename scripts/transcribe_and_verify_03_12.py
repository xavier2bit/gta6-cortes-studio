import os
import json
import re
import cv2
from faster_whisper import WhisperModel

RAW_DIR = "cortes descobertas 03-12/RAW"
ASS_DIR = "cortes descobertas 03-12/ASS"
MODEL_PATH = r"C:\Users\Admin\.cache\rea-video\models\face_detection_yunet_2023mar.onnx"
os.makedirs(ASS_DIR, exist_ok=True)

with open("cortes descobertas 03-12/especificacao_descobertas_03_12.json", "r", encoding="utf-8") as f:
    cortes = json.load(f)

detector = cv2.FaceDetectorYN.create(
    model=MODEL_PATH, config="", input_size=(1920, 1080),
    score_threshold=0.5, nms_threshold=0.3, top_k=5000
)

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
        "LEÔNIDAS": "LEONIDA",
        "CARANGUEIRO": "CARANGUEJO",
        "CARATERA": "CRATERA",
        "DR. MERLY": "DR. MERLY",
        "LÚCIA": "LUCIA",
        "DJEISON": "JASON"
    }
    for k, v in replacements.items():
        if k in w:
            w = w.replace(k, v)
    return w

def parse_crop_rect(cam_crop_str):
    # ex: crop=280:205:10:140,...
    m = re.search(r"crop=(\d+):(\d+):(\d+):(\d+)", cam_crop_str)
    if m:
        return tuple(int(x) for x in m.groups())
    return None

cam_audit = {}

for c in cortes:
    cid = c["id"]
    raw_path = os.path.join(RAW_DIR, f"{cid}_raw.mp4")
    ass_path = os.path.join(ASS_DIR, f"{cid}.ass")

    if not os.path.exists(raw_path):
        print(f"[{cid}] Raw nao encontrado!")
        continue

    # 1. Validar face na regiao da webcam (3 momentos: 20%, 50%, 80%)
    cap = cv2.VideoCapture(raw_path)
    total = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
    rect = parse_crop_rect(c["cam_crop"])
    hits = 0
    for frac in [0.2, 0.5, 0.8]:
        cap.set(cv2.CAP_PROP_POS_FRAMES, int(total * frac))
        ret, frame = cap.read()
        if ret and rect:
            cw, ch, cx, cy = rect
            h, w = frame.shape[:2]
            # Ajustar proporcionalmente caso o raw tenha resolucao diferente de 1920x1080
            sx, sy = w / 1920.0, h / 1080.0
            rx, ry, rw, rh = int(cx*sx), int(cy*sy), int(cw*sx), int(ch*sy)
            crop_img = frame[max(0, ry):min(h, ry+rh), max(0, rx):min(w, rx+rw)]
            if crop_img.size > 0:
                ch2, cw2 = crop_img.shape[:2]
                detector.setInputSize((cw2, ch2))
                _, faces = detector.detect(crop_img)
                if faces is not None and len(faces) > 0:
                    hits += 1
    cap.release()
    cam_audit[cid] = {"criador": c["criador"], "webcam_hits_3": hits}
    print(f"[{cid}] Webcam YuNet hits: {hits}/3 ({c['criador']})")

    # 2. Transcrever e gerar ASS sem sobreposicao
    segments, _ = model.transcribe(raw_path, language="pt", word_timestamps=True)
    words = []
    for s in segments:
        if s.words:
            for w in s.words:
                cleaned = clean_word(w.word)
                if cleaned:
                    words.append({"word": cleaned, "start": float(w.start), "end": float(w.end)})

    dialogues = []
    chunk_size = 2
    for j in range(0, len(words), chunk_size):
        chunk = words[j:j+chunk_size]
        if not chunk:
            continue
        st_sec = chunk[0]["start"]
        et_sec = chunk[-1]["end"]
        if et_sec <= st_sec:
            et_sec = st_sec + 0.35
        text = " ".join(w["word"] for w in chunk)
        if dialogues and dialogues[-1]["text"] == text:
            continue
        # Anti-sobreposicao estrita
        if dialogues and st_sec < dialogues[-1]["end_sec"] + 0.02:
            st_sec = dialogues[-1]["end_sec"] + 0.02
            if et_sec <= st_sec:
                et_sec = st_sec + 0.25
        style = "Default" if (len(dialogues)) % 2 == 0 else "Accent"
        dialogues.append({
            "start_sec": st_sec,
            "end_sec": et_sec,
            "start": format_ass_time(st_sec),
            "end": format_ass_time(et_sec),
            "style": style,
            "text": text
        })

    with open(ass_path, "w", encoding="utf-8") as f_ass:
        f_ass.write(ASS_HEADER)
        for d in dialogues:
            f_ass.write(f"Dialogue: 0,{d['start']},{d['end']},{d['style']},,0,0,0,,{d['text']}\n")
    print(f"[{cid}] ASS gerado com {len(dialogues)} blocos.")

with open("cortes descobertas 03-12/pre_audit_webcams.json", "w", encoding="utf-8") as f:
    json.dump(cam_audit, f, indent=2, ensure_ascii=False)
print("\nPre-auditoria e legendas ASS concluidas!")
