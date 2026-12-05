import cv2
import numpy as np

for i in range(1, 11):
    corte_id = f"corte_{i:02d}"
    p = f"temp/raw_audit/{corte_id}_10s_1920x1080.jpg"
    img = cv2.imread(p)
    if img is None:
        continue
    h, w = img.shape[:2]
    
    # Salvar 4 quadrantes para inspecao rapida
    tl = img[0:h//2, 0:w//2]
    tr = img[0:h//2, w//2:w]
    bl = img[h//2:h, 0:w//2]
    br = img[h//2:h, w//2:w]
    
    # Verificar onde ha bordas ou caixas retangulares (janelas de webcam)
    gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
    edges = cv2.Canny(gray, 50, 150)
    
    # Contar bordas nos 4 cantos
    q_edges = [
        edges[0:400, 0:500].sum() / 255,      # Top-Left
        edges[0:400, w-500:w].sum() / 255,    # Top-Right
        edges[h-400:h, 0:500].sum() / 255,    # Bottom-Left
        edges[h-400:h, w-500:w].sum() / 255   # Bottom-Right
    ]
    
    print(f"[{corte_id}] Edges (TL, TR, BL, BR): {[int(x) for x in q_edges]}")
