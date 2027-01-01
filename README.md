# 냥이의 집 · 3D 반려묘 웹 MVP
A locally saved single-player cat companion. Three.js + Vite. No account, ad SDK, tracking, payment or AI API. Installable web app manifest; native install release is a separate milestone.
- model: "Orange Tabby" by [vinish.dev](https://vinish.dev/free-3d-models/cats), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Source GLB unmodified; runtime appearance adjustments preserve the authored rig. Authored animation clips: Idle, Walk, Trot, Run, Sit, Meow. Eating bends the original rigged neck, head and jaw, with individual visible treats disappearing; holding is still close-up sitting, not a finished hold animation.
- Local daily free snack and play limits, bond, hunger, happiness, name and diary. No monetization currently.
- `npm ci`, `npm run dev`; `npm test`; `npm run build`.
- The app requires WebGL 2. Unsupported browsers see a retry/compatible-browser message; there is no photo or sprite fallback.
- GitHub Pages serves `main/docs`. Rebuild and update that directory after verified changes; retain the license files.

## True 3D-only revision (2027-01-01)
The previous image-based graphics mode has been retired following user feedback. The original skinned GLB and all six authored clips stay in use. Bind-pose geometry and material adjustments produce a rounder face, shorter muzzle, softer orange and cream markings, rounded pupils, and real 3D mesh fur fibers bound to the same skeleton. The close camera follows the cat without flattening its shape; the player can still orbit the rendered room. This is a genuine rigged 3D prototype, not photographic realism or finished production-quality animation. The model credit and original source GLB are preserved.

Optional real-browser regression: run `npm run build`, install Python Playwright and Chromium, then `python tests/smoke_3d.py`. Set CHROMIUM_EXECUTABLE and CHROMIUM_LIB_DIR only when using a custom Chromium binary. The script tests 320/390/430px views, actual WebGL skin and clip evidence, legacy photo preference migration, feeding/persistence, cuddle and context-disabled notice.

## Natural movement and behavior
Floor navigation plans collision-free routes around the expanded sofa, tower, bed, table and bowls and eases turns and speed. A real 3D ball rolls ahead of the kitten, and eating uses neck/head/jaw additive motion. Idle activity alternates roaming, seated grooming and dozing. These procedurally layered actions are early interactive approximations on the existing rig, not authored full-body groom/sleep clips. Navigation tests cover every pair of reachable destinations, real obstacle detours and valid floor bounds.
