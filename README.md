# 냥이의 집 · 3D 반려묘 웹 MVP
A locally saved single-player cat companion. Three.js + Vite. No account, ad SDK, tracking, payment or AI API. Installable web app manifest; native install release is a separate milestone.
- model: "Orange Tabby" by [vinish.dev](https://vinish.dev/free-3d-models/cats), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Source GLB unmodified; runtime appearance adjustments preserve the authored rig. Authored animation clips: Idle, Walk, Trot, Run, Sit, Meow. The early eating interaction uses a small procedural head/body movement; holding is close-up sitting, not a finished hold animation.
- Local daily free snack and play limits, bond, hunger, happiness, name and diary. No monetization currently.
- `npm ci`, `npm run dev`; `npm test`; `npm run build`.
- Devices without WebGL use the same photoreal-style 2.5D room with the same pet-care state and interactions.
- GitHub Pages serves `main/docs`. Rebuild and update that directory after verified changes; retain the license files.

## Visual prototype (2027-01-01)
Default "실사풍" uses six original AI-generated photoreal kitten cutouts (standing, alternating walking frames, sitting, eating, sleeping) in a photo-style room with position/depth motion. It is a 2D/2.5D visual prototype, not a fully rigged photoreal 3D cat. Tap "3D 모드" to switch to the separate WebGL demo. The same cat-home-v1 care state is preserved on switching. The 3D model retains its original licensed GLB and authored clips; runtime geometry/material adaptations soften the face, enlarge cheeks, shorten the muzzle and use round pupils. This is not a production-quality lifelike 3D model.
