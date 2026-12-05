import os
import json

with open("data/research_lab/candidatos_descobertas_recents.json", "r", encoding="utf-8") as f:
    data = json.load(f)

# Filtrar por datas recentes (20261124, 20261125, 20261126)
recent = [x for x in data if x.get("upload_date") in ["20261124", "20261125", "20261126"]]

print(f"Total recente (ultimos 2 dias): {len(recent)}")
print("=" * 80)
for idx, x in enumerate(recent):
    print(f"[{idx+1:02d}] ID: {x['id']} | Date: {x['upload_date']} | Views: {x['views']:,} | Channel: {x['channel']}")
    print(f"     Title: {x['title']}")
    print(f"     URL: {x['url']}")
    print("-" * 80)

out_file = "data/research_lab/selecao_recentes_descobertas.json"
with open(out_file, "w", encoding="utf-8") as f:
    json.dump(recent, f, indent=2, ensure_ascii=False)
