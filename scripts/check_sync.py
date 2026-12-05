import whisper

model = whisper.load_model('tiny')
res = model.transcribe('lives/kVy8zSfuRc0/trechos/alanzoka_corte_01.webm')
print("--- Alanzoka Slice Audio Timing ---")
for seg in res['segments'][:6]:
    print(f"{seg['start']:.2f}s - {seg['end']:.2f}s: {seg['text']}")
