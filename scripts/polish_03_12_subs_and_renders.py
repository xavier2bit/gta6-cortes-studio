import os
import json
import subprocess
import cv2
import numpy as np

ASS_DIR = "cortes descobertas 03-12/ASS"
RAW_DIR = "cortes descobertas 03-12/RAW"
VIDEOS_DIR = "cortes descobertas 03-12/VIDEOS"
CONFERIR_DIR = "cortes descobertas 03-12/CONFERIR"
SPEC_PATH = "cortes descobertas 03-12/especificacao_descobertas_03_12.json"
HEADER_PILL = "assets/brand/processed/header_pill_clean.png"
MODEL_PATH = r"C:\Users\Admin\.cache\rea-video\models\face_detection_yunet_2023mar.onnx"

# 1. Higienização lexical específica
ASS_FIXES = {
    "HULCA": "É OCA",
    "CURCO": "OCU",
    "POTA ": "PORTA ",
    "DOUTOMÉLIO": "DR. MERLY",
    "NO DISTA": "NA MENTE",
    "COER": "CORRER",
    "MÁQUINA ZONA": "MAQUINONA",
    "POZO": "POUSO",
    "INDADA": "RÁPIDA",
    "FUI, ISSO": "FOI ISSO",
    "MEU MANDEIO": "MEU MANO",
    "TERNA,": "EXTERNA,",
    "GOBA CICLETA": "IGUAL BICICLETA",
    "ANTI.": "AGORA",
    "MOSCOW COURSE": "MUSCLE CARS",
    "TORITO": "TORETTO",
    "LOCAUS": "LOCAIS",
    "ELE COPTEROU": "HELICÓPTERO",
    "CASAR GRANDE": "CASA GRANDE",
    "DUMI": "DORMIR",
    "PÍSQUISA": "PESQUISA",
    "LEONI DA BLUIE": "LEONIDA BLUE",
    "SUBMETRADORA": "SUBMETRALHADORA",
    "LANTERRA": "LANTERNA"
}

for fname in sorted(os.listdir(ASS_DIR)):
    if not fname.endswith(".ass"):
        continue
    p = os.path.join(ASS_DIR, fname)
    with open(p, "r", encoding="utf-8") as f:
        txt = f.read()
    for bad, good in ASS_FIXES.items():
        txt = txt.replace(bad, good)
    with open(p, "w", encoding="utf-8") as f:
        f.write(txt)
print("Legendas ASS higienizadas com sucesso!")

# 2. Atualizar crops do Ewerton Frazao (09, 10) e Diogo Matheus (11, 12)
with open(SPEC_PATH, "r", encoding="utf-8") as f:
    cortes = json.load(f)

for c in cortes:
    if c["id"] in ["corte_09", "corte_10"]:
        c["cam_crop"] = "crop=306:290:1598:88,scale=1080:640:force_original_aspect_ratio=increase,crop=1080:640"
        c["game_crop"] = "crop=910:950:505:0,scale=1080:1280"
    elif c["id"] in ["corte_11", "corte_12"]:
        c["cam_crop"] = "crop=420:260:1430:235,scale=1080:640:force_original_aspect_ratio=increase,crop=1080:640"
        c["game_crop"] = "crop=890:950:415:0,scale=1080:1280"
    else:
        c["game_crop"] = "crop=910:950:505:0,scale=1080:1280"

with open(SPEC_PATH, "w", encoding="utf-8") as f:
    json.dump(cortes, f, indent=2, ensure_ascii=False)

# 3. Re-renderizar os 12 cortes com as melhorias aplicadas
for c in cortes:
    cid = c["id"]
    raw_path = os.path.join(RAW_DIR, f"{cid}_raw.mp4").replace("\\", "/")
    ass_path = os.path.join(ASS_DIR, f"{cid}.ass").replace("\\", "/").replace(":", "\\:")
    out_video = os.path.join(VIDEOS_DIR, f"{cid}.mp4").replace("\\", "/")

    cam_filter = f"[0:v]{c['cam_crop']}[cam_top];"
    game_filter = f"[0:v]{c['game_crop']}[game_bot];"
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
        "-i", HEADER_PILL,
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
    subprocess.run(cmd, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    sz = os.path.getsize(out_video) / (1024 * 1024)
    print(f"[{cid}] Re-renderizado: {sz:.2f} MB")

# 4. Re-gerar folhas 3x3 e auditar YuNet
detector = cv2.FaceDetectorYN.create(
    model=MODEL_PATH, config="", input_size=(1080, 1920),
    score_threshold=0.55, nms_threshold=0.3, top_k=5000
)

results = {}
for c in cortes:
    cid = c["id"]
    vpath = os.path.join(VIDEOS_DIR, f"{cid}.mp4")
    spath = os.path.join(CONFERIR_DIR, f"{cid}-conferir.jpg")
    cap = cv2.VideoCapture(vpath)
    total = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
    fps = cap.get(cv2.CAP_PROP_FPS) or 60.0
    duration = total / fps
    sample_indices = [int(total * (j + 0.5) / 9) for j in range(9)]
    sheet_frames = []
    for s_idx in sample_indices:
        cap.set(cv2.CAP_PROP_POS_FRAMES, s_idx)
        ret, frame = cap.read()
        if ret:
            sheet_frames.append(cv2.resize(frame, (360, 640)))

    faces_top = []
    cap.set(cv2.CAP_PROP_POS_FRAMES, sample_indices[1])
    ret, fev = cap.read()
    if ret:
        h, w = fev.shape[:2]
        detector.setInputSize((w, h))
        _, faces = detector.detect(fev)
        if faces is not None:
            for f in faces:
                if int(f[1]) < 640:
                    faces_top.append({"x": int(f[0]), "y": int(f[1]), "w": int(f[2]), "h": int(f[3]), "score": round(float(f[14]), 2)})
    cap.release()
    if len(sheet_frames) == 9:
        grid = np.vstack([
            np.hstack(sheet_frames[0:3]),
            np.hstack(sheet_frames[3:6]),
            np.hstack(sheet_frames[6:9])
        ])
        cv2.imwrite(spath, grid, [cv2.IMWRITE_JPEG_QUALITY, 85])
    sz_mb = round(os.path.getsize(vpath) / (1024 * 1024), 2)
    results[cid] = {
        "criador": c["criador"],
        "titulo": c["titulo"],
        "file_size_mb": sz_mb,
        "duration_sec": round(duration, 2),
        "faces_top_count": len(faces_top),
        "top_score": faces_top[0]["score"] if faces_top else 0
    }
    print(f"[{cid}] Auditoria pos-polimento: {sz_mb}MB | Faces Topo: {len(faces_top)} (score={results[cid]['top_score']})")

with open("cortes descobertas 03-12/auditoria_final.json", "w", encoding="utf-8") as f:
    json.dump(results, f, indent=2, ensure_ascii=False)
print("Polimento integral concluido!")
