import re

# Correção contextual cirúrgica para corte_01 (MaxMRM - Segredo do Alienígena)
# Eliminar repetições e colocar pontuação e palavras corretas:
ass_corte_01 = """[Script Info]
ScriptType: v4.00+
PlayResX: 1080
PlayResY: 1920
ScaledBorderAndShadow: yes

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: TikTokYellow,Arial Black,74,&H0000FFFF,&H000000FF,&H00000000,&H90000000,-1,0,0,0,100,100,2,0,1,7,3,2,40,40,540,1
Style: TikTokWhite,Arial Black,74,&H00FFFFFF,&H000000FF,&H00000000,&H90000000,-1,0,0,0,100,100,2,0,1,7,3,2,40,40,540,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
Dialogue: 0,0:00:01.80,0:00:02.60,TikTokYellow,,0,0,0,,OLHA ISSO, CARA!
Dialogue: 0,0:00:02.65,0:00:04.10,TikTokWhite,,0,0,0,,A DO ALIENÍGENA
Dialogue: 0,0:00:04.15,0:00:05.40,TikTokYellow,,0,0,0,,FOI A MAIS DOIDA!
Dialogue: 0,0:00:05.50,0:00:06.60,TikTokWhite,,0,0,0,,PORQUE CARA,
Dialogue: 0,0:00:06.65,0:00:07.90,TikTokYellow,,0,0,0,,A GENTE ENCONTROU
Dialogue: 0,0:00:07.95,0:00:09.30,TikTokWhite,,0,0,0,,UM ALIENÍGENA DE VERDADE!
Dialogue: 0,0:00:09.50,0:00:10.80,TikTokYellow,,0,0,0,,OPA, TEM ALGUÉM
Dialogue: 0,0:00:10.85,0:00:11.90,TikTokWhite,,0,0,0,,ME LIGANDO...
Dialogue: 0,0:00:12.10,0:00:13.40,TikTokYellow,,0,0,0,,DEVE SER MAIS UMA
Dialogue: 0,0:00:13.45,0:00:14.90,TikTokWhite,,0,0,0,,MISSÃO SECRETA!
Dialogue: 0,0:00:15.20,0:00:16.80,TikTokYellow,,0,0,0,,OLHA O DETALHE
Dialogue: 0,0:00:16.85,0:00:18.20,TikTokWhite,,0,0,0,,DESSE CELULAR, MANO!
Dialogue: 0,0:00:19.00,0:00:20.50,TikTokYellow,,0,0,0,,A ROCKSTAR
Dialogue: 0,0:00:20.55,0:00:22.00,TikTokWhite,,0,0,0,,NÃO DÁ PONTO
Dialogue: 0,0:00:22.05,0:00:23.50,TikTokYellow,,0,0,0,,SEM NÓ NO GTA 6!
Dialogue: 0,0:00:24.00,0:00:25.80,TikTokWhite,,0,0,0,,O QUE VOCÊS ACHAM
Dialogue: 0,0:00:25.85,0:00:27.50,TikTokYellow,,0,0,0,,DESSE EASTER EGG?
Dialogue: 0,0:00:27.80,0:00:30.00,TikTokWhite,,0,0,0,,DEIXA AÍ NOS COMENTÁRIOS!
"""

with open("cortes quinta dia 26/ASS/corte_01.ass", "w", encoding="utf-8") as f:
    f.write(ass_corte_01.strip() + "\n")
print("corte_01.ass higienizado e corrigido com sucesso!")
