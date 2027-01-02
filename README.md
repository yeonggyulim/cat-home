# 냥이의 집 · 3D 반려묘 웹 MVP
A locally saved single-player cat companion. Three.js + Vite. No account, ad SDK, tracking, payment or AI API. Installable web app manifest; native install release is a separate milestone.
- model: "Kitten" by [FainoDS](https://sketchfab.com/3d-models/4ae3704cd65b423ab994545988d4db1a), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), web optimization by paprika3D. Full-body original sculpt and texture with new skeleton, skin weights, eye material and 10 animated clips. No grafted head or sprite. See source-assets/CREDITS.md. Holding is still close-up seated interaction, not a finished hold animation.
- Local daily free snack and play limits, bond, hunger, happiness, name and diary. No monetization currently.
- `npm ci`, `npm run dev`; `npm test`; `npm run build`.
- The app requires WebGL 2. Unsupported browsers see a retry/compatible-browser message; there is no photo or sprite fallback.
- GitHub Pages serves `main/docs`. Rebuild and update that directory after verified changes; retain the license files.

## Historical 3D-only revision (2027-01-01)
The previous image-based graphics mode has been retired following user feedback. The original skinned GLB and all six authored clips stay in use. Bind-pose geometry and material adjustments produce a rounder face, shorter muzzle, softer orange and cream markings, rounded pupils, and real 3D mesh fur fibers bound to the same skeleton. The close camera follows the cat without flattening its shape; the player can still orbit the rendered room. This is a genuine rigged 3D prototype, not photographic realism or finished production-quality animation. The model credit and original source GLB are preserved.

Optional real-browser regression: run `npm run build`, install Python Playwright and Chromium, then `python tests/smoke_3d.py`. Set CHROMIUM_EXECUTABLE and CHROMIUM_LIB_DIR only when using a custom Chromium binary. The script tests 320/390/430px views, actual WebGL skin and clip evidence, legacy photo preference migration, feeding/persistence, cuddle and context-disabled notice.

## Natural movement and behavior
Floor navigation plans collision-free routes around the expanded sofa, tower, bed, table and bowls and eases turns and speed. A real 3D ball rolls ahead of the kitten, and eating uses neck/head/jaw additive motion. Idle activity alternates roaming, seated grooming and dozing. These procedurally layered actions are early interactive approximations on the existing rig, not authored full-body groom/sleep clips. Navigation tests cover every pair of reachable destinations, real obstacle detours and valid floor bounds.

## Historical sculpted kitten face (2027-01-01)
The old adult-cat eye, nose and whisker meshes are hidden. The face and ears are a new **actual 3D sculpt**, extracted from [Kitten by Grab3D](https://grab3d.com/models/animals/kitten/) ([CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/)), not a billboard. Original downloaded light model: https://grab3d.com/dl/kitten/kitten-light.glb. The head was isolated, decimated to ~15,121 triangles, repositioned and attached to the existing animated Head bone; coat colors and body proportions were matched as an intermediate prototype. The new sculpt is currently rigid at the head joint: walking, turning, sitting and head movements work, but realistic muzzle/jaw deformation, blinking and full-body matching fur are not finished. The original CC BY 4.0 rig/GLB, source credit and all behavior logic remain. 

## Continuous whole-body kitten — 2027-01-02

The prior grafted head and adult tabby body are no longer used. The replacement is **Kitten** by [FainoDS](https://sketchfab.com/3d-models/4ae3704cd65b423ab994545988d4db1a), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), optimized for web by paprika3D. The source artist's coherent kitten anatomy and textured coat are preserved; new 26-joint skeleton, controlled normalized vertex weights, curved-eye iris material, and ten clips made for the app. A procedural two-link leg solver drives the exported animation poses. See source-assets/CREDITS.md; actual source GLB preserved. At this initial stage, seated/groom/rest clips were early approximations; the next revision adds actual blink morphs and a lowered resting pose.

Rebuild the model with Node, npm ci, Pillow, Blender 4.3+:
```
node scripts/decode-kitten-meshopt.mjs source-assets/fainods-kitten-meshopt.glb /tmp/kitten-decoded.glb
python scripts/convert-kitten-textures.py /tmp/kitten-decoded.glb /tmp/kitten-plain.glb
blender -b -P scripts/rig-full-kitten.py -- /tmp/kitten-plain.glb public/assets/kitten-full.glb
```

## Expressive kitten and softer room — 2027-01-02

The same coherent FainoDS whole-body sculpt is retained. The new exported GLB has 28 joints (including two ear joints), the continuous coat and curved eyes share two actual 3D eyelid/iris morph targets named `Blink`, and fine tapered 3D whisker strands are attached to the head skeleton. Random short blinks, slower affectionate blinks during petting and sustained closed eyes while resting use those morph targets after skeletal animation. The rest clip lowers the chest and haunches, bends all four legs and lowers the segmented tail; it is a better crouched resting approximation, not a fully curled sleep motion. Grooming includes a lateral turn of the neck. The room now has subtle procedural wood and textile materials, rounded cushions, day/night light and a floor-contact shadow plus height-aware feet placement, including on the rug. No image-based cat or flat sprite is used.

Regression checks inspect normalized skin weights, ear animation and eyelid/iris deltas, verify a live blink closes and reopens and eyes close during the rest phase, and exercise feeding, walking, ball chase, petting and saved state on mobile-sized WebGL.

## Daily companionship and offline web preparation — 2027-01-02

Touch and drag directly on the real skinned kitten to stroke it; dragging the room still orbits the 3D camera. A familiar kitten pauses, tilts its head and closes its eyes during gentle touch. A single completed gesture gives one care event, not a continuous stream of bond points. The close-seated companionship button is explicitly labeled "곁에 앉기" rather than claiming a full pickup animation. With the same local save key, today’s snack/play/care counters, mood and date-aware diary are visible. Daily free allowances reset on the next local calendar date and existing saves migrate without losing their diary, name or bond.

The production build generates an atomic versioned service worker precache of the app shell, same coherent skinned 3D model, JS/CSS, manifest and icons. After a successful online visit the web app can load offline with its local care data. Browser home screen instructions and real PNG icons are provided for supported devices; no native app store submission, accounts, ad SDK or paid features are included. Run `python tests/smoke_offline_care.py` after building to test actual WebGL pointer stroking, one care count, service-worker control and offline reload. Browser storage may be cleared by users or the OS.

## Three distinct locomotive gaits — 2027-01-03

Walk now follows a lateral four-beat sequence (RH → RF → LH → LF), trot uses opposing diagonal pairs, and the faster gallop approximation has staggered hind/fore contact pairs and aerial intervals. The same rig's gait-profile.json controls both animation generation and runtime timing. A slightly lowered locomotion posture keeps the paw targets reachable while a smoother swing path lifts them off the floor. The animation mixer advances according to actual body travel distance rather than a fixed minimum playback speed; the body slows for sharp corners before advancing. Existing idle, sit, eating and care clips and the original continuous kitten sculpt remain in use. This is an approximation, not motion capture; true planted-paw pivot turns and a fully curled sleeping posture remain future work.

Behavior reference: [Speed-dependent modulation of phase variations on a step-by-step basis and its impact on the consistency of interlimb coordination during quadrupedal locomotion in intact adult cats](https://pmc.ncbi.nlm.nih.gov/articles/PMC4044364/) and [Whole Body Mechanics of Stealthy Walking in Cats](https://journals.plos.org/plosone/article?id=10.1371/journal.pone.0003808). The motions are independently authored here, not copied video or motion assets.

Run node scripts/check-gait.mjs (also exercised by npm test) to measure all four actual weighted paw-pad points sampled from the exported glTF across each gait's stance and swing periods, with model scale and ground-relative root translation. Model v8 may be compared using node scripts/check-gait.mjs /path/to/v8.glb --old. The maximum straight-line mid-stance drift across the 12 foot/gait combinations fell from 13.2 mm to 7.9 mm (model scene scale). This check excludes animation blending, turning, and uneven terrain.

## Rest pad, settle and wake — 2027-01-03

A low quilted resting pad is reachable over the room floor. During autonomous rest the kitten walks to it, turns, lowers its chest and folds its forepaws, then tucks its head and relaxes with closed eyes. It does not jump or teleport into the raised bed. New LieDown and WakeUp clips interpolate the same skeleton in bone-local coordinates and correct vertical placement using every weighted coat vertex. A requested care action during sleep waits until the kitten has risen and is then performed once; existing local diary and free care counters are unchanged. The pose is a lower chest-down nap, not a true curled or side-lying sleep; experimental side rolls were not retained because the head and limbs did not contact the surface convincingly.

The new rest regression verifies full-coat floor contact over the transition and sleep loops, that the head lowers, and that the endpoints of settle, sleep and wake match. The feeding test now holds the clock fixed to eliminate millisecond-based flakes. Run python tests/smoke_sleep.py after building for the actual 390px WebGL settle→nap→wake→feed path. Behavioral reference: [Cats Protection: Cats and Sleep](https://www.cats.org.uk/help-and-advice/cat-behaviour/cats-and-sleep) and [sleeping positions](https://www.cats.org.uk/cats-blog/what-do-cat-sleeping-positions-mean). No reference media is included.

### v11 — coherent warm domestic-kitten coat
The same licensed continuous FainoDS body and animated skeleton are retained. `scripts/finish-kitten-coat.py` recolors the existing diffuse UV texture while preserving fine fur grain, with soft cream socks/bib/muzzle generated from rasterized 3D surface coordinates across the complete UV atlas. Dark facial details are protected; iris colors are gently brightened and the existing fur normal map strength is reduced. No new pictures, sprites, or parts from other animals are used. This is an orange-and-cream kitten look, not photographic realism.

After regenerating the base rig with the commands above, run (requires Pillow, NumPy, SciPy):
```
python scripts/finish-kitten-coat.py public/assets/kitten-full.glb public/assets/kitten-full.glb
```
The finish step only modifies the two embedded JPEGs and material factors; all other geometry, weight, normal-texture, morph and animation buffer bytes remain untouched. Original asset credit remains unchanged.

### v12 — planted turn steps

The kitten no longer simply spins its standing pose at sharp route bends or when orienting toward the person or food. Four new left/right 15° and 30° true skeletal clips adjust one paw at a time; each paw target remains fixed in world space during most stance, then lifts and swings onto the new heading. The head leads subtly. A shared eased yaw curve synchronizes the animation with body heading, and travel pauses during the turn. The runtime chains short turn steps and only uses a small (<7.5°) residual alignment. The same v11 mesh geometry, weights, eyes, coat textures and original license are unchanged.

Run `node scripts/check-gait.mjs --turns` to compare the actual weighted paw pads in the turn clips against the previous idle-spin baseline with the same root yaw curve. At scene scale the worst sampled mid-stance horizontal span is reduced from 75.8 mm to 4.2 mm across the four clips; each paw clearly lifts (37.6–41.2 mm). This is a sampled clip metric, not a guarantee of perfect contact during animation blending, minor residual alignment, or uneven terrain. `python tests/smoke_turn.py` checks actual mobile WebGL feeding: heading changes while the root stays fixed within a step, then the kitten moves and eats. Existing sleep, touch, diary and local saves are preserved.
