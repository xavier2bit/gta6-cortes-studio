"""
GTA VI VIRAL RESEARCH LAB — Script de Auditoria das 3 Referências de Alto Desempenho
Localização: scripts/audit_target_references.py
Alvos: 8-DRGbQ1IXc, IRRkHoSqtr4, 7AuuyNkhVSo
"""

import sys
import json
from pathlib import Path
from datetime import datetime, timezone

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))

from engine.metadata_engine import MetadataEngine
from engine.reference_database import ReferenceDatabase

TARGET_IDS = ['8-DRGbQ1IXc', 'IRRkHoSqtr4', '7AuuyNkhVSo']

def audit_targets():
    engine = MetadataEngine()
    db = ReferenceDatabase()
    
    print("=" * 80)
    print("AUDITORIA AO VIVO DAS 3 REFERÊNCIAS DE ALTO DESEMPENHO NO YOUTUBE")
    print("=" * 80)
    
    now_utc = datetime.now(timezone.utc)
    now_ts = int(now_utc.timestamp())
    
    results = {}
    for vid in TARGET_IDS:
        print(f"\n[AUDITANDO] ID: {vid} ...")
        # 1. Dados no banco SQLite
        db_ref = db.get_reference(vid)
        
        # 2. Dados diretos da fonte via yt-dlp
        try:
            live_meta = engine.extract_metadata(vid)
            reais = live_meta.get("metricas_reais", {})
            upload_date = reais.get("upload_date")
            ts_utc = reais.get("timestamp_utc")
            
            age_days = None
            in_30d = None
            if ts_utc:
                age_days = round((now_ts - ts_utc) / 86400.0, 1)
                in_30d = age_days <= 30.0
            
            # Formato e dimensões brutas
            raw_json = live_meta.get("raw_json")
            
            data = {
                "video_id": vid,
                "url": live_meta.get("url"),
                "title": live_meta.get("title"),
                "channel": live_meta.get("uploader"),
                "channel_subs": live_meta.get("channel_follower_count"),
                "duration_seconds": reais.get("duration_seconds"),
                "upload_date": upload_date,
                "timestamp_utc": ts_utc,
                "age_days": age_days,
                "is_within_30_days": in_30d,
                "live_views": reais.get("view_count"),
                "live_likes": reais.get("like_count"),
                "live_comments": reais.get("comment_count"),
                "category": live_meta.get("category"),
                "content_type": live_meta.get("content_type"),
                "is_gta6_relevant": live_meta.get("is_gta6_relevant"),
                "captions_available": live_meta.get("captions_available"),
                "db_record_exists": db_ref is not None
            }
            
            if db_ref:
                data["db_views"] = db_ref.get("latest_views")
                data["db_likes"] = db_ref.get("latest_likes")
                data["db_comments"] = db_ref.get("latest_comments")
                data["db_first_discovered"] = db_ref.get("first_discovered_at")
                data["db_last_updated"] = db_ref.get("last_updated_at")
                data["views_delta_from_db"] = (reais.get("view_count") or 0) - (db_ref.get("latest_views") or 0)
            
            results[vid] = data
            
            print(f"  Título: {data['title']}")
            print(f"  Canal: {data['channel']} (Inscritos: {data['channel_subs']})")
            print(f"  Duração: {data['duration_seconds']}s")
            print(f"  Data Publicação: {upload_date} | Timestamp: {ts_utc}")
            print(f"  Idade do Vídeo: {age_days} dias | Dentro de 30 dias? {in_30d}")
            print(f"  Views Live: {data['live_views']:,} | Likes: {data['live_likes']} | Comentários: {data['live_comments']}")
            print(f"  Categoria: {data['category']} | Tipo: {data['content_type']}")
            if db_ref:
                print(f"  [BANCO SQLITE] Views no Banco: {data['db_views']:,} | Delta: +{data['views_delta_from_db']} views")
            else:
                print(f"  [BANCO SQLITE] Vídeo ainda não persistido no SQLite.")
                
        except Exception as e:
            print(f"  [ERRO AO EXTRAIR {vid}]: {e}")
            results[vid] = {"error": str(e)}

    # Salva relatório JSON
    out_file = ROOT / "data" / "research_lab" / "audit_3_targets.json"
    out_file.write_text(json.dumps(results, ensure_ascii=False, indent=2), encoding="utf-8")
    print("\n" + "=" * 80)
    print(f"Auditoria salva com sucesso em: {out_file}")
    print("=" * 80)
    return results

if __name__ == "__main__":
    audit_targets()
