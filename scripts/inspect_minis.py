import cv2
import numpy as np

# Vamos verificar os 10 arquivos brutos e imprimir o que há neles
for i in range(1, 11):
    corte_id = f"corte_{i:02d}"
    p = f"temp/raw_audit/{corte_id}_10s_1920x1080.jpg"
    img = cv2.imread(p)
    if img is None:
        continue
    
    # Salvar uma versao reduzida para inspecao direta
    out_p = f"temp/raw_audit/audit_mini_{corte_id}.jpg"
    cv2.imwrite(out_p, cv2.resize(img, (640, 360)))
    
    # Verificar cores dominantes e desvio padrao
    print(f"[{corte_id}] Mean RGB: {[int(x) for x in img.mean(axis=(0,1))]} | Std: {int(img.std())}")
