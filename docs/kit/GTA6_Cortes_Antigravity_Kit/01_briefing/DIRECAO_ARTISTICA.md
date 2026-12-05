# Direção artística e retenção: GTA VI curto vertical

## Objetivo criativo
A edição deve parecer uma pessoa experiente encontrando uma história dentro da live, não uma IA preenchendo um template. O objetivo do gancho é provocar continuidade, não clickbait sem payoff. O melhor conteúdo combina SEMELHANÇA CULTURAL BRASILEIRA + ACONTECIMENTO EXCEPCIONAL + COMPREENSAO IMEDIATA.

## Linguagem e identidade
- Padrão: rápido mas inteligível; tom BR espontâneo; identidade GTA discreta.
- Hierarquia: ação > fala/reação > legenda > marca > efeitos.
- Máximo de dois focos dominantes simultâneos. Uma facecam gigante disputando com gameplay é um erro quando a ação importa mais.
- Padrão de títulos/hook: 4–8 palavras, evitar frases genéricas como “VOCÊ NÃO VAI ACREDITAR”, exceto se a cena justificar.
- PT-BR coloquial, mas sem forçar gírias em voz de quem não as usou. Diferenciar meme do narrador original de legenda editorial.
- Prefira cortes secos, punch-in e highlights transitórios à transição chamativa repetitiva.
- SFX devem reforçar o evento, não encobrir a voz; silêncio pode ser recurso expressivo.

## 7 formatos de conteúdo
| Formato | 1º quadro/gancho | Desenvolvimento | Payoff | Layout | Alvo de duração a testar |
|---|---|---|---|---|---|
| Reação + caos | rosto tenso + perigo iminente | 1 ação clara | susto/erro/riso | A Reaction stack | 15–28 s |
| Desastre anunciado | situação que vai dar ruim | decisão/questionamento | impacto real | C Replay ou B | 18–35 s |
| NPC absurdo | NPC com comportamento estranho | contexto de 1 frase | gesto que confirma | B Gameplay full | 20–40 s |
| GTA V vs GTA VI | dois trechos equivalentes rotulados | mesma ação lado a lado | diferença observável | comparação | 20–45 s |
| Humor BR | gesto ou situação reconhecível | legenda de interpretação | situação se completa | B ou A | 12–25 s |
| Desafio impossível | objetivo + perigo visível | tentativa | sucesso/falha | B | 25–45 s |
| Descoberta/segredo | pergunta concreta e imagem | teste/ação | resposta verificável | B ou C | 25–50 s |

Faixas acima são HIPÓTESES de teste, não receitas garantidas do algoritmo.

## 3 layouts prioritários (medidas de saída 1080x1920)
### A. Reaction stack
- Situação: **o rosto/reação É o acontecimento**; não usar se atrapalhar a gameplay.
- Facecam 0–690px (36%) com enquadramento do rosto, gameplay 690–1920px (64%). Recomposição opcional conforme conteúdo.
- Área de gancho conservadora y=265–420; dentro do painel, sem cobrir olhos. Em ação acelerada, facecam pode virar picture-in-picture.
- Borda/divisor entre áreas até 6 px, não mais; sem moldura volumosa.
- Legenda central na parte principal preferencialmente y≈1030–1190; se interferir na ação, recolocar usando rastreio.

### B. Gameplay full + facecam minimizada
- Situação: NPC, perseguição, física ou descoberta exigem **máximo campo de visão**.
- Fundo gameplay cover 1080x1920; usar crop inteligente sujeito ao centro de ação; se o original 16:9 não encaixa, integrar letterbox desfocado ou composição sem falsa ampliação.
- Facecam circular/rounded pequena, opcional, entre x≈75–300, y≈500–730, ou remover quando inexistente.
- Gancho alto e legível, sem ocultar bússola, pista ou personagem.
- Captação do evento: manter carro, colisão, perseguidor e espaço de fuga legíveis.

### C. Replay zoom editorial
- Situação: evento rápido, detalhe perdido ou bug compreendido só na revisão.
- Mostrar a ação original antes do replay; inserir aviso visual 'OLHA DE NOVO' apenas quando o replay ilumina algo.
- Reprise dura 0.6–2.0s conforme evento, repetição no máximo uma vez por corte curto salvo exceção motivada.
- Zoom em alvo concreto e interpolação sem tremor; usar marcador discreto/círculo/seta por < 1s.
- Não utilizar fake replay de outro frame ou rotular slow motion inventado.

## Conceitos secundários
- D. Split 50/50: streamer 50% e jogo 50% quando ambos têm importância igual. Cuidado com gameplay comprimida.
- E. Comparação GTA V–VI: split lado a lado em cenas equivalentes, rótulos claros 'GTA V' e 'GTA VI'; jamais sugerir que são o mesmo evento sem ser.
- F. Legendas orientadas à fala: word-highlight com 1 cor de ênfase; no máximo 2 linhas.
- G. Humor contextual: copy de meme que interpreta algo REAL que ocorreu na cena; sem fabricar diálogos.

## Sistema de texto
- Fonte: usar fontes locais verificadas do projeto; preferir Bebas Neue ou equivalente condensada para título; para legendas, sans bold de boa leitura.
- Título 78–104px em 1080px, dois blocos curtos no máximo. Legendas 58–80px; contorno escuro 5–8px, sombra sutil, não sempre caixa colorida.
- Cor: texto branco #FFFFFF; destaque amarelo #F6D33E ou cor de acento já existente no brand.json. Evitar mais de duas cores de ênfase por frase.
- Segmentar por unidade semântica; uma ou duas linhas no máximo. Não mais de ~5 palavras simultâneas em trecho rápido, mas preferir compreensão à regra fixa.
- Sincronizar termos destacados ao áudio; não aumentar cada palavra com 'pop' para não parecer template automático.

## Motion e pacing — heurísticas iniciais
- 0–1.5s: evidência do conflito/reação + linha curta. Não começar com 3s de tela preta, logo ou introdução.
- Cortar quando há mudança de ideia, ritmo ou espaço; não impor troca a cada 2s por padrão.
- Em momentos de pico: zoom editorial suave 1.05–1.12, máximo 1.25 em destaque pontual; 120–240ms ease-out para punch; retornar em 180–300ms. Ajustar após assistir.
- Replay: variação de velocidade só quando não falsifica a compreensão; sinalizar se necessário.
- SFX: pop/click/impacto opcional; evitar meme sound em toda edição.
- Mostrar consequência do evento. Um corte que termina antes da reação frustra o espectador.
- Não transformar um momento sem graça em 'viral' por efeito; rejeitar candidatos fracos.

## Exemplos de hooks condicionais (NÃO atribuir a clipes não vistos)
- Perseguição: 'ELE OLHOU PRA TRÁS NA HORA ERRADA'
- NPC: 'ESSE NPC ACABOU COM A MISSÃO'
- Física: 'O CARRO NÃO ERA PRA FAZER ISSO'
- Erro: 'ELE APERTOU O BOTÃO ERRADO'
- Humor BR: 'QUANDO A CORRIDA DO UBER DÁ ERRADO'
- Descoberta: 'EU TESTEI SE ISSO FUNCIONA MESMO'
- Reação: 'O GRITO VEIO ANTES DA BATIDA'
A copy só deve ser aplicada quando o conteúdo literal comprova o gancho. Evitar revelar spoiler da história sem avisar.

## Adaptação por rede (hipóteses editoriais)
- Facebook Reels: testes com humor contextual fácil de compartilhar, reação + desfecho; validar distribuição e originalidade.
- Instagram Reels: composição limpa e legenda que não briga com UI; testar humor identificável e descobertas.
- TikTok: começo no meio da ação, edição espontânea sem excesso de branding; testar memes e comentário.
- YouTube Shorts: conflito e payoff claro, título pesquisável, avaliar métricas 'viewed vs swiped' e retenção.
Não afirmar regras fixas para algoritmos; comparar dados de cada plataforma.
