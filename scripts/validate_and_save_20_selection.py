import json

with open('scripts/blacklist_ids.json', encoding='utf-8') as f:
    blacklist = set(json.load(f))

# Lista selecionada a dedo com base nos 63 candidatos recém-encontrados
CORTES_20 = [
    # --- PAULINHO O LOKO (7 Cortes Épicos) ---
    {
        "id": "pI8A3MjNglY",
        "creator": "Paulinho o Loko",
        "start": "00:00:45",
        "dur": 42,
        "title": "PAULINHO INFILTROU A BASE MILITAR NO GTA 6!",
        "has_webcam": True,
        "label": "paulinho_base_militar"
    },
    {
        "id": "8n4AW224rgQ",
        "creator": "Paulinho o Loko",
        "start": "00:00:30",
        "dur": 40,
        "title": "QUE BIZARRICE É ESSA NO GTA 6 SEGUNDO O PAULINHO?!",
        "has_webcam": True,
        "label": "paulinho_bizarrizze_mapa"
    },
    {
        "id": "jbsNvdVIHZs",
        "creator": "Paulinho o Loko",
        "start": "00:00:35",
        "dur": 45,
        "title": "PAULINHO ACHOU UM ALIENÍGENA NO GTA 6!",
        "has_webcam": True,
        "label": "paulinho_alien_leonida"
    },
    {
        "id": "ai7GaSZ2vic",
        "creator": "Paulinho o Loko",
        "start": "00:01:10",
        "dur": 45,
        "title": "ESSE EASTER EGG DO GTA 6 ASSUSTOU O PAULINHO!",
        "has_webcam": True,
        "label": "paulinho_easter_egg"
    },
    {
        "id": "R9r-vRGxQvo",
        "creator": "Paulinho o Loko",
        "start": "00:00:50",
        "dur": 42,
        "title": "O PAULINHO FOI ATACADO POR UM JACARÉ NO GTA 6!",
        "has_webcam": True,
        "label": "paulinho_ataque_jacare"
    },
    {
        "id": "iuMVAZTw_l4",
        "creator": "Paulinho o Loko",
        "start": "00:00:40",
        "dur": 40,
        "title": "O PAULINHO FICOU CHOCADO COM ESSE DETALHE DO GTA 6!",
        "has_webcam": True,
        "label": "paulinho_chocado_detalhes"
    },
    {
        "id": "tUM404Ybt88",
        "creator": "Paulinho o Loko",
        "start": "00:01:15",
        "dur": 45,
        "title": "A REAÇÃO DO PAULINHO VENDO A INTRO DO GTA 6 PELA PRIMEIRA VEZ!",
        "has_webcam": True,
        "label": "paulinho_reacao_intro"
    },

    # --- SIDÃO GAMES (7 Cortes de Análise e Detalhes Surreais) ---
    {
        "id": "ApOhnm9myWk",
        "creator": "Sidão Games",
        "start": "00:00:25",
        "dur": 45,
        "title": "DETALHES SURREAIS QUE A ROCKSTAR COLOCOU NO GTA 6!",
        "has_webcam": True,
        "label": "sidao_detalhes_lembrados"
    },
    {
        "id": "1hbj2GSfQPo",
        "creator": "Sidão Games",
        "start": "00:00:30",
        "dur": 45,
        "title": "GTA 6 VS GTA 4: QUAL DOS DOIS TEM A FÍSICA MAIS REALISTA?!",
        "has_webcam": True,
        "label": "sidao_fisica_gta6_vs_gta4"
    },
    {
        "id": "bFVFn7k4ro0",
        "creator": "Sidão Games",
        "start": "00:00:35",
        "dur": 45,
        "title": "GTA 6 VS RED DEAD REDEMPTION 2: A BATALHA DEFINITIVA!",
        "has_webcam": True,
        "label": "sidao_gta6_vs_rdr2"
    },
    {
        "id": "UhhJCs_rUqg",
        "creator": "Sidão Games",
        "start": "00:00:40",
        "dur": 42,
        "title": "7 DETALHES INSANAMENTE REALISTAS CONFIRMADOS NO GTA 6!",
        "has_webcam": True,
        "label": "sidao_7_detalhes_insanos"
    },
    {
        "id": "nm4TsYgN8P0",
        "creator": "Sidão Games",
        "start": "00:01:00",
        "dur": 45,
        "title": "É DETALHE ATÉ DEMAIS! O MUNDO VIVO DE LEONIDA NO GTA 6!",
        "has_webcam": True,
        "label": "sidao_detalhe_demais_mundo"
    },
    {
        "id": "z9Ntek0I6XY",
        "creator": "Sidão Games",
        "start": "00:00:30",
        "dur": 40,
        "title": "SEM DISCUSSÃO: O GTA 6 JÁ É O MAIOR JOGO DA HISTÓRIA?!",
        "has_webcam": True,
        "label": "sidao_maior_jogo_historia"
    },
    {
        "id": "Q2fJ35K65pw",
        "creator": "Sidão Games",
        "start": "00:00:45",
        "dur": 45,
        "title": "ANÁLISE FRAME A FRAME DOS SEGREDOS ESCONDIDOS DO GTA 6!",
        "has_webcam": True,
        "label": "sidao_analise_frame_segredos"
    },

    # --- DAVY JONES (6 Cortes Cômicos e de Análise Crítica) ---
    {
        "id": "-zS7PW3XDSg",
        "creator": "Davy Jones",
        "start": "00:00:15",
        "dur": 45,
        "title": "O DAVY JONES PAROU A GAMEPLAY PRA MANDAR A REAL SOBRE O GTA 6!",
        "has_webcam": True,
        "label": "davy_mandou_a_real"
    },
    {
        "id": "N0XY-Azj0r4",
        "creator": "Davy Jones",
        "start": "00:00:30",
        "dur": 45,
        "title": "O EMBARGO CAIU E O DAVY JONES VIU TUDO DO GTA 6!",
        "has_webcam": True,
        "label": "davy_embargo_caiu"
    },
    {
        "id": "Qf-BTZG0ATM",
        "creator": "Davy Jones",
        "start": "00:00:35",
        "dur": 45,
        "title": "NUNCA VÁ NESSE HOTEL À NOITE NO GTA 6!",
        "has_webcam": True,
        "label": "davy_hotel_assombrado"
    },
    {
        "id": "E393mvOUYA0",
        "creator": "Davy Jones",
        "start": "00:00:25",
        "dur": 40,
        "title": "OS MELHORES MOMENTOS DO DAVY JONES NO GTA 6!",
        "has_webcam": True,
        "label": "davy_melhores_momentos_01"
    },
    {
        "id": "aqVFXHDqa1o",
        "creator": "Davy Jones",
        "start": "00:01:10",
        "dur": 45,
        "title": "A PRIMEIRA GAMEPLAY DO DAVY JONES NO GTA 6 FOI PURA RESENHA!",
        "has_webcam": True,
        "label": "davy_primeira_gameplay"
    },
    {
        "id": "0yhO15vKSRs",
        "creator": "Davy Jones",
        "start": "00:00:40",
        "dur": 45,
        "title": "ASSISTA ISSO ANTES DE COMPRAR O GTA 6 SEGUNDO O DAVY JONES!",
        "has_webcam": True,
        "label": "davy_antes_de_comprar"
    }
]

# Verificação de segurança: NENHUM ID pode estar na Blacklist
conflicts = []
for c in CORTES_20:
    if c["id"] in blacklist:
        conflicts.append(c["id"])

print(f"Total de Cortes Selecionados: {len(CORTES_20)}")
print(f"Conflitos com Blacklist: {len(conflicts)}")
if conflicts:
    print(f"ATENÇÃO - IDs em conflito: {conflicts}")
else:
    print("STATUS: 100% LIMPO! Zero repetições com materiais anteriores!")

with open('scripts/selecao_20_cortes.json', 'w', encoding='utf-8') as out:
    json.dump(CORTES_20, out, indent=2, ensure_ascii=False)
print("Salvo em scripts/selecao_20_cortes.json")
