import os
import json

with open('scripts/selecao_20_hq_split.json', 'r', encoding='utf-8') as f:
    CORTES = json.load(f)

SCHEDULE_SLOTS = [
    # Hoje (24/11) - Prime Time Noite
    ("2026-11-24 16:00", "2026-11-24T19:00:00.000Z"),
    ("2026-11-24 16:45", "2026-11-24T19:45:00.000Z"),
    ("2026-11-24 17:30", "2026-11-24T20:30:00.000Z"),
    ("2026-11-24 18:15", "2026-11-24T21:15:00.000Z"),
    ("2026-11-24 19:00", "2026-11-24T22:00:00.000Z"),
    ("2026-11-24 19:45", "2026-11-24T22:45:00.000Z"),
    ("2026-11-24 20:30", "2026-11-24T23:30:00.000Z"),
    ("2026-11-24 21:15", "2026-11-25T00:15:00.000Z"),
    ("2026-11-24 22:00", "2026-11-25T01:00:00.000Z"),
    ("2026-11-24 22:45", "2026-11-25T01:45:00.000Z"),
    # Amanhã (25/11) - Grade Diurna
    ("2026-11-25 09:00", "2026-11-25T12:00:00.000Z"),
    ("2026-11-25 09:45", "2026-11-25T12:45:00.000Z"),
    ("2026-11-25 10:30", "2026-11-25T13:30:00.000Z"),
    ("2026-11-25 11:15", "2026-11-25T14:15:00.000Z"),
    ("2026-11-25 12:00", "2026-11-25T15:00:00.000Z"),
    ("2026-11-25 12:45", "2026-11-25T15:45:00.000Z"),
    ("2026-11-25 13:30", "2026-11-25T16:30:00.000Z"),
    ("2026-11-25 14:15", "2026-11-25T17:15:00.000Z"),
    ("2026-11-25 15:00", "2026-11-25T18:00:00.000Z"),
    ("2026-11-25 15:45", "2026-11-25T18:45:00.000Z"),
]

grade = []
for i, item in enumerate(CORTES):
    corte_id = f"corte_{i+1:02d}"
    video_file = f"cortes terça dia 24/VIDEOS/{corte_id}.mp4"
    brt, utc = SCHEDULE_SLOTS[i]
    creator = item["creator"]
    title = item["title"]
    
    caption = f"{title}\n\nGameplay épica e os melhores momentos de GTA 6 com {creator} no canal GG NO CHAT! 🔥🎮\n\n👇 O que você achou dessa cena em Leonida? Comenta aí!\n\nSegue o @ggnochat para conteúdos diários de GTA 6! 🚀\n\n#gta6 #gtavi #gameplay #shorts #reels #tiktok #jogos #{creator.lower().replace(' ', '')}"
    
    grade.append({
        "corte_id": corte_id,
        "video_file": video_file,
        "scheduled_time_brt": brt,
        "scheduled_at_utc": utc,
        "streamer": creator,
        "title": title,
        "caption": caption
    })

out_json = "cortes terça dia 24/grade_agendamento_postforme_20.json"
with open(out_json, "w", encoding="utf-8") as f:
    json.dump(grade, f, indent=2, ensure_ascii=False)

print(f"[OK] Grade gerada com {len(grade)} cortes em: {out_json}")
