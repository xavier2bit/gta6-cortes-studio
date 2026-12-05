import cv2
import numpy as np

# Vamos verificar se nos 10 arquivos brutos há uma webcam visível ou se é 100% gameplay de tela cheia!
# Como testar: numa webcam sobre o jogo, se compararmos 2 frames com 5 segundos de diferença,
# a regiao da webcam é estatica na posicao (a moldura nao se move), enquanto o gameplay 3D se move!

for i in range(1, 11):
    corte_id = f"corte_{i:02d}"
    f3 = cv2.imread(f"temp/raw_audit/{corte_id}_3s_1920x1080.jpg")
    f10 = cv2.imread(f"temp/raw_audit/{corte_id}_10s_1920x1080.jpg")
    if f3 is None or f10 is None:
        continue
        
    diff = cv2.absdiff(f3, f10)
    gray_diff = cv2.cvtColor(diff, cv2.COLOR_BGR2GRAY)
    
    # Cantos
    tl_m = gray_diff[0:300, 0:400].mean()
    tr_m = gray_diff[0:300, 1520:1920].mean()
    bl_m = gray_diff[780:1080, 0:400].mean()
    br_m = gray_diff[780:1080, 1520:1920].mean()
    center_m = gray_diff[300:780, 400:1520].mean()
    
    print(f"[{corte_id}] Variacao (TL, TR, BL, BR, Center): {tl_m:.1f}, {tr_m:.1f}, {bl_m:.1f}, {br_m:.1f}, {center_m:.1f}")
