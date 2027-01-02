# Containment Protocol — progress & handover

Read this first in a new session. It covers what the game is, how the code is put together, what is done, what is broken,
and the exact steps for making and shipping a change. (Last updated 2026-12-31.)

---

## 1. The game

A first-person, open-world browser game built on **Three.js r128**, with no build step: plain `<script>` files loaded by `index.html`.

**Story / main loop**
1. **Shift.** You're a security guard at the Helix Institute, a virus lab (district `lab`, building around 0,0). You start on shift and can walk anywhere.
2. **Raid.** At **90 s** game time (`raidAt`) masked robbers arrive in black SUVs (`phase` 'suv' → 'assault') to steal the K-7 virus case.
3. **Outcomes.**
   - Kill every robber inside: **win1**.
   - They escape with the case: **chase** (phase 'escape'). PIT the lead SUV, or follow them to the **safehouse** (phase 'raid'): **win2 / win3**.
   - Fail: the truck-bomb **cutscene**, then the **Aftermath** phase (`aftermath.js`): hospital wake-up, army checkpoint, infected city, get the vial, **winA**.
4. **Wins play a cutscene** (`wincut.js`): manager handshake, news reporter, flashes. Then "two days later" free roam:
   - win1: +$50k and +1 clearance (`G.clearBonus`).
   - win2/3: +$75k, and police go easy for 8 minutes (`G.lenientUntil`).
5. **There is no lose screen.**
   - Dying: hospital respawn at Mercy General with a bill (`respawn.js`).
   - Arrest: a non-playable jail-release scene. You lose 90% of your money, all items, and your wanted level.
   - Other losses: fade, a card, then a reload. Dying in the Aftermath (hospital or mission phase) puts you back at the army checkpoint (`campRespawn`): kit refilled, bites treated, the vial stays where you fell. Only the blast itself still reloads the last save.
   - Fired: the truck cutscene plays, then the Aftermath begins (`showEnding` → `truckEnding('after')`, `G.wasFired`).

**Open-world sandbox**
- **Crime:** wanted stars 1–6. Police come only from depots.
  - ≤4 stars: taser/arrest first (`nonLethal()`).
  - 6 stars: shoot on sight.
  - Witnesses phone the police (they report within about 10 s).
  - Rob shops, people and the bank (First City Bank), hostages, carjacks, punch (V), kick (B).
- **City:** districts are `lab`, `stores` (Market District, incl. BEH), `commerce`, and `downtown` (skyscrapers), plus the highway and the airport.
  - Busy crowds and traffic (ambient.js); traffic lights, horns and city noise.
  - Enterable buildings, flats, hotel and offices; streamed interiors for the towers.
- **Odd jobs (J):**
  - **Delivery:** give the worker the name, take the brown bag, deliver to the door. Tip chance; no pay if not delivered.
  - **Taxi.**
  - **BEH cashier:** scan with E, then say the total. 8 customers; rude customers. A **robbery** has a 20% chance each minute with a 4-minute cooldown. There's a shotgun under the counter. Stop the robber: +$300. He escapes: you lose what he stole.
- **Garage:** a lot at (585, 855), $15k. It stores your car, saves, and is your spawn. **Upgrades:** armor, nitro (X), engine, bulletproof tyres.
- **Supermarket BEH** (blue "off-brand H-E-B", stores '675,90'): baskets, belt checkout, a door alarm if you leave without paying, and taped-off fresh section and carts.
- **Flyable planes** (airport) with lift/drag/stall physics; crashes crumple and catch fire.
- **Speech:**
  - Almost every line is spoken with Kokoro neural TTS voices, queued so lines never overlap.
  - Lines with changing names or amounts use the browser's voice.
  - Radio lines have a radio filter.
- **Music:**
  - Mood stations Cruising / Crime / Chase (Chase also during gunfights).
  - Indoors (incl. the lab) at 24%.
  - Built-in "Helix FM", or your own audio files per station.

Controls: see `CONTROLS` in `js/options.js` (F1 in game). Cheat menu: backtick (`` ` ``).

---

## 2. Where things live (GitHub, hosting, artifact)

| What | Where |
|---|---|
| Source (local) | `/home/leo/containment-protocol/` (the git repo is the source of truth) |
| GitHub repo (**public**) | https://github.com/justaguy6000/containment-protocol (`gh` is logged in as justaguy6000) |
| **Playable site (GitHub Pages)** | https://justaguy6000.github.io/containment-protocol/. Served from `main` /, with `.nojekyll`. **Every push to main redeploys it** (~1–2 min). YouTube playlists work here. |
| claude.ai artifact | slug `ed7c3763-d20d-4477-9921-cc633e14764d`, https://claude.ai/artifact/WKtcXdr913oyciZiX9YJGk. Live version `1798745147-7d9a` (seq 42, 446 files). |
| CI | `.github/workflows/tests.yml`: every `tests/logic/*.js` in a matrix on push. Screenshot job via `workflow_dispatch`. |
| Voice generation CI | `.github/workflows/voices.yml`: Kokoro TTS in 6 shards, `workflow_dispatch` only |

**Artifact limits and rules**
- The claude.ai page runs under a strict CSP. **Iframes of other sites (YouTube, Spotify) and remote media are blocked.** So in the artifact, music is only Helix FM or the player's own files.
- Max **512 files per version** and **256 files per publish call**.
- Update with `publish_files` in **patch** mode, only the changed files, with `base_version` = the live version. Run `list_files` first in a new session.
- Tell the user "updated the artifact", never "published".

**Commits**
- End messages with `Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>`.
- The user has authorised commit + push.

---

## 3. Architecture

**Script order** (index.html; order matters, later files wrap earlier globals):
```
intro → three r128 + examples (CDN) → core → sound → assets → models → world → annex → actors → vehicles3d → guns3d →
people3d → ambient → render → systems → cutscene → inventory → districts → lod → police → patrol → shops → towers →
buildings → citylib → life → interact → kits → aftermath → gas → talk → options → game → streetlife → ragdoll → bank →
airport → flight → supermarket → speech → respawn → jobs → wincut → highway → music
```

**Core conventions**
- All files share **global scope** (no modules).
  - **Wrapper pattern:** a later file does `{ const _f = f; f = function (...) { ...; return _f(...); }; }`. Wrapped: `say`, `dlg`, `dlgPick`, `crime`, `witnessCrime`, `showEnding`, `endGame`, `shopCounter`, `objectiveMarks`, `deformCar`, `AU.stopAll`, `behTick`.
  - Always forward all arguments.
  - **Global name clashes have broken things several times** (e.g. two `robTick`s). Prefix new names, and grep before adding one.
- **State:** `G` (game state, `G.time` = game clock, `G.phase`), `P` (player), `ACTORS` (people), `VEH` (vehicles), `PCAR` (player car), `WANTED`, `INV`, `VIDEO` (settings, saved to localStorage `cp_video`), `AU` (audio).
- **Timers:** `later(sec, fn)` runs on game time. It does **not** run once `G.ended`; use `setTimeout` there.
- **Main loop:** `loop()` in game.js → `worldTick` (streaming) → `step(dt)` (simulation; calls the subsystem ticks) → `updateLighting` → `renderFrame` (render.js).
  - `nanGuard()` protects against NaN positions, which used to blank the whole frame.

**World and rendering**
- **World streaming** (districts.js):
  - The map is split into units: a per-district base, each block, gap strips and an edge backdrop. They're built within `VIDEO.render × 64 m` and freed beyond that.
  - Builders live in `DISTRICT_SPECIALS[district]['x,z']`.
  - Static geometry is batched (`sbox`/`sgeo` → `batchMesh`, core.js).
  - Far districts come from the `lod.js` captured layouts. Rerun `tests/tools/make-lod.sh` after changing a generator.
- **Quality tiers** (render.js `gpuTier`/quality apply):
  - `potato`/`low`: no shadows, blob shadows.
  - `mid` (Balanced): city-only sun shadows, **cached** and redrawn only when the shadow box moves (`SHADOWCACHE`).
  - `high`: dynamic shadows plus post-processing (SSAO/bloom).
  - Old Intel (HD 3000) is forced to bone uniforms, decided in `boot()` **before** the renderer is created. Intel Arc defaults to High.

**People and traffic**
- **Crowds/traffic** (ambient.js):
  - Instanced cars on lane loops, with car-following and one city-wide signal clock (`sigClock` = `G.time`, `sigLight`/`ambLight`).
  - Impostor pedestrians, promoted to real actors/vehicles near the player.
  - Districts are listed in `ambSpecs` (downtown + lab).
  - Horns: `ambHorns` (blocked queues) and `ambCityHorns` (city ambience).
- **Actors** (actors.js / game.js):
  - Rocketbox / Renderpeople avatars with retargeted clips. AI roles are things like `hold`, `hunt`, `defend` and `patrol`.
  - Teams: `civ`, `police`, `guard`, `robber`, `owner`.
  - `extSpd`/`extT` drive the walk animation when a script moves an actor.

**Speech and music**
- **Speech** (speech.js):
  - `speak()` → queue `SQ` (one line at a time, 450 ms gap). Subtitles wait for their voice when busy.
  - Lines are looked up by normalised text in `assets/voice/dialogue.json` → pack slice.
  - Street lines (sound.js `voiceLine`) use `voices.json` categories, also queued.
- **Music** (music.js):
  - `MOOD_DEFAULT` (YouTube Music playlists), `INDOOR_DEFAULT`, `musicFight()`.
  - Local files go in IndexedDB `cp_music` (`MUS.local`).
  - YouTube needs the `listening` handshake (`ytHello`). Unembeddable songs are skipped (`nextVideo`). If autoplay is blocked, the player is shown for one click.

**Saves:** `saveGame`/`readSave` in systems.js (localStorage `cp_save`). Extras (garage, jobs, upgrades, wins) come from `saveExtras`/`loadExtras` in jobs.js.

---

## 4. File layout

```
index.html            page, HUD markup, script order
PROGRESS.md           this file
README.md             short public readme
.nojekyll             GitHub Pages: serve files as-is
js/
  intro.js            loading slideshow (assets/intro/01–11.jpg), "press any key", sits behind the menu
  core.js             THREE setup helpers, VIDEO settings, AU audio, Path class, batching (sbox/sgeo/batchMesh), weapons table
  sound.js            sample sounds, voice packs (voicePack/voiceSlice/voiceLine), carHorn, reverseBeep
  assets.js           GLB loading (avatars, props, instanced props)
  models.js           procedural guns/arms/cars/people fallbacks, gunModel
  world.js            the lab and the institute, lighting (updateLighting, SUN), chase jam, signals, locked doors
  annex.js            café annex, service tunnel
  actors.js           spawnActor, avatars, animation, car glass, deformCar/crumpleCar
  vehicles3d.js / guns3d.js / people3d.js   real models (Sketchfab / Renderpeople) and retargeting
  ambient.js          crowds + traffic system, horns
  render.js           quality tiers, post-processing, blob shadows, perfWatch, renderFrame, SHADOWCACHE
  systems.js          later() timers, crime(), wanted logic, saves
  cutscene.js         truck-bomb cutscene
  inventory.js        6-slot inventory, wardrobe, disguise
  districts.js        unit streaming, cullTick, tree impostors
  lod.js              far-district layouts (generated)
  police.js / patrol.js   police AI and depots / signals, patrol cars, reckless driving
  shops.js            shops, robbery, services (hospital, pawn, rental), car menu, witnessCrime
  towers.js           skyscraper interiors (built at x=3200 while INTERIOR.on)
  buildings.js        building(), entrances (ENTRANCES), interiors, lifts, hoardings on closed buildings
  citylib.js          real building exteriors (Zhabotinsky sets)
  life.js             day/night + weather, indoor nav, hostages, panic
  interact.js         addInteract/INTERACTS, café, lockers, extinguishers
  kits.js             door kits, fridges, payphone, tools, construction sites
  aftermath.js        the whole Aftermath phase
  gas.js / talk.js    gas stations / casual-formal NPC talk
  options.js          Video Settings, Controls list, F3 debug
  game.js             main game: phases, AI, shooting, driving, police behaviour, loop(), step()
  streetlife.js       phone calls, punch/kick reactions, carjack drag-out, climbing, robbing people
  ragdoll.js / bank.js / airport.js / highway.js
  flight.js           flyable planes
  supermarket.js      BEH
  speech.js           spoken dialogue + the voice queue
  respawn.js          hospital respawn, jail release scene, clearRecord(), no lose screen
  jobs.js             odd jobs, cashier robberies, rude customers, garage, upgrades, save extras
  wincut.js           win cutscene → free roam
  music.js            radio, mood stations, YouTube handshake, local files
assets/               avatars, buildings, guns, infected, intro, music, people, props, sfx, tex, vehicles, voice; CREDITS.txt
assets_src/           old per-clip voice sources (not shipped)
tools/voice/          lines.json (street lines), extract.py (dialogue from code), kokoro_build.py (TTS packs), build.py (old Piper)
tests/
  run-logic.sh        run logic tests headless (CHROME, NICE, VT env vars)
  run-shots.sh / run-visible.sh / tools/watch.sh   screenshots / watch a test in a window
  gen.py              wraps a test into a copy of index.html; shim.js; known-errors.txt
  logic/*.js          ~45 logic tests (see the matrix in tests.yml)
  shots/views.js      screenshot views
out/                  local test output (big, not in git)
```

---

## 5. Exact workflows

**Make a change**
1. Edit the file(s).
   - With Python `str.replace` edits, **never append a `//` comment mid-line**: it swallows the code after it. Use `/* */`.
   - Assert that every anchor matched.
2. There's no local Node, so syntax errors show up in CI. Optionally run one test locally:
   `NICE="nice -n 15" tests/run-logic.sh <name>`. The laptop has 7.6 GB RAM: **one headless job at a time**.
3. Add or extend a `tests/logic/<name>.js` test. Copy the harness from `behshop.js`.
   - Logic tests stub `renderer.render` (except `rendersweep`).
   - Print `T …` lines, `ERR …` on failure, and `DONE` at the end.
4. Register a new test in the `tests.yml` matrix list.
5. `git add … && git commit -m "…\n\nCo-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>" && git push`.
6. Wait for CI. Find the newest run with `gh run list --workflow tests.yml --event push --limit 1`, then use these to read the results:
   ```
   gh run view <id> --json jobs -q '[.jobs[]|select(.conclusion!="success" and .conclusion!="skipped")|.name]'
   gh run view <id> --log-failed
   ```
   The `shots` job always shows "skipped" on push; that's normal.
7. Update the claude.ai artifact with the changed files (patch mode). GitHub Pages updates by itself.

**Screenshots:** `gh workflow run tests.yml -f shots="view1 view2" -f qs="&nohud=1"`, then `gh run download <id> -p 'shots-*'`.

**Regenerate voices** (after adding or changing spoken lines)
1. Street lines live in `tools/voice/lines.json`. For dialogue in code, run `python3 tools/voice/extract.py`. Table names must match `[A-Z_]*LINES` / `*TALK*`, and template strings with `${}` are skipped.
2. Commit, push, then `gh workflow run voices.yml`.
3. Wait. If a shard hangs for more than 15 min: `gh run cancel <id>`, then `gh run rerun <id> --failed`.
4. `gh run download <id> -p 'voices-*' -D <dir>`, then copy all shard files into one dir and run `python3 -I tools/voice/kokoro_build.py none <dir> -1 6`. That merges the indexes.
5. Copy the 26 output files (`pack_*.ogg`, `dlg_*.ogg`, `voices.json`, `dialogue.json`) into `assets/voice/`. Commit and update the artifact.

**Debugging a hidden error:** copy the test, rewrite `console.log('ERR '+e.stack)` to join the stack lines with ` | `, and run it locally. `console.error` in unit builds is not shown by the runner; override it in the test.

---

## 6. Known bugs / open items

- **World disappearing depending on where you look** (user report, 2026-12-30). Most likely cause, now fixed:
  - On the bone-uniform skinning path (old Intel / low tier), a NaN bone or transform makes three.js throw mid-render, so everything after it in the draw order is skipped (ground, buildings). Turning so the broken object is culled "fixes" it, which matches the report.
  - `renderFrame` (render.js) now catches the error, runs `sceneHeal()` (resets broken transforms/bones; hides an object that breaks more than 3 times) and redraws. `nanGuard` also covers actor/vehicle headings and heights.
  - Not confirmed on the user's GPU yet. If it still happens, ask which device, graphics quality and place.
  - `tests/logic/rendersweep.js`: a heal check, scene health (NaN matrices, bounding spheres that are too small, instance counts), and real-render sweeps of lab/downtown.
  - Headless Chrome uses the float-texture skinning path, so the uniform-path crash itself doesn't reproduce there.
  - No stale bounds or render errors were found in lab, downtown, stores or commerce. Far LOD chunk meshes (`userData.ck`) collapse hidden parts to the origin; that's harmless, so they're excluded.
- logic18's rare `reading 'find'` failure: solved. The front-lot car is sometimes a police car, which opens no menu; the test now allows for it.
- **"Two cars spawn inside each other in the lab hall":** not reproduced. Ask the user for the exact spot. Jam pile-up overlaps were fixed.
- Voice lines with names or amounts use the browser's voice (no Kokoro clip).
- In the claude.ai artifact, YouTube/Spotify can't play (CSP). That's expected; GitHub Pages is the fix.
- An earlier rating agent gave the game 5/10. Its main complaints (no respawn, deadly crashes, slow opening, fired endings, nothing to buy, broken music, traffic clipping, quiet world) have since been addressed. A fresh review would be useful.

## 6b. Billboards (js/billboards.js, 2026-12-31)
- Models are built in code (bulletin, roofBoard, posterKiosk) and batched with 4 shared materials. Ads: one sheet `assets/billboards/ads.jpg`, 10 wide + 5 tall cells, made from the game's own models by `python3 tools/billboards/bake.py` (edit `tools/billboards/ads.html`; the cell layout must match `BBOARD.cell`).
- Highway positions: `HWY_BOARDS`. Downtown: `cornerBoard` (car parks, plazas), `shopRoofBoard` (from `makeShop`), `blockKiosks`.
- **Anything new built inside a seeded unit must run in `bbQuiet()`**: three.js calls `Math.random` for every geometry's uuid, which shifts the seeded layout after it. Test: `billboards.js`. Views: bbHwy, bbHwyN, bbPole, bbRoof, bbKiosk, bbKioskN.

## 6c. Graphics and effects layers (js/gfx.js, js/fx.js, 2026-12-31)
Already there before (render.js, world.js, actors.js, ragdoll.js): PBR, HDRI sky light, PCF soft shadows, hemisphere + rim light, exponential height fog with sun scattering, SSAO, Unreal bloom, ACES, skeletal animation, arm IK, ragdolls. Added:

| Feature | Where | Tiers |
|---|---|---|
| Cascaded shadows: 3 maps (17/58/190 m); two dark twin lights + a patch in `lights_fragment_begin`, active only with exactly 3 sun shadows in the scene | `CSM`, `csmTick` | High |
| FXAA after the grade | `FXAAShader`, `initPost` wrap, option `aa` | High (others use MSAA) |
| Rounded box edges (`boxGeo` wrap; must stay ONE geometry per box, the seeded city counts random draws) | `CHAMFER` | High, blocks built after switching |
| Surface wear (define `SURF_VAR`; static materials only) | `surfVar` | High, Balanced |
| Ground decals, lamp light shafts | `blockDecals`, `lampGlowBuild` wrap | all but Potato / High, Balanced |
| Particle emitters: `emit(kind,x,y,z,n,vx,vy,vz,spread,size)` | `PK`, `PFX` | all, scaled |
| Rigid bodies: `rbAdd`, `debris`, `fxCasing` (impulse solver, 8 corner contacts, sleeping) | `RB` | all (36 bodies on Low, 110 above) |
| Hit stop `hitStop(sec)` (applied in `loop`) | option `hitstop` | all |
| Foot IK on uneven ground | `footIK`, `legIK` | all but Potato |
| 3D sound: `AU.at(x,y,z,()=>AU.tone(...))`, HRTF, wall muffling, echo | `AU.spatial`, option `spatial` | all (simple panning and no echo on Low) |

- Two High-tier bugs fixed: the SSAO pass kept the picture in 8 bits (bloom never fired), and every shadow map was drawn 3x per frame.
- Cost on the user's laptop (Low, simulation only): 0.3 ms quiet, ~2 ms with all debris moving. GPU cost of High not measured on real hardware.
- Test `fx.js` draws the High pipeline for real and fails on shader errors. High screenshots: `-f qs='&q=high'`. View `fxStreet`.
- Not physical: street furniture (bins, benches) doesn't get knocked over; rigid bodies are debris only.

## 6d. Fixes from play-testing (2026-12-31, later)
- **Game paused by itself after a crash or hit:** the chase music loads a new YouTube playlist; when it didn't autoplay, `ytShow` called `document.exitPointerLock()`, which the game treats as Esc. Music code must never release the mouse. It now retries, then falls back to Helix FM and tries the playlist again after 3 min. If the hidden player takes the keyboard focus, `pointerlockchange` takes it back.
- **Silent street:** `voiceLine` waited in the same queue as the radio (busy ~80% of the time) and was dropped after 3 s; people in role 'idle'/'civ' never had `seeP`; one failed download of `voices.json` or a pack silenced the session. Street lines now play at once from where the person stands (max 3 together; small talk only when nobody nearby is speaking), downloads retry, and `gunfireTalk` makes bystanders react to shots.
- Being fired now leads into the Aftermath.
- Test: `voices.js`.

## 6e. Wet streets, reflections, rough surfaces (js/wet.js) and the radio announcer (js/radio.js)
- **Puddles:** `PUD`, `puddleTick`: +1 of 8 steps per 15 s of rain (first at once), full after 2 min (~26% of the ground), dry in ~150 s. One tiling height map read by the shader (define `WET`) and by the game (`inPuddle(x,z)`). Ground materials only: road, inter, asphalt, lot, sidewalk, ground decals.
- **Reflections (High):** `SSRShader` after the SSAO pass (uses its depth, now 32-bit). A material marks itself as a mirror through the alpha it writes (`ssrK`; `SSRM` = strength for floors, `floorMirrors`). Cut-out leaves get `CUTOUT_A` so they don't count. `PROBE`: a live 128 px cube map around you for cars, glass, chrome (one face per frame). r128 samples a rendered cube mirrored; `probeInit` patches that. Option `reflect`.
- **Rough surfaces:** `GRAIN` (define `SURF_BUMP`, High/Balanced, within 22 m), `RELIEF` (normalScale, all tiers).
- Ground materials share one `onBeforeCompile` (`pudUniforms`); add uniforms there.
- **Announcer:** `DJ`, `djTick` (called from `musicTick`), `djTopic` picks the subject. Script: `tools/voice/radio.json`; pushing a change to it runs `radio.yml`, then download the `radio` artifact into `assets/voice/`. Voice am_onyx + 20% am_fenrir. Music ducks through `DJ.duck`. Option `dj`.
- Tests: `wet.js`, `radio.js`. Views: wet15, wet60, wetFull, wetN, wetCar, rough (use `-f qs='&q=high'`).

## 6f. Aftermath, part two (js/after2.js, js/cast.js)
- **Checkpoint** (`buildCamp`, `gateTick`, `guardTick`): wall across the avenue at x 384 with a double gate; opens within ~7 m of you once you're kitted out, never shuts on you. `AFT_SEALS`: every other street into the safe zone is walled off, so the gate is the only way. Soldiers (mason, lind on towers, adeyemi) shoot infected within ~34 m; anything inside dies at once. The win needs you inside the gate.
- The old sergeant wasn't missing: they stood against a building front beside a dark tent. The camp now stands in the avenue, lit; Okafor is under the GEAR canopy.
- **Cast:** `AFT_CAST` in cast.js is JSON read by the game AND by `tools/voice/cast_build.py` (keep it valid JSON). `castMood`: pre / out / bitten / vial. `castActs`: Okafor restocks, Hale heals, Torres changes tires. Pushing a change to cast.js re-voices it (workflow "extra voices"); then copy `cast.ogg` + `cast.json` into assets/voice.
- **Wrecked road:** `ROUTE.pts` gate → Helix, built by `buildRoute` with its own seed; blocks alternate sides, at least 5 m stays open (test checks it).
- **Golf cart:** `CART.V`, `cartMax` = 1.3 × current sprint speed × 0.72 per flat. `popTire`: claws, pistol shots, glass (`ROUTE.spikes`), hard crashes, your own bullets.
- Sprint: `SPRINT` (2.43 × walking, was 1.62), `stamDrain` / 1.5; the player now moves in 20 cm steps so a slow frame can't pass through walls.
- Test `after2.js`; views cpDesk, cpGate, cpWall, cpCars, cpFallen, cpCart.

## 6g. Buildings, truck-bomb scene, settings (2026-12-31, evening)
- **js/facade.js:** `sbox` with a window material (`mat.userData.fac`, grids in `FACADE`) fits whole windows to every wall and never puts them on top; `roofCap` adds deck, parapet, cornice, AC, vents, stair house, skylight, tank. `FAC.roof`: 'deck' inside `building()` (it makes its own), 'full' elsewhere, 'deck' for the far skyline. Same number of random draws as before (test checks it).
- **js/bomb.js:** wraps the cutscene. `semiWheels` splits the wheels out of the truck model; `bombThrow`/`bombFlyTick` throw cars when the shock wave reaches them; `bombPuff` smoke (capped: 220 on Low, 620 above); `BOMB.k` = 2.5.
- **Video settings are a draft** (`ODRAFT`, `draftSet`) applied by Save (`saveOptions`).
- Test `look.js`; views roofSt, roofDt, roofShop, cut12.9, cut16.7, cut18.5, cut24.

## 7. Latest session log (2026-12-31): full review, bug fixes, optimisation, visuals

**Bugs fixed**
- **Winning left a black screen for good, and the jail scene was black.** Both scenes run instead of `step()`, so `G.time` stood still and their `later()` fades and endings never fired. `sceneClock(dt)` (game.js, called by `loop()`) now keeps the clock going. The old test hid this by calling `step` as well; `freeroam.js` now ticks scenes the way `loop()` does. **Any new scene that replaces `step()` must go through `sceneClock`.**
- `later()` returns its timer; cancel it with `laterCancel(t)` (never `clearTimeout`). Due timers fire earliest first. Loading a save shifts pending timers instead of firing them all.
- The bomb clock was cancelled as soon as you started tracing the SUVs (`updateHideout`).
- People and cars on another floor pushed you. A dead player could keep driving. God mode didn't cover falls. The click that resumes the game fired your gun.
- Toasts stayed ~6x too long (HUD runs at 10 Hz); they now use real time (`drawHUD.dt`), with a minimum based on text length.
- Objective markers were redrawn 10x/s; now every frame.
- Bandage and flashlight had no button in the inventory; bandages and paramedics edited `G.wounds` (doesn't exist) instead of `P.wounds`.
- Cashier: closing a question with Esc got the shift stuck (`cashAsk`, `regrobAsk` ask again).
- Escape phase with your car stored in the garage (`PCAR` null) broke every frame.
- Called-off police cars stayed in `VEH` and the scene. An exception in `step()` no longer skips the render (it is rethrown asynchronously).

**Optimisation** (render.js; downtown, measured headless, before -> after)
- `matrixPass`: recomputes only transforms that changed, once per frame (`scene.autoUpdate = false`): 13.6 -> 5.1 ms.
- `propCull`: instanced props are packed to the ones in view plus those within shadow range (~60% fewer prop triangles in lab/stores).
- `detailCull`: sub-pixel meshes, and the institute's indoor furniture when you're >230 m away, are hidden through `layers` (not `visible`): 2,490 -> 1,831 draw calls in the busiest downtown view.
- `instUpload`: only the used part of the ambient instance buffers is uploaded.
- Real frame rates on the user's laptop have not been measured.

**Fog bug (affected every sign, far tree and other Lambert/Basic material)**: the height fog used `cameraPosition`, which three.js r128 only sets for Standard/Phong/Toon/Shader materials. For the rest it was 0,0,0, so fog grew with distance from the map's centre: washed-out white trees and signs downtown. `installHeightFog` now derives everything from `viewMatrix`. **Don't use `cameraPosition` in shared shader chunks.** Sprites and points still get no fog (r128 doesn't set `viewMatrix` for them).

**Visuals**: street lamps glow at night (`lampGlowTick`, life.js: two draw calls for the whole city); far trees and sunlit leaves no longer white; the night sky is less neon blue.

**Tests**: new `frame.js` (timers, floors, bomb clock, matrix pass equals three.js, no visible prop skipped). New shot view `nightLamp`. Run suites on CI by pushing a branch (~4 min, doesn't deploy); one local job at a time.

**Still open**: ~1,800 draw calls downtown is mostly one batch per unit x material (see below).

### Earlier: 2026-12-30
- **Performance finding:** one view issues ~1,900–2,700 draw calls (lab, downtown, commerce) on the low tier.
  - Only ~79 are skinned people. Shared-geometry repeats are few (≤33×).
  - So the cost is many unique batch meshes: one per unit × material.
  - **Next big optimisation:** cut materials per unit (texture atlases or shared palette materials) or merge neighbouring units' batches. Optionally skip units entirely past fog end.
  - Measure with the `quick` mode of rendersweep (set `window.QUICK=1`).
- Jail release (and hospital respawn) now fully clears your record via `clearRecord()`:
  - no stars, no hunt or rogue phase
  - pending witness calls cancelled
  - non-serious reports in the next 12 s ignored
  - Test: freeroam.js.
- Optimisation:
  - Balanced-tier shadow map cached (`SHADOWCACHE`).
  - `musicFight` throttled to 0.4 s.
- Render-sweep CI: GitHub runners were stuck "queued" for over an hour on 2026-12-30 (GitHub side). Check that the latest runs went green.

## 8. User preferences (keep honouring)
- Wants a realistic tone (not jokey NPC lines), lots of activity, and everything spoken.
- Screenshots, not video. Visible test windows only when asked.
- Laptop: HD 3000 + 7.6 GB RAM, so be careful with heavy local runs. Their sibling plays on Intel Arc / 32 GB.
- Don't recreate specific existing games. Off-brand names are fine (BEH, Wiconalds, CFK). Credit all assets; NC licences OK, ND not.
- Never store the Sketchfab token anywhere. Keep the user's email out of external requests.
- When asking for approval, put the question in its own final paragraph.


## 6h. Moves, hands, arrests, the car radio (js/moves.js, js/drive.js)
- **Arms** (`ARMS`): two hands + forearms in `vmScene`, one pose function per action (`armsRest/Melee/Jack/Vault/Arrest`), sprung unless `snap`. The old `FIST`/`HANDSUP` are hidden.
- **Melee** (`MELEE`): click with empty hands / V = jab > cross > kick, B = kick. Hit window 35-58 % of the swing, one hit each. `liveRag` = ragdoll for someone still alive, then up again.
- **Carjacking** (`JACK`): `carDoor(V)` cuts the driver's door out of the body mesh onto a hinge. Punching a side window twice breaks it and starts the same move with `{smash:true}`.
- **Climbing**: `tryClimb/climbTick` replaced; walls .6-2.6 m.
- **Arrest** (`updateArrest` replaced): hands > kneel > cuff (3 s at 1-2 stars, 2 s at 3+) > lift > walk. SPACE fills the yellow ring (.22 a tap, -.35/s); click before they pin you = lunge. None at 6 stars.
- **Police**: taser = 10 % speed for 3 s (`P.tasedT`); at 3-4 stars they shoot but stop at 10 health (`copFloor`).
- **Driving** (`DRIVE`): wheel, hands and 4-button radio in `vmScene`, placed by the car's matrix. `MUS.station`: 0 Helix, 1 playlists, 2 One More Lawn. Out of the car it plays on, muffled, within 15 m.
- `track3.ogg` is made by `tests/tools/song.js`.
- Tests: `tests/logic/moves.js`; pictures: `mvRest mvJab mvCross mvKick mvVault mvUp mvPin mvJack1-3 mvDrive mvRadio`.
- Artifact: version 1798766750-c0ce (v43) = commit 88b73c6.
- Not checked by ear or by hand yet: YouTube playback through radio button 3, the muffled radio outside the car, the left hand during reloads.

---

## Hands, doors, phone (Jan 2027)

- `js/hands.js`: scanned first-person arms (`assets/models/fp_arms.glb`), grips fitted per gun.
- `js/npcguns.js`: NPCs hold, aim and reload real guns (arm IK, loose magazines). `bodySpheres` fixes bodies vanishing when you look down at them.
- `js/body.js`: first-person light, reload with the real magazine/slide/bolt, legs (cut from avatars, `legsCap` closes the waist), riot shield on the arm or in the hand.
- `js/doors.js`: hinged doors (`d.ang`, `d.vel`), open by hand, push through, B to kick, lockpicking minigame, body search.
- `js/phone.js`: J opens the phone (jobs, garage, ambulance, taxi, map); T gets in/out of a taxi; `PLACES` names both maps. `chauffeur`/`streetRoute`/`chaufTick` drive a car by itself in its lane. While riding, `PCAR` is the cab and `CAB.mine` is your own car.
- Tests: `tests/logic/doors.js`, `tests/logic/phone.js`, respawn checks in `after.js`. Views: phHome phJobs phGarage phMedic phMap phMini phTreat phCab phPick phRide legsSt legsWalk legsJeans shieldSt relSt. Close-up sheets without the city: `tests/tools/vmsheet.js`, `npcsheet.js`.
- Resting arms (`armHang` in moves.js) hang from the body, not the screen. On foot, music (the fight playlist too) plays only inside buildings, the lab alarm fades out by 45 m and is silent in cars; check with `tests/logic/sound.js`. Radio buttons have their key printed underneath (`DRIVE.nums`).
- BEH (`js/supermarket.js`) and First City Bank (`js/bank.js`) have buildings of their own. Changing any city building means running `bash tests/tools/make-lod.sh` again, or the old one shows from far away.
- `js/seats.js`: a marker in the middle of every front driver seat (`SEATS`); drivers are fixed to it until dragged out. Views `drv<model>`.
- `js/carhits.js`: bullets traced against the real car body (`carBullet`): each window bursts on its own (`splitPanes` cuts shared glass apart), metal dents and holes at the hit point, parked cars and distant traffic become real when hit. `CARSPEC` = top speed, pull, brakes, steering per model; the player is never told these, only shown the speedometer (`speedoTick`, test `speedo.js`). Test `carhits.js`, views `shotcar<model>`.
- Police called to the lab stop at the kerb (`kerbFor`, `kerbSlot`); test `labcars.js`. The safehouse raid needs three gunmen stopped by you (`RAID_NEED`); test `raid.js`. Taxi comes below 4 stars; test `taxi.js`. Downtown traffic is halved by `ease` in `js/ambient.js`.
- Aftermath: the bomb always leads to the ward unless it kills you itself (end of `js/respawn.js`). Every way into it saves a fresh `preblast` checkpoint; before, an old vial-mission save could be loaded instead, skipping the hospital. Tests `wake.js`, `wake2.js`, `wake3.js`.

## Aftermath, part three (js/after3.js)
- Every door in the dead city is stiff: E (or F) shoves it in three jolts and you slip through sideways; it stays ajar afterwards (`startShove`, `shoveTick`, `armsShove`).
- Street cars are crumpled versions of the same models (`wreckModel`, made once per model), 15 km/h at most. The golf cart is untouched.
- Hazards (`buildHazard`: nails, caltrops, strips, rebar) go into `ROUTE.spikes`; wrecks pop tires too.
- New infected: sprinter and shambler; every one varies by ±18%. Axes are 80 cm; pistol infected now really hold one (the hand bone was never found before).
- A grab ends with the one holding you (`killInfected`, `grabGuard`), so MASH SPACE can't stay up.
- Every 30 s, 1 in 10: `fallNow`. Dust: red haze, sprint ×0.9 for 10 s (`P.lungT`).
- Checkpoint: yellow beam, marker and edge arrows (`cpBeam`, `edgeArrows`).
- Vial handed in: `cureStart` (lab, news; lines in js/cast.js), then `cureSave` (+$30,000, free roam) and a page restart into the living city.
- Tests: after3, cure, cure2. Pictures: shove1 shove2 wreckSt wreckIn axeZ cpMark cpArrow lungs spikes.

## Aftermath, part four (js/after4.js): inside the buildings
- Dead shops are built through the normal code, but loose goods are left out (`RUIN`, wrapped `sbox`/`sgeo`), and every piece is tagged so `razeShop` can take the whole shop down. Own random generator: block layouts (and saved rubble keys) don't shift.
- `ruinScatter` puts in the debris, `filthy` the grime, `ruinFittings` removes everything you could use and knocks furniture over.
- Hotels and flats: `roomInfected` (30% of rooms, remembered in ROOMSTATE.zed). No lifts.
- `fallRoll` (1 in 10 every 30 s): inside a building, half the time it's yours (`doomStart`, 10 s). Still inside: checkpoint, with the vial left in the street (`AFTER.dropAt`).
- Test: ruins. Pictures: ruinShop ruinBeh ruinCafe ruinRoom ruinFlat ruinLobby ruinDown ruinFront.

## Aftermath, part five (js/after5.js): the camp and noise
- `deadCitySwitch` run twice in one session (Aftermath cheats) removed the cast and cart, and `buildCheckpoint` returned early. `campCheck` now puts back anybody or anything missing, once a second; a second start also resets kit, vial and bites.
- Infected can't cross the gate line (`gateLine`), guards shoot from 55 m, no damage inside the camp. The marker hides on arrival and returns 60 m out (`CAMP.off`).
- `NOISE.lvl` 0..1 (shots, collapses, shoved doors, sprinting, engines) drives `noiseCap` and `noiseGap` in `infectedTick`.
- Test: camp. Pictures: campOnce campTwice campCart.
