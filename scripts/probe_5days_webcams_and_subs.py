import os
import subprocess
import json
import cv2

CANDIDATES = [
    {"id": "QJZMDS25mm8", "name": "DMenor11", "seek": "00:15:00", "title": "Há algo muito escondido aqui e eu preciso descobrir mais!"},
    {"id": "-27kVOSDBko", "name": "Zero", "seek": "00:20:00", "title": "EXPLORANDO TUDO do MAPA | GAMEPLAY 4K 60 FPS"},
    {"id": "Evxi2k4S66k", "name": "EwertonFrazao", "seek": "00:15:00", "title": "GTA 6 FINAL 98% LIVE FRAZAO"},
    {"id": "kaoX3HL5YrI", "name": "HadesPlays", "seek": "00:02:30", "title": "5 SEGREDOS e Mistérios NÃO RESOLVIDOS"},
    {"id": "Y6QYSYu9fdQ", "name": "ReviewsDeGames_Meteorito", "seek": "00:02:00", "title": "O SEGREDO Revelado da Senhora do Meteorito e Easter Eggs"},
    {"id": "HOPKksWkf4o", "name": "ReviewsDeGames_All", "seek": "00:03:00", "title": "Todos os Easter Eggs INSANOS de GTA 6"},
    {"id": "dfcgQz5VpO4", "name": "DiogoMatheus", "seek": "00:02:00", "title": "ENCONTREI UM CARANGUEJO GIGANTE"},
    {"id": "TaDl0NDpcSs", "name": "HectorRP", "seek": "00:02:00", "title": "O MAIOR SEGREDO DESCOBERTO NO GTA 6"},
    {"id": "42XnEuujc30", "name": "AlbinoGames", "seek": "00:02:00", "title": "80+ DETALHES INSANOS no GTA 6"},
    {"id": "NQ3W-VFuNGI", "name": "OsielCDB", "seek": "00:02:00", "title": "ENTREI DE HELICÓPTERO NOS ESTÁDIOS DE GTA 6"}
]

PROBE_DIR = "data/research_lab/probe_5days"
os.makedirs(PROBE_DIR, exist_ok=True)
MODEL_PATH = r"C:\Users\Admin\.cache\rea-video\models\face_detection_yunet_2023mar.onnx"

detector = cv2.FaceDetectorYN.create(
    model=MODEL_PATH,
    config="",
    input_size=(1920, 1080),
    score_threshold=0.55,
    nms_threshold=0.3,
    top_k=5000
)

probe_report = []

for c in CANDIDATES:
    vid = c["id"]
    name = c["name"]
    url = f"https://www.youtube.com/watch?v={vid}"
    sample_vid = os.path.join(PROBE_DIR, f"{vid}_probe.mp4")
    frame_img = os.path.join(PROBE_DIR, f"{vid}_frame.jpg")
    
    print(f"\n[{name} - {vid}] Baixando 4s em {c['seek']} e legendas...")
    # 1. Legendas
    sub_cmd = [
        "yt-dlp", "--write-auto-sub", "--write-sub", "--sub-lang", "pt,pt-orig,pt-BR",
        "--sub-format", "json3", "--skip-download", "--no-warnings",
        "-o", os.path.join(PROBE_DIR, f"{vid}"),
        url
    ]
    subprocess.run(sub_cmd, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    
    # 2. Amostra de video 4s (max 1080p)
    if not os.path.exists(sample_vid):
        vid_cmd = [
            "yt-dlp", "-f", "bv*[height<=1080]/best[height<=1080]/best",
            "--external-downloader", "ffmpeg",
            "--external-downloader-args", f"ffmpeg_i:-ss {c['seek']} -t 4",
            "--no-warnings",
            "-o", sample_vid,
            url
        ]
        subprocess.run(vid_cmd, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        
    # Pode ter salvo com extensao .webm ou .mp4.webm
    actual_vid = None
    for f in os.listdir(PROBE_DIR):
        if f.startswith(f"{vid}_probe") and not f.endswith(".part"):
            actual_vid = os.path.join(PROBE_DIR, f)
            break
            
    faces_found = []
    res = [0, 0]
    if actual_vid:
        cap = cv2.VideoCapture(actual_vid)
        total = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
        # Pegar frame no meio
        cap.set(cv2.CAP_PROP_POS_FRAMES, max(0, total // 2))
        ret, frame = cap.read()
        cap.release()
        if ret:
            h, w = frame.shape[:2]
            res = [w, h]
            cv2.imwrite(frame_img, frame)
            detector.setInputSize((w, h))
            _, faces = detector.detect(frame)
            if faces is not None:
                for fc in faces:
                    fx, fy, fw, fh = int(fc[0]), int(fc[1]), int(fc[2]), int(fc[3])
                    score = float(fc[14])
                    # Filtrar se parece face de webcam (cantos) ou no jogo
                    in_corner = (fx < w * 0.35 or fx > w * 0.65) and (fy < h * 0.45 or fy > h * 0.55)
                    faces_found.append({
                        "x": fx, "y": fy, "w": fw, "h": fh,
                        "score": round(score, 2),
                        "in_corner": in_corner
                    })
    
    # Verificar arquivos de legenda
    subs = [f for f in os.listdir(PROBE_DIR) if f.startswith(vid) and f.endswith(".json3")]
    
    item = {
        "id": vid,
        "name": name,
        "title": c["title"],
        "res": res,
        "faces": faces_found,
        "subs": subs,
        "frame_img": frame_img if os.path.exists(frame_img) else None
    }
    probe_report.append(item)
    print(f"   Res: {res} | Faces: {len(faces_found)} {faces_found} | Subs: {subs}")

with open(os.path.join(PROBE_DIR, "probe_report.json"), "w", encoding="utf-8") as f:
    json.dump(probe_report, f, indent=2, ensure_ascii=False)

print("\nProbe concluído!")
