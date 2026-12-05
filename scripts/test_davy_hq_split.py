import subprocess
import os

url = 'https://www.youtube.com/watch?v=-zS7PW3XDSg'
out_raw = os.path.abspath('temp/test_hq_davy.mp4')

print("Baixando Davy em 1080p...")
cmd_dl = [
    'yt-dlp',
    '--download-sections', '*00:00:15-00:01:00',
    '-f', '299+140/303+251/bestvideo[height<=1080]+bestaudio/best',
    '--merge-output-format', 'mp4',
    '-o', out_raw,
    url
]
subprocess.run(cmd_dl, capture_output=True)

video_in = out_raw
header_in = os.path.abspath('assets/brand/processed/header_pill_clean.png')
ass_in = os.path.abspath('cortes terça dia 24/ASS_20/corte_15_davy_mandou_a_real.ass').replace('\\', '/').replace(':', '\\:')
video_out = os.path.abspath('temp/test_split_hq_davy.mp4')

filter_complex = (
    "[0:v]crop=415:240:1500:95,scale=1080:640:force_original_aspect_ratio=increase,crop=1080:640[cam];"
    "[0:v]crop=910:1080:505:0,scale=1080:1280[game];"
    "[cam][game]vstack=inputs=2[stacked];"
    f"[stacked][1:v]overlay=(W-w)/2:25[with_hdr];"
    f"[with_hdr]ass='{ass_in}'[v_out]"
)

cmd = [
    'ffmpeg', '-y',
    '-i', video_in,
    '-i', header_in,
    '-filter_complex', filter_complex,
    '-map', '[v_out]',
    '-map', '0:a?',
    '-af', 'loudnorm=I=-16:TP=-1.5:LRA=11,aresample=48000',
    '-c:v', 'libx264',
    '-preset', 'veryfast',
    '-crf', '18',
    '-pix_fmt', 'yuv420p',
    '-c:a', 'aac',
    '-ar', '48000',
    '-b:a', '192k',
    '-movflags', '+faststart',
    '-t', '15',
    video_out
]
print("Renderizando Davy HQ Split...")
res = subprocess.run(cmd, capture_output=True, text=True)
if res.returncode == 0:
    print('Sucesso Davy HQ Split!')
    cmd_f = ['ffmpeg', '-y', '-ss', '00:00:07', '-i', video_out, '-vframes', '1', '-update', '1', 'temp/frame_hq_davy.jpg']
    subprocess.run(cmd_f, capture_output=True)
    print("Frame salvo em temp/frame_hq_davy.jpg")
else:
    print("Erro:")
    print(res.stderr[-400:])
