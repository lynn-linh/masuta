# masutā · matcha game

A short, cozy, mobile-first browser game: make a matcha or hojicha latte step by step, each step quietly measuring a fine motor skill. Full spec: **`docs/PRD.md`** (a copy of Lynn's PRD; her working copy is `~/Documents/Obsidian Vault/masuta/masuta PRD.md`, along with the raw AI art).

**This folder's path has a trailing space** (`.../portfolio projects /masuta`). Always quote paths in shell commands.

## Status
- **M0 setup: done locally (2026-12-19).** Vite + TS, tokens from the portfolio, phone frame / tablet / phone layouts, Rise transitions, theme, dev flags, trace recorder + resampling with tests, input lab.
- Repo: **github.com/lynn-linh/masuta** (public; first push 2026-12-19). Commit identity is set locally to "Lynn Racelo" <273457173+lynn-linh@users.noreply.github.com> (never a real email). `docs/PRD.md` is public: no bylines or personal names in it.
- Not yet: Vercel preview (`masuta.vercel.app`), connected by Lynn in the Vercel dashboard. **Ask Lynn before creating or changing anything on GitHub or Vercel.**
- **M1 gray-box run: built on branch `m1-gray-box` (2026-12-21), not yet pushed.** All 5 steps + usucha playable with plain token shapes, pointer and keyboard; pure scoring tested with synthetic and recorded traces; Playwright keyboard runs at phone and desktop. Still open: playtest with 3–5 people on phone and desktop, then tune `tuning.ts`.
- **Decided with Lynn (2026-12-21):** the three temperature bands are confirmed as listed in the PRD; the gray box stays plain token shapes until M2; **the player picks the barista** (on the choose screen; placeholders "Barista 1–3" until the M2 art).

## Commands
| Command | What it does |
| --- | --- |
| `npm run dev` | Dev server on http://localhost:5180 (also on the LAN, for testing on a real phone) |
| `npm test` | Vitest: input recorder, resampling, flags, layout math, run state, scoring (synthetic + recorded traces) |
| `npm run test:e2e` | Playwright: seeded full runs by keyboard (matcha + usucha) at phone and desktop sizes, and `?step` for every step |
| `RECORD=1 npx playwright test record --project=desktop` | Re-records the fixture traces in `tests/traces/` |
| `npm run build` | Typecheck + production build to `dist/` |
| `npm run tokens` | Regenerates `src/styles/tokens.css` from `../portfolio-prototype/_source/tokens.json` (override with `PORTFOLIO_TOKENS=`). The output is committed |

## Where things live
| Path | What it is |
| --- | --- |
| `src/main.ts` | Boot: fonts, CSS, flags, theme, frame, router |
| `src/flags.ts` | Dev flags: `?static`, `?step=<screen>`, `?seed=42`, `?drink=hojicha-hot`, `?replay=<trace in tests/traces>`, `?night` / `?day`, `?relaxed`, `?debug` (hit areas, live scores, "Save traces" on results) |
| `src/app/router.ts` | Screen router with the Rise view transition (crossfade under reduced motion, none with `?static`) |
| `src/app/screens/` | `title.ts` (gray-box stall), `stub.ts` (placeholders), `inputLab.ts` (M0 input check, `?debug` or `?step=input-lab`) |
| `src/game/input.ts` | `TraceRecorder` (pure), `strokes`, `presses`, `resample` (60 Hz), `attachInput` (Pointer Events + keys, coalesced samples) |
| `src/game/tuning.ts` | Every threshold and target. Scoring constants go here, never inline. `tune(STEP, relaxed)` merges Relaxed overrides |
| `src/game/run.ts` | Run state: drink, steps in order, results, retries, badges and tiers (pure) |
| `src/game/scoring.ts` | One pure simulation per step (`siftSim`, `waterSim`, `whiskSim`, `pourSim`, `swirlSim`): trace in, state + 0–100 scores out. Scenes draw from the same simulation, so what players see is what they score |
| `src/game/geometry.ts` | Where each step's pieces sit (logical px), shared by scenes and scoring |
| `src/game/scenes/` | One gray-box scene per step, plugged into `src/app/screens/step.ts` (the shared step frame) |
| `src/content/tips.ts` | One tip per measure, picked from the weakest |
| `src/game/loop.ts`, `rng.ts`, `canvas.ts` | Fixed-step loop (pauses when hidden), seeded RNG, art-resolution canvas + `token()` |
| `src/ui/frame.ts` | Layout: game is always **390 logical px wide**, scaled to the device. Desktop = 390×844 phone frame on the forest band + side panel; tablet ≤ 600 px wide; phone = full screen, logical height varies |
| `src/styles/` | `tokens.css` (generated), `components.css` (copied from the portfolio: Button, dialogue, `.lr-forest`), `base.css` (layout, Rise), `screens.css` |
| `art/raw/` | Raw AI art (gitignored). Processed sprites go in `assets/sprites/` from M2 |
| `tests/` | Vitest specs (`*.test.ts`), fixture traces (`traces/`), Playwright (`e2e/`) |

## Coordinates
- Logical px: 390 across, every device. `frame.toLogical(clientX, clientY)` converts.
- Art px: logical / 3 (130 across). Canvases draw at art resolution and scale up with `image-rendering: pixelated`. Snap positions to whole art px.
- Traces store logical px and ms since the step started; scoring always reads `resample()`d points.

## Design rules (from the portfolio's design system; it's the source of truth)
- Tokens only (`var(--moss)` etc.); never hard-code a color that exists as a token. Canvas art reads tokens with `token("moss")` so Day/Night follow. Exception: the desktop phone bezel is fixed bark `#1f1a17`.
- Every text/fill pair passes 4.5:1 in both themes. `moss` is not for text (use `moss-ink`); `persimmon` only at display sizes in Day. On forest fills use `on-forest`.
- Type: Cormorant Garamond 600 (title, big moments) · JetBrains Mono (UI, dialogue, numbers) · Instrument Sans (fact-card reading). Sentence case. Fonts are self-hosted via `@fontsource` (no Google Fonts request).
- One primary button per screen. `shadow-pixel` (hard, never blurred) on pixel pieces. Sparkles only on interaction.
- Touch targets ≥ 44×44 logical px; no step needs two fingers. Every step gets a keyboard version (PRD: Accessibility).

## Pixel-art rules
- Original art only, inspired by (never copied from) MapleStory: chibi proportions, dark 1-art-px `ink` outline, 2–3 tone cel shading + one highlight, light from the upper left, hard drop shadow 1 art px down-right.
- Gradients (thermometer, ombre pour, foam) use ordered (Bayer) dithering, not soft blends.
- Sprite animation 8–12 fps; movement tweens at 60 fps snapped to the art grid.
- AI art is JPEG on a magenta key: the M2 cleanup script needs a loose key match (JPEG fringes), downscale to the art grid, palette snap, then hand touch-up.

## Copy rules
- Never "assessment", "test results", "diagnosis" or anything clinical. Say "practice" and "self-check". No health claims beyond "linked to" / "studies suggest".
- Every fact card has a source link and Lynn's approval before launch. Use Lynn's exact wording when she gives copy; flag any change.

## How to work with Lynn
- Alignment matters: measure in the browser (`getBoundingClientRect`) rather than eyeballing screenshots.
- For open design questions, build a small comparison page rather than guessing.
- Each milestone on its own branch with a Vercel preview (once the repo exists).
- The Claude desktop Browser pane only renders while shown: view transitions and rAF stall while it's hidden (take a screenshot to force a frame).

## Open questions (from the PRD)
- None blocking M1. The barista art (M2) needs names for the three placeholder baristas.
