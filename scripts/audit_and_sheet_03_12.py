import os
import cv2
import numpy as np
import json
import subprocess

VIDEOS_DIR = "cortes descobertas 03-12/VIDEOS"
CONFERIR_DIR = "cortes descobertas 03-12/CONFERIR"
MODEL_PATH = r"C:\Users\Admin\.cache\rea-video\models\face_detection_yunet_2023mar.onnx"
os.makedirs(CONFERIR_DIR, exist_ok=True)

detector = cv2.FaceDetectorYN.create(
    model=MODEL_PATH, config="", input_size=(1080, 1920),
    score_threshold=0.55, nms_threshold=0.3, top_k=5000
)

results = {}

for i in range(1, 13):
    cid = f"corte_{i:02d}"
    vpath = os.path.join(VIDEOS_DIR, f"{cid}.mp4")
    spath = os.path.join(CONFERIR_DIR, f"{cid}-conferir.jpg")

    if not os.path.exists(vpath):
        print(f"[{cid}] Nao encontrado!")
        continue

    # ffprobe audio & video check
    probe_cmd = [
        "ffprobe", "-v", "error", "-show_entries",
        "stream=codec_type,codec_name,width,height,sample_rate",
        "-of", "json", vpath
    ]
    pr = subprocess.run(probe_cmd, capture_output=True, text=True)
    pdata = json.loads(pr.stdout) if pr.stdout.strip() else {}
    streams = pdata.get("streams", [])
    v_stream = next((s for s in streams if s.get("codec_type") == "video"), {})
    a_stream = next((s for s in streams if s.get("codec_type") == "audio"), {})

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

    # Checar faces em 2 frames diferentes (amostra 1 e amostra 4)
    faces_top = []
    for eval_idx in [sample_indices[1], sample_indices[4]]:
        cap.set(cv2.CAP_PROP_POS_FRAMES, eval_idx)
        ret, frame_eval = cap.read()
        if ret:
            h, w = frame_eval.shape[:2]
            detector.setInputSize((w, h))
            _, faces = detector.detect(frame_eval)
            if faces is not None:
                for f in faces:
                    fx, fy, fw, fh = int(f[0]), int(f[1]), int(f[2]), int(f[3])
                    score = float(f[14])
                    if fy < 640:
                        faces_top.append({"x": fx, "y": fy, "w": fw, "h": fh, "score": round(score, 2)})
            if faces_top:
                break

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
        "file_size_mb": sz_mb,
        "duration_sec": round(duration, 2),
        "video_res": f"{v_stream.get('width')}x{v_stream.get('height')}",
        "audio_codec": a_stream.get("codec_name"),
        "audio_sr": a_stream.get("sample_rate"),
        "faces_top_640": faces_top,
        "contact_sheet": spath
    }
    print(f"[{cid}] {sz_mb}MB | {duration:.1f}s | {results[cid]['video_res']} | Audio: {a_stream.get('codec_name')} {a_stream.get('sample_rate')}Hz | Faces Topo: {len(faces_top)} ({faces_top[0]['score'] if faces_top else 0})")

with open("cortes descobertas 03-12/auditoria_final.json", "w", encoding="utf-8") as f:
    json.dump(results, f, indent=2, ensure_ascii=False)
print("Auditoria concluida!")
