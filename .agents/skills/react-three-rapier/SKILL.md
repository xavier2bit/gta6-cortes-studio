---
name: react-three-rapier
description: Real-time 3D physics integration for React Three Fiber (R3F) powered by Rapier physics engine.
---

# react-three-rapier Skill

## Visão Geral
O `@react-three/rapier` traz simulação de física rígida (rigid body physics) de alta performance para cenas Three.js / React Three Fiber no navegador e em pipelines de renderização headless:
- Colisores automáticos (cubos, esferas, cápsulas, trimesh, convex hull)
- Dinâmica de corpos rígidos (gravidade, fricção, restituição/quique, impulsos)
- Articulações e restrições (joints, springs, hinges)
- Sensores de área e triggers

## Localização no Projeto
- Caminho: `lab/r3f-rapier`
- Demo interativa: `lab/r3f-rapier/demo`
- Dependências: `@react-three/rapier`, `@react-three/fiber`, `three`

## Comandos Principais
```powershell
# Executar demo local de física 3D
cd "lab/r3f-rapier/demo"
npm install
npm run dev
```

## Uso no Pipeline GTA VI Cortes
1. Renderização de bumpers 3D animados com física (moedas caindo, logo GG NO CHAT com impacto real).
2. Pode ser renderizado off-screen via Headless Chrome / Puppeteer / Hyperframes para gerar sequências de vídeo com canal alfa (WebM transparente ou ProRes 4444) para sobreposição em cortes verticais.
