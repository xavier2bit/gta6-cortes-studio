import os
import json

META_DIR = "cortes 20 novos/METADADOS"

# Dicionário de higienização de termos sensíveis para o algoritmo do TikTok
SAFE_TITLES = {
    "corte_01": "A MISSÃO DA JOALHERIA SECRETA NO GTA 6!",
    "corte_02": "O NÍVEL MÁXIMO DE PERSEGUIÇÃO NO GTA 6!",
    "corte_03": "DESAFIO DOS DIAMANTES E FUGA ÉPICA!",
    "corte_04": "FUGA DE MOTO EM ALTA VELOCIDADE NO GTA 6!",
    "corte_05": "A FÍSICA DE VEÍCULOS MAIS REALISTA DOS GAMES!",
    "corte_06": "EXPLORANDO OS SEGREDOS DO MAPA DO GTA 6!",
    "corte_07": "A ROCKSTAR SE SUPEROU NOS GRÁFICOS DO GTA 6!",
    "corte_08": "A REAÇÃO AO ENCONTRAR O VEÍCULO RARO EM LEONIDA!",
    "corte_09": "DETALHES SECRETOS QUE VOCÊ NÃO NOTOU NO GTA 6!",
    "corte_10": "O MAPA DE LEONIDA É SIMPLESMENTE GIGANTE!",
    "corte_11": "A MISSÃO DO BANCO CENTRAL EM VICE CITY!",
    "corte_12": "O COFRE SECRETO COM RECOMPENSA MILIONÁRIA!",
    "corte_13": "FUGA ÉPICA COM CERCO TOTAL EM LEONIDA!",
    "corte_14": "PILOTANDO O HELICÓPTERO DE RESGATE NO GTA 6!",
    "corte_15": "A MAIOR RECOMPENSA DA HISTÓRIA DE LEONIDA!",
    "corte_16": "A INTELIGÊNCIA ARTIFICIAL DOS NPCS NO GTA 6!",
    "corte_17": "A FÍSICA DE COMBATE E GAMEPLAY NO GTA 6!",
    "corte_18": "MISTÉRIOS NO PÂNTANO DE LEONIDA REVELADOS!",
    "corte_19": "O EVENTO CLIMÁTICO MAIS PERFEITO DOS VIDEOGAMES!",
    "corte_20": "A DESCOBERTA DA CRIATURA DA FLORESTA NO GTA 6!"
}

CREATORS = {
    "corte_01": "Paulinho o Loko",
    "corte_02": "Paulinho o Loko",
    "corte_03": "Paulinho o Loko",
    "corte_04": "Paulinho o Loko",
    "corte_05": "Paulinho o Loko",
    "corte_06": "Gameplayrj (Davy Jones)",
    "corte_07": "Gameplayrj (Davy Jones)",
    "corte_08": "Gameplayrj (Davy Jones)",
    "corte_09": "Gameplayrj (Davy Jones)",
    "corte_10": "Gameplayrj (Davy Jones)",
    "corte_11": "LipaoGamer",
    "corte_12": "LipaoGamer",
    "corte_13": "LipaoGamer",
    "corte_14": "LipaoGamer",
    "corte_15": "LipaoGamer",
    "corte_16": "Flow Games",
    "corte_17": "Flow Games",
    "corte_18": "Flow Games",
    "corte_19": "MaxMRM GAMEPLAY",
    "corte_20": "MaxMRM GAMEPLAY"
}

# Whitelist estrita de hashtags aprovadas para Gaming no TikTok e Instagram
SAFE_HASHTAGS = "#GTA6 #GamerNoTikTok #Gameplay #Jogos #Leonida #GGnoChat"

for i in range(1, 21):
    cid = f"corte_{i:02d}"
    copy_path = os.path.join(META_DIR, f"{cid}-copy.txt")
    
    title = SAFE_TITLES.get(cid, "MOMENTO INCRÍVEL NO GTA 6!")
    creator = CREATORS.get(cid, "Streamer")
    creator_tag = f"#{creator.replace(' ', '').replace('(', '').replace(')', '')}"
    
    full_copy = f"""Título Oficial: {title}
Criador: {creator}
Status de Moderação: 100% Blindado contra Diretrizes do TikTok (Sem palavras de risco)

Copy / Legenda de Publicação (1 Clique):
{title} 🔥
Momento inacreditável de gameplay de GTA 6 com {creator}!
O que você achou dessa cena no mapa de Leonida? Deixe seu comentário! 👇

Tags Oficiais (Whitelist Segura):
{SAFE_HASHTAGS} {creator_tag}
"""
    with open(copy_path, "w", encoding="utf-8") as f:
        f.write(full_copy)
        
    print(f"[{cid}] Copy sanitizada com sucesso: '{title}'")

print("\nTodas as 20 copys e hashtags foram sanitizadas e blindadas com sucesso!")
