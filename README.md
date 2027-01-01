# 냥이의 집 · 3D 반려묘 웹 MVP
A locally saved single-player cat companion. Three.js + Vite. No account, ad SDK, tracking, payment or AI API. Installable web app manifest; native install release is a separate milestone.
- model: "Orange Tabby" by [vinish.dev](https://vinish.dev/free-3d-models/cats), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Source GLB unmodified, uniformly scaled at runtime. Authored animation clips: Idle, Walk, Trot, Run, Sit, Meow. The early eating interaction uses a small procedural head/body movement; holding is close-up sitting, not a finished hold animation.
- Local daily free snack and play limits, bond, hunger, happiness, name and diary. No monetization currently.
- `npm ci`, `npm run dev`; `npm test`; `npm run build`.
- Devices without WebGL use a reduced 2D room with a sprite rendered from Orange Tabby, with the same pet-care state and interactions. The sprite is a rendered, cropped adaptation of the credited CC BY 4.0 model.
- GitHub Pages serves `main/docs`. Rebuild and update that directory after verified changes; retain the license files.
