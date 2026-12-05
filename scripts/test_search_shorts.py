import yt_dlp
import json

queries = [
    "gta 6 shorts brasil",
    "paulinho o loko gta 6 shorts",
    "loud coringa gta 6 shorts",
    "alanzoka gta 6 shorts",
    "ishowspeed gta 6 shorts"
]

ydl_opts = {
    'quiet': True,
    'extract_flat': 'in_playlist',
}

with yt_dlp.YoutubeDL(ydl_opts) as ydl:
    for q in queries:
        print(f"\n=== BUSCANDO: {q} ===")
        res = ydl.extract_info(f"ytsearch8:{q}", download=False)
        entries = res.get('entries', [])
        for e in entries:
            dur = e.get('duration')
            # Shorts have duration usually between 10s and 60s
            title = e.get('title')
            vid = e.get('id')
            url = f"https://www.youtube.com/shorts/{vid}"
            print(f"• [{vid}] ({dur}s): {title}")
