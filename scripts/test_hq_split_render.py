import subprocess
import os

video_in = os.path.abspath('temp/test_hq_paulinho.mp4')
header_in = os.path.abspath('assets/brand/processed/header_pill_clean.png')
ass_in = os.path.abspath('cortes terça dia 24/ASS_20/corte_01_paulinho_base_militar.ass').replace('\\', '/').replace(':', '\\:')
video_out = os.path.abspath('temp/test_split_hq_paulinho.mp4')

filter_complex = (
    "[0:v]crop=495:280:10:10,scale=1080:640:force_original_aspect_ratio=increase,crop=1080:640[cam];"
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

print("Executando renderização HQ Split...")
res = subprocess.run(cmd, capture_output=True, text=True)
if res.returncode == 0:
    print(f"Sucesso! Gerado em {video_out}")
    # Extrair frame para visualização
    frame_out = os.path.abspath('temp/frame_hq_split.jpg')
    cmd_f = ['ffmpeg', '-y', '-ss', '00:00:07', '-i', video_out, '-vframes', '1', '-update', '1', frame_out]
    subprocess.run(cmd_f, capture_output=True)
    print(f"Frame salvo em {frame_out}")
else:
    print("Erro no FFmpeg:")
    print(res.stderr[-500:])
