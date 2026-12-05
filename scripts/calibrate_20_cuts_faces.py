import subprocess
import json
import os
import cv2

# Criadores-alvo para os 20 novos cortes:
# 1. Davy Jones (m976m1r1dUo - Gameplayrj GTA 6 live)
# 2. Paulinho o Loko (20gVWhMgeCY - Paulinho GTA 6 Jóias)
# 3. LOUD Coringa (mQ4CfLekrFI - Coringa GTA VI Dia 2)
# 4. Lipão Gamer (xcPxcAVKMyI - Lipão Roubo a Bancos GTA 6)

VIDEOS = {
    "davy": {"id": "m976m1r1dUo", "sample_seek": "00:05:00"},
    "paulinho": {"id": "20gVWhMgeCY", "sample_seek": "00:02:00"},
    "coringa": {"id": "mQ4CfLekrFI", "sample_seek": "00:10:00"},
    "lipao": {"id": "xcPxcAVKMyI", "sample_seek": "00:02:00"}
}

os.makedirs("cortes 20 novos/CALIBRACAO", exist_ok=True)
MODEL_PATH = r"C:\Users\Admin\.cache\rea-video\models\face_detection_yunet_2023mar.onnx"

detector = cv2.FaceDetectorYN.create(
    model=MODEL_PATH,
    config="",
    input_size=(1920, 1080),
    score_threshold=0.6,
    nms_threshold=0.3,
    top_k=5000
)

calib_results = {}

for name, info in VIDEOS.items():
    vid_id = info["id"]
    sample_file = f"cortes 20 novos/CALIBRACAO/{name}_sample.mp4"
    frame_file = f"cortes 20 novos/CALIBRACAO/{name}_frame.jpg"
    
    if not os.path.exists(sample_file):
        url = f"https://www.youtube.com/watch?v={vid_id}"
        print(f"Baixando 5s de amostra para {name} ({vid_id})...")
        cmd = [
            "yt-dlp",
            "-f", "bv*[height<=1080]+ba/b[height<=1080]/best",
            "--external-downloader", "ffmpeg",
            "--external-downloader-args", f"ffmpeg_i:-ss {info['sample_seek']} -t 00:00:05",
            "-o", sample_file,
            url
        ]
        subprocess.run(cmd, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        
    if os.path.exists(sample_file):
        cap = cv2.VideoCapture(sample_file)
        ret, frame = cap.read()
        cap.release()
        if ret:
            cv2.imwrite(frame_file, frame)
            h, w = frame.shape[:2]
            detector.setInputSize((w, h))
            _, faces = detector.detect(frame)
            face_list = []
            if faces is not None:
                for f in faces:
                    fx, fy, fw, fh = int(f[0]), int(f[1]), int(f[2]), int(f[3])
                    score = float(f[14])
                    face_list.append({"x": fx, "y": fy, "w": fw, "h": fh, "score": score})
            calib_results[name] = {
                "id": vid_id,
                "resolution": [w, h],
                "faces": face_list
            }
            print(f"[{name}] Faces detectadas: {len(face_list)}")
            for f in face_list:
                print(f"   -> x={f['x']}, y={f['y']}, w={f['w']}, h={f['h']} (score {f['score']:.2f})")

with open("cortes 20 novos/CALIBRACAO/calibracao_webcam.json", "w", encoding="utf-8") as f:
    json.dump(calib_results, f, indent=2)
