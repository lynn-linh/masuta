# masutā: PRD for an interactive fine-motor matcha game

Dec 15, 2026

## Overview

**masutā (マスター, Japanese for "master") is a short, cozy browser game where you make a matcha or hojicha step by step. Each step quietly measures a fine motor skill.** It rebuilds the April 2026 prototype "Matcha Master" (`early claude code outputs/matcha-assessment.html`) as a polished, mobile-first web app on Vercel, styled to match lynn-linh.github.io and linked from the portfolio's "Matcha tutorial game" card.

**Why now:** visitors to the portfolio keep opening the matcha card, and today it leads to a "Coming soon" page. Making it a playable piece turns the most-clicked card into a showcase of interaction design and motion.

### What carries over from the prototype

| Prototype step | What it measured | What changes |
| --- | --- | --- |
| Sift: tap 12 times | Tap rhythm (how even the gaps are) + taps completed | Becomes tap or shake the sifter, with powder piling into a visible mound |
| Pour: hold to fill 10 g powder, then 100 g water on a scale | How close to the target weight you stop | Replaced by the temperature meter (catch the water at the right temperature for your tea) |
| Whisk: 12 s of side-to-side strokes | Rhythm of reversals + stroke width | Becomes a traced zigzag (Z/W) with foam that builds as you go |
| Cup pour: hold to fill 85–100% | Stopping accuracy | Becomes the slow pour over milk, with the ombre layer and swirl |
| Results: "Fine Motor Skills Report" | Six scores | Becomes a calm results card with the drink you made |

### Goals

1. A portfolio piece that shows interaction design, motion and front-end craft in Lynn's forest style.
2. Teach real matcha technique: sift, right water temperature, zigzag whisk, slow pour.
3. A light fine motor self-check (rhythm, steadiness, reaction timing, precision) shown as friendly feedback.
4. Short learning moments: matcha production, L-theanine, regions of Japan, and buying mindfully during the shortage.
5. Plays well on phone (touch) and desktop (mouse or trackpad) from one codebase.

### Non-goals (v1)

- Not a clinical or diagnostic test. No health claims, no medical wording in the results. The fine motor checks are for fun in v1, and double as a proof of concept for possibly adding health insights later (still with no clinical claims).
- No accounts, leaderboards or saved data on a server.
- No native app store build. "Phone game" means a mobile web app that can be added to the home screen.
- No music or full sound design. Soft optional effects (whisk, pour, kettle) are in scope, with a toggle in Settings.

## Audience, platforms and distribution

The game is one responsive web app. Phones get it full screen. Desktop shows the same game inside a phone frame on a forest backdrop, so every visitor sees the "phone game" Lynn designed.

### Who plays

| Audience | What they need | Time they'll give |
| --- | --- | --- |
| Recruiters and hiring managers from the portfolio | See craft fast, finish without instructions, a clear way back to the portfolio | 1–3 min, often desktop |
| Classmates, peers, friends | Something fun to share; a drink result worth a screenshot | 3–6 min, often phone |
| Matcha fans | Real technique and facts they can trust | Full run + map puzzle |

### Platforms

| Context | Layout | Input |
| --- | --- | --- |
| Phone browser (iOS Safari, Android Chrome) | Full screen, portrait, safe-area aware; "Add to Home Screen" installs it as an app (web app manifest + icons) | Touch: tap, hold, drag, trace |
| Desktop browser (Chrome, Safari, Firefox, Edge) | Phone frame (about 390 × 844) centered on a forest band; side panel with the fact card and a "Back to portfolio" link | Mouse or trackpad: click, hold, drag. Keyboard alternatives for every step (see Accessibility) |
| Tablet | Full screen, game area capped at about 600 px wide and centered | Touch |

Input is built once on Pointer Events, so mouse, trackpad, pen and touch share the same code. Phone-only extras (shake to sift, haptic tick) are optional enhancements, never required to finish a step.

### Distribution

1. **Host:** a new public GitHub repo (for example `lynn-linh/masuta`) deployed on Vercel, with preview deploys on every pull request. The game stays on `masuta.vercel.app` for now; no custom domain in v1.
2. **Entry from the portfolio:** the "Matcha tutorial game" card on lynn-linh.github.io links to a short case study page in the portfolio instead of `coming-soon.html`. The case study page has a Play button that opens the game at `masuta.vercel.app`. The card keeps its tags (In progress · Just for fun · Health). The portfolio change goes through its own design-system workflow and Lynn's OK before pushing.
3. **Way back:** the game's title screen and results card both link back to `https://lynn-linh.github.io/#projects`.
4. **Link previews:** its own Open Graph image (the finished drink on the forest ground line) and meta description.

## Core experience: game flow

One run is a single latte: pick a drink, make it in five steps, then see the result. Usucha is a shorter side quest with three steps (see Usucha side quest). The map puzzle is a separate mode on the title screen. It also unlocks when you finish a run, so a run doesn't take longer.

### Screens in order

1. **Title:** the tea stall on a forest ground line. Buttons: Make a drink (primary) · Usucha side quest · Japan tea map · How to play · Settings. Link back to the portfolio. On the first visit, a one-time prompt asks °F or °C (°F is preselected).
2. **Choose your drink:** pick one of two lattes for the main run.
   - **Matcha:** everyday matcha, iced latte.
   - **Hojicha:** hojicha, hot latte.
   - The choice sets the target temperature in step 2 and the colors in steps 4–5. Other pairings (hot matcha latte, iced hojicha, and so on) can come after v1. Usucha is its own side quest.
3. **Step 1, Sift:** tap or shake the sifter to dust powder into the bowl.
4. **Step 2, Heat water:** catch the kettle at the right temperature on the ombre meter.
5. **Step 3, Whisk:** trace a zigzag (Z / W) until the foam forms.
6. **Step 4, Pour:** a slow, steady pour that forms the layers: matcha over iced milk, or steamed milk into hojicha.
7. **Step 5, Swirl:** stir in circles to blend it into a creamy drink, or skip it to keep the layers for a photo.
8. **Results:** your drink, five skill badges, one fact you learned, and Share · Make another · Usucha side quest · Japan tea map · Back to portfolio.

### Usucha side quest

A shorter, calmer quest for ceremonial matcha, drunk straight from the bowl. It has three steps, and the step indicator shows three leaves: Sift, Heat water, Whisk. There's no pour or swirl. Instead, the whisk step ends with a gentle swirl of the foam (see Step 3), which gives the Steadiness badge. Results show four badges: Rhythm, Timing, Precision and Steadiness. Open it from the title screen or the results card.

### Between steps

- A **fact card** slides up after each step (about 3 s, or tap to dismiss). It connects to that step, like L-theanine after the water step. The full list is in the Learn layer section.
- A **step indicator** (five pixel leaves, or three for the usucha side quest) fills in as you go.
- Each step has a single short instruction line, plus a ghost hand that shows the motion once. After 4 s with no input, the ghost repeats.
- **No fail state.** Every step finishes, and a rough attempt only gives a lower badge and a gentle tip. Each step can be retried once from the results card.

## Step mechanics

Each step copies the real motion and measures one or two skills. Every threshold below is a starting value, kept in one tuning file (`src/game/tuning.ts`) so it can change after playtests.

### Step 1 · Sift (tap or shake)

Real technique: pushing or tapping matcha through a fine sieve breaks up clumps so it whisks smoothly.

- **Motion:** tap the sifter's rim, or drag the sifter in short back-and-forth shakes. Each tap or shake releases a puff of powder. On phones, a physical shake also works through DeviceMotion, but only after the player turns it on (iOS asks for permission).
- **Goal:** fill the powder mound to the target line (2 g for usucha, 3 g for lattes) with an even rhythm. The sifter drifts slowly, so the player keeps it over the bowl.
- **Feedback:** powder particles fall and pile into a pixel mound. Tapping too fast (more than about 6 per second) drops clumps, shown as darker lumps that will need more whisking in step 3.
- **Measures:** *rhythm*, from how even the gaps between taps are (coefficient of variation, as in the prototype). *Aim*, as the share of powder that lands in the bowl.

### Step 2 · Heat and pour water (reaction-time meter)

Real technique: water that's too hot makes matcha bitter. Ceremonial matcha is usually made with water between about 158 and 176 °F (70–80 °C). Hojicha is roasted, so it can take hotter water.

- **2a, Catch the temperature:** a needle rises and falls on a vertical ombre thermometer (cool sky at the bottom to persimmon at the top). The target band glows for the tea you picked. Tap Pour, or press Space, to catch it. The needle moves a little faster on each cycle, up to a cap. Up to 3 catches; the best one counts.
- **2b, Pour to the line:** hold to pour from the kettle into the bowl and let go at the fill line (about 70 ml for usucha, about 30–40 ml for lattes). The stream thins as you near the line, like a real kettle.
- **Measures:** *timing*, as how many milliseconds early or late you tapped compared with the moment the needle crossed the center of the band. *Precision*, as how far from the fill line you stopped.

**Starting target bands.** °F is the default. Players can switch to °C in the first-visit prompt or in Settings at any time:

| Tea and drink | Target band | Center |
| --- | --- | --- |
| Matcha (everyday matcha, iced latte) | 170–180 °F (77–82 °C) | 176 °F |
| Hojicha (hojicha, hot latte) | 185–194 °F (85–90 °C) | 190 °F |
| Usucha side quest (ceremonial matcha, straight) | 167–176 °F (75–80 °C) | 172 °F |

### Step 3 · Whisk (zigzag trace)

Real technique: whisk quickly back and forth in a W or M (zigzag) shape, mostly from the wrist, until fine foam forms, then slow down and lift the whisk out from the center.

- **Motion:** drag a pixel chasen (bamboo whisk) in a zigzag (Z or W) across the bowl. A faint guide path shows the shape the first time. On desktop this is a mouse drag (hold and move) or a trackpad click-drag; on phones, one finger.
- **Foam meter:** fills when strokes are brisk, even and inside the bowl. Circular stirring or slow strokes barely fill it, which teaches that zigzag beats circles. Clumps left from step 1 need a few extra strokes.
- **Finish:** when the meter is full, a prompt says "Slow down and lift from the center." Hold for 1 s near the center, then let go.
- **Usucha foam swirl (side quest only):** before the lift, the player draws a few slow, small circles on the surface to smooth the foam and pop the big bubbles. Even, steady circles leave a fine, glossy foam. This gives the side quest its *steadiness* score: how much the speed and radius of the circles wobble.
- **Measures:** *rhythm*, how even the direction changes are. *Range*, how steady the stroke width is. *Control*, the share of the path that stays inside the bowl. Target pace is about 2–4 direction changes per second, so it stays playable on a phone.

### Step 4 · Slow pour (ombre moment)

Real technique: for an iced latte, pour the whisked tea slowly over cold milk and ice, so it floats on top before mixing. For a hot latte, pour the steamed milk slowly into the whisked tea, so a soft foam cap forms on top.

- **Motion:** hold to pour. How far you drag sets the pour speed: drag further for a faster pour, ease back to slow it. Matcha: tilt the bowl over a tall glass of iced milk. Hojicha: tilt a milk pitcher over a mug of whisked hojicha.
- **Goal:** keep the stream in the "slow" band for about 3 seconds. Matcha: a steady pour builds a clean ombre from deep green down to cream. Hojicha: a steady pour gives a roasted-brown drink with an even cream foam cap. A fast or jerky pour clouds the layers or flattens the foam.
- **Visual:** the signature moment, shown in the Visual section. The matcha glass has ice; the hojicha mug has steam and a foam cap.
- **Measures:** *steadiness*, how much the pour speed wobbles (lower is better), plus time spent in the slow band.

### Step 5 · Swirl

- **Motion:** draw three circles in the glass. The ombre twists into a spiral, then turns into one creamy color.
- **Option:** "Keep the layers" skips the swirl so players can save the ombre for a screenshot. No penalty.
- **Measures:** *smoothness*, how round the circles are (how little the radius varies) and how steady the speed is.

### Results

| Badge | From | Tiers |
| --- | --- | --- |
| Rhythm | Sift gaps + whisk direction changes | Sprout · Leaf · Canopy |
| Timing | Temperature catch (ms) | Same tiers |
| Precision | Sift aim + pour-to-line + whisk control | Same tiers |
| Steadiness | Slow pour (usucha side quest: foam swirl) | Same tiers |
| Flow | Swirl | Same tiers, or "Kept the layers"; not shown for usucha |

- The drink is drawn from what the player did: lumps, foam density, the clarity of the ombre, and a warmer tint if the water ran too hot.
- A "See the numbers" drawer shows the raw values (ms, %, wobble) for curious players and for the case study.
- Personal bests stay in `localStorage` only. Copy says "practice" and "self-check," never "assessment," "test results" or anything that sounds diagnostic.

## Learn layer: facts and mindful matcha

Facts arrive in small cards tied to the step you just did. Each card has one idea in about 30 words or less, plus a source link. All facts live in `src/content/facts.json` with `id`, `step`, `topic`, `text`, `sourceUrl` and `checkedOn`, so they can be updated as the shortage news changes. Lynn approves every card before launch.

### Card topics by step

| After | Topic | Starter fact (to check and reword) |
| --- | --- | --- |
| Choose tea | What matcha is | Matcha is stone-milled *tencha*: leaves shaded for about 20–30 days before harvest, with stems and veins removed before milling. ([source](https://japanesetea.sg/japanese-tea-pedia/tencha/)) |
| Sift | Why sift | Matcha clumps easily, so sifting first gives a smooth, lump-free bowl. ([source](https://t2tea.com/en/au/how-to-brew/how-to-brew-matcha.html)) |
| Water | Temperature | Boiling water scorches matcha and makes it bitter; about 158–176 °F (70–80 °C) is the usual range. ([source](https://www.aol.com/lifestyle/5-essential-tips-perfecting-matcha-110900622.html)) |
| Water | L-theanine | Shading the plants raises L-theanine, an amino acid that gives matcha its savory umami and is linked to a calm, alert feeling alongside caffeine. ([source](https://ooika.squarespace.com/learn/l-theanine)) |
| Whisk | Zigzag | Whisk in a W or M shape, not circles, until fine foam forms. ([source](https://t2tea.com/en/au/how-to-brew/how-to-brew-matcha.html)) |
| Pour | Hojicha | Hojicha is roasted green tea: toasty and brown, and lower in caffeine than matcha. ([source](https://paperandtea.com/products/hojicha-powder-n-331)) |
| Results | Supply | Japan's green tea exports, matcha included, hit a record ¥72.1 billion in 2025. ([source](https://asianews.network/matcha-boom-still-simmering-but-record-high-exports-bring-japanese-tea-farmers-challenges/)) |

### Mindful matcha (one card per run, after results)

Matcha demand has outgrown supply. Japan's tea output fell to 75,100 tons in 2025, 25% less than 20 years before; many farmers are aging without successors, and a new field takes about five years to harvest ([source](https://asianews.network/matcha-boom-still-simmering-but-record-high-exports-bring-japanese-tea-farmers-challenges/)). The game shows one of these tips per run, rotating:

- Save ceremonial grade for drinking straight. Use everyday (culinary or latte) grade in milk drinks.
- Buy only what you'll use while it's fresh, instead of stocking up.
- Try hojicha or another tea some days.
- When you visit Japan's tea towns, follow any purchase limits shops set, and buy from local growers and shops.
- Sift so you can use less powder with no lumps.

### Things to watch out for (a How to play page, plus cards in context)

- Water that's too hot (bitter tea).
- Latte mixes with added sugar and milk powder; check that the ingredients say 100% tea. ([source](https://www.siftandsimmer.com/hojicha-101-a-beginners-guide))
- Matcha has caffeine, so think about timing late in the day.
- "Ceremonial grade" is a marketing label, not an official standard (to confirm before use).

**Copy rules:** no health claims beyond "linked to" or "studies suggest," no medical advice, and a short source link on every card.

## Japan tea map puzzle

The map puzzle is a two-round drag-and-drop mode that takes about 2–3 minutes. Players rebuild Japan from its eight regions, then pin the tea towns where matcha comes from. Open it from the title screen or the results card.

### Round 1 · Rebuild Japan (8 pieces)

- Pixel-art region pieces sit in a tray: Hokkaido, Tohoku, Kanto, Chubu, Kansai (Kinki), Chugoku, Shikoku, Kyushu (Okinawa comes with Kyushu as a small separate piece).
- Drag each piece onto a faint outline of Japan. A piece snaps in when it's within about 12 px of its spot and rotated correctly (pieces never rotate in v1). A wrong drop slides it back to the tray with a soft wobble.
- Each placed region flashes a one-line fact card. Tea regions get a tea fact; Hokkaido and Tohoku say the north is mostly too cold for tea, so it grows across the rest of Japan ([source](https://matcha-karu.com/en-es/blogs/the-green-tea-blog-everything-about-matcha-green-tea-and-tea-culture/the-best-tea-growing-regions-in-japan-origin-of-the-finest-matcha-teas)).
- On phones the tray scrolls sideways under the map, and placed pieces lock so a stray touch doesn't move them.

### Round 2 · Pin the tea towns

Drag tea-leaf pins onto the right prefecture. Each correct pin opens a fact card with a source.

| Pin | Prefecture · region | Starter fact (to check) |
| --- | --- | --- |
| Uji | Kyoto · Kansai | Seen as the birthplace of matcha; the shading method that makes tencha began here ([source](https://ooika.squarespace.com/learn/matcha-regions-japan)) |
| Nishio | Aichi · Chubu | A matcha specialist town; its tea fields are shaded on shelves, not by covering the bushes directly ([source](https://www.teaandcoffee.net/?p=36475)) |
| Kagoshima | Kagoshima · Kyushu | Japan's top tencha producer in 2022, with 1,392 tons ([source](https://www.maff.go.jp/e/policies/market/dento_syoku/menu/kagoshima_tea.html)) |
| Shizuoka | Shizuoka · Chubu | Known for sencha; some farms have switched most of their fields to tencha because of the boom ([source](https://asianews.network/matcha-boom-still-simmering-but-record-high-exports-bring-japanese-tea-farmers-challenges/)) |
| Yame | Fukuoka · Kyushu | Another well-known matcha area ([source](https://livejapan.com/en/article/a0001060/)); fact to add |
| Mie | Mie · Kansai | Another well-known matcha area ([source](https://livejapan.com/en/article/a0001060/)); fact to add |

### Getting more detailed with replays

v1 ships with 8 regions and 6 tea towns. Later, the map can get more detailed as players come back. For example, finishing the puzzle could unlock prefecture-level pieces for the tea regions, or more tea towns. Progress is saved in `localStorage`, like personal bests. The build script should keep prefecture shapes, not only the merged regions, so these later levels need no new map data.

### Map art and data

- Shapes come from public-domain Natural Earth admin-1 boundaries (or another openly licensed prefecture file; check the license). A build script merges prefectures into the 8 regions, simplifies them, and rasterizes each piece into pixel art at the game's scale with a dark outline and a hard drop shadow.
- Small islands are dropped or merged so every piece is big enough to grab (at least 44 × 44 px on screen).
- Snap targets and prefecture hit areas come from the same script, saved in `src/content/regions.json`.

### Scoring

The puzzle is untimed by default. The badge counts wrong drops, and an optional timer can be turned on. Finishing both rounds unlocks a "Tea map" stamp on the title screen.

## Visual and motion design

The game uses original pixel art in the cozy 2D side-scroller look of Lynn's avatar: chunky outlines, high-contrast hard shadows, and bright, saturated color. It uses the portfolio's tokens, type and motion so it reads as the same world as lynn-linh.github.io.

### Pixel-art style

- **Inspired by, never copied from, MapleStory:** chibi proportions (big head, small body), dark 1-pixel outlines, 2–3 tone cel shading with one bright highlight, and a warm light from the upper left. No MapleStory sprites, characters, monsters, UI frames, fonts, sounds or names.
- **High contrast:** every sprite has a dark `ink` outline and a hard drop shadow offset 1 art pixel down and right (the portfolio's `shadow-pixel`). Never blurred or soft shadows on pixel art.
- **Crisp pixels:** the scene is drawn at a low internal resolution (start at 3×, so about 130 × 281 art pixels in the phone frame) and scaled up with nearest-neighbor (`image-rendering: pixelated`). Positions snap to whole art pixels. UI text is drawn at full resolution on top, so it stays sharp and readable.
- **Smooth color in a pixel world:** gradients (the thermometer, the ombre pour, foam) use ordered dithering (a Bayer pattern) instead of soft blends, so they look smooth but still pixel-made.
- **Characters:** a small cast of chibi baristas (not pixel Lynn). v1 has two sprite baristas, each with a 4-frame idle blink: one with short brown hair and one with a black bob, both in round glasses and green aprons. The earlier latte, matcha and pour-over illustrations are style references. One barista guides each run and speaks in the portfolio's dialogue box with the blinking persimmon square.
- **Props:** chawan (tea bowl), chasen (bamboo whisk), chashaku (bamboo scoop), sifter, kettle, tall glass with ice, milk bottle, plus a mug and a milk pitcher for the hot hojicha latte. Backgrounds are layered parallax: tea fields on hills, a wooden stall, the portfolio's forest band and ground line, mushrooms and leaves from the Motifs set.

### Color

- **Base:** the portfolio tokens (`_source/tokens.json`), copied into the game's `tokens.css` by a small script, with Day and Night themes and the same theme toggle.
- **Tea palette (new, art only):** ceremonial matcha (vivid jade), latte matcha (duller olive), hojicha (roasted brown), milk cream, ice blue (close to `sky`), steam white. Each gets 3 shading steps plus an outline color.
- Text and controls keep the portfolio's contrast rule: every text and fill pair passes 4.5:1 in both themes.
- **Night theme:** the same stall in the evening, with paper lanterns, the `butter` crescent and fireflies.

### Type

Cormorant Garamond 600 for the title and big moments, JetBrains Mono for interface, dialogue and numbers, and Instrument Sans for fact-card text. Sentence case everywhere.

### Motion

- **Screen changes:** the portfolio's "Rise" transition (the next screen slides up like a sheet, 640 ms, `cubic-bezier(.2,.7,.2,1)`), using the View Transitions API where supported and a plain fade elsewhere.
- **Sprite animation:** frame-by-frame at 8–12 fps (steam, whisk tines, Lynn's idle blink); movement tweens at 60 fps but snaps to the art pixel grid.
- **Signature moments (spend the polish here):** powder snowing through the sifter and piling into a mound; the thermometer needle with a squash-and-stretch "catch"; foam bubbles multiplying as you whisk; the ombre cloud blooming down through the milk; the swirl spiraling into cream.
- **Juice, used lightly:** a 2-frame squash on taps, small leaf-particle bursts on a good result, a short screen shake only on the temperature catch. Sparkles only on interaction (portfolio rule).
- **Reduced motion:** no shake or parallax, crossfades instead of Rise, fewer particles. The needle still moves, since the step needs it, but slower in Relaxed mode.
- **Cursor:** on desktop, the portfolio's leaf cursor trail on the title screen only; it turns off during steps so it never gets in the way of tracing.

## Scoring, feedback and accessibility

Every step reports a 0–100 score from pure functions, so the scoring can be tested and tuned without the art. Badges and tips are friendly words on top of those numbers.

### Scoring rules

- Each skill score is 0–100. Tiers: Sprout (0–49), Leaf (50–79), Canopy (80–100).
- Inputs are recorded as traces: a timestamp and position for every pointer sample, tap and release. Scoring reads the trace, so one replay file reproduces any run (useful for tests and for showing real numbers in the case study).
- Phones and desktops sample pointers at different rates. Traces are resampled to 60 Hz before scoring, so a device doesn't change the score.
- **One tip per step,** chosen from the weakest measure, written as advice and not as a judgment. Examples: "Try a steadier beat, like a slow metronome." "Tap just before the needle reaches the glow." "Keep the whisk in the middle of the bowl."

### Accessibility

| Need | Support |
| --- | --- |
| Keyboard only | Every step has a keyboard version. Sift: Space to tap. Water: Space to catch, hold Space to pour. Whisk: press Left and Right in turn. Pour: hold Space and use Up and Down to set the speed. Swirl: arrow keys in a circle, or skip. Map: Tab to a piece, arrows to move, Enter to drop. |
| Screen readers | Instructions, step changes and results go to a polite live region. Buttons are real buttons, and the canvas is labeled with the current step and its state. |
| Tremor, limited dexterity, or just relaxing | **Relaxed mode** (a toggle on the title screen and on every step): wider target bands, a slower needle, a forgiving whisk path, and no timer. Results say "Relaxed mode" and don't compare with standard runs. |
| Color vision | The target band is also marked with notches and a label; tiers use icons as well as color. Checked with a color-blindness simulator. |
| Motion sensitivity | Honors `prefers-reduced-motion` (see Motion). |
| Handedness | Left-handed toggle mirrors the kettle, whisk and tray positions. |

### Settings

One Settings screen, opened from the title screen and from a small gear on every step: °F / °C, sound effects on or off, Relaxed mode, Day / Night theme, and left-handed mode. Settings are saved in `localStorage`.
| Touch targets | At least 44 × 44 px; no step needs two fingers. |

### Privacy

No accounts and no personal data. Personal bests stay in `localStorage`. Analytics use Umami Cloud's free plan: cookieless, so no consent banner, and no personal data. The game sends only custom events like "run started," "step finished," "run finished," "side quest finished" and "map finished." The portfolio's case study page uses the same Umami account, so the funnel runs from the portfolio to a finished run. Check Umami's current free-plan event limit before launch.


- **Game (masuta.vercel.app):** ID still to create in Umami. Its tag goes in the game's `index.html` with `data-domains="masuta.vercel.app"`.

## Technical architecture

The recommended stack is Vite, TypeScript and Canvas 2D with HTML/CSS overlays, deployed as a static site on Vercel. It needs no game engine and has few dependencies, so the build stays light, the animations stay smooth, and Claude Code can reason about every line.

### Stack

| Layer | Choice | Why |
| --- | --- | --- |
| Build | Vite + TypeScript (strict) | Fast dev server, static output Vercel serves as is |
| Scenes | One `<canvas>` per screen, Canvas 2D at low internal resolution, scaled up with nearest-neighbor | Crisp pixel art, cheap to draw; PixiJS (WebGL) only if profiling shows Canvas 2D can't keep 60 fps |
| UI | Plain HTML/CSS components (buttons, dialogue box, fact cards, phone frame) over the canvas | Accessible by default; reuses portfolio CSS patterns |
| Motion | CSS transitions, the Web Animations API, and the View Transitions API for screen changes | No animation library needed |
| Input | Pointer Events + keyboard, through one `input.ts` that records traces | Same code for mouse, trackpad, pen and touch |
| Art | AI-generated pixel sprites on a magenta key, cleaned up (background removed, scaled back to the art-pixel grid, palette-matched) by a script and touched up by hand, then exported as PNG sprite sheets + JSON | Frame data stays separate from code |
| Tests | Vitest (scoring, trace resampling), Playwright (full runs at phone and desktop sizes) | Scoring is the riskiest logic |
| Hosting | Vercel, preview deploy on every pull request | Lynn shares preview links for playtests |
| Analytics | Umami Cloud (free plan), one script tag plus custom events from `src/analytics.ts` | Cookieless; tracks the run funnel. Turned off on preview deploys and with `?debug` |

### Project structure

```text
masuta/
  CLAUDE.md                 # rules for Claude Code (tokens, Don't list, workflow)
  src/
    main.ts                 # boot, router, theme
    app/                    # screens: title, choose, step, results, map
    game/
      loop.ts               # fixed-step update, render at display rate
      input.ts              # pointer + keyboard, trace recorder
      scenes/               # sift.ts, water.ts, whisk.ts, pour.ts, swirl.ts
      scoring.ts            # pure functions: trace -> 0-100
      tuning.ts             # every threshold and target in one place
    map/                    # puzzle logic, snapping
    ui/                     # PhoneFrame, DialogueBox, FactCard, Badge, Button
    content/                # facts.json, tips.json, regions.json
    styles/tokens.css       # generated from the portfolio's tokens.json
  assets/sprites/           # PNG sheets + JSON
  scripts/                  # build-tokens.ts, build-map.ts
  tests/                    # vitest + playwright
```

### Dev flags (like the portfolio's `?static`)

- `?static`: no animation, final frames only (for Figma captures and screenshots).
- `?step=whisk`: jump straight to a step.
- `?seed=42`: fixed randomness for repeatable runs.
- `?replay=<file>`: play back a recorded trace.
- `?night` / `?day`, `?relaxed`, `?debug` (shows hit areas, fps and live scores).

### Performance budget

- 60 fps on an iPhone 12-class phone and a mid-range Android phone during the pour and whisk.
- JavaScript under 150 KB gzipped; first load under 1.5 MB including art and fonts.
- Lighthouse 90+ for performance and accessibility on mobile.
- The canvas pauses when the tab is hidden.

### Handoff to Claude Code

- Start a new repo with this PRD saved as `docs/PRD.md` and a `CLAUDE.md` that copies the portfolio's design-system rules (color, type, shape, motifs, Don't list) and adds the pixel-art rules above.
- Build in the milestone order below, with each milestone on its own branch and Vercel preview.
- Check with Lynn before anything that creates or changes something on GitHub or Vercel, the same as with the portfolio.

## Milestones, success measures and open questions

Build ugly first. A gray-box version of all five steps comes before any art, so the motions and scoring are playtested while they're still cheap to change.

### Milestones

| # | Milestone | Done when |
| --- | --- | --- |
| M0 | Setup | Repo, Vite + TS, Vercel preview live, tokens generated from the portfolio, phone frame on desktop, input recorder working on phone and desktop |
| M1 | Gray-box run | All 5 steps playable with plain shapes; scoring unit-tested with recorded traces; `?step`, `?seed`, `?debug` work. 3–5 people playtest on phone and desktop |
| M2 | Art + motion: title, sift, water, whisk | Pixel sprites, dithered thermometer, foam, Rise transitions; 60 fps on a phone |
| M3 | Pour, swirl, results | Ombre pour and swirl at full polish; results card drawn from the run; shareable drink image |
| M4 | Learn layer | Fact cards and mindful tips from `facts.json`, every card sourced and approved by Lynn |
| M5 | Map puzzle | Both rounds, keyboard support, region pieces built from map data |
| M6 | Launch | Accessibility pass, Relaxed mode, performance budget met, OG image, optional sound effects; portfolio case study page with a Play button (with Lynn's OK to push) |

### Success measures

- 5 first-time players finish a run without help, on both phone and desktop.
- A run takes 4–6 minutes; the map puzzle takes 2–3.
- Playtesters can name the right water temperature and the whisk shape afterward.
- 60 fps during whisk and pour on a mid-range phone; Lighthouse 90+.
- From Umami: the share of case study visitors who press Play, the share who start a run, and the share who finish.

### Open questions for Lynn

- [ ] **Name (decided):** masutā (マスター, "master"), a nod to the prototype "Matcha Master." Repo and URL use the plain-letter slug `masuta`. The portfolio card can keep "Matcha tutorial game" as its subtitle.
- [x] **Art source (decided):** AI-generated pixel sprites (in this folder), cleaned up for the game. Code draws liquids, dithered gradients and most particles.
	- [ ] See provided images in same folder 
- [x] **Guide character (decided):** several barista characters, not pixel Lynn. See the barista images in this folder.
	- [ ] Which barista guides which run: tied to the tea picked, random, or chosen by the player?
- [x] **Temperature units (decided):** °F by default, with a °C toggle in the first-visit prompt and in Settings.
	- [ ] Confirm the three target bands themselves.
- [x] **Drinks in v1 (decided):** matcha iced latte and hojicha hot latte in the main run; usucha (ceremonial, straight) as a side quest.
	- [x] Hojicha latte is hot.
	- [x] Usucha is a side quest with three leaves; its foam swirl gives Steadiness, and Flow isn't shown.
- [x] **Fine motor framing (decided):** for fun in v1, and a proof of concept for possibly adding health insights later (still no clinical claims).
- [x] **Sound (decided):** soft optional effects (whisk, pour, kettle), with a toggle in Settings.
- [x] **Analytics (decided):** Umami Cloud free plan, with custom events and a funnel. Vercel Web Analytics was ruled out because its free plan has no custom events.
- [x] **Domain (decided):** stay on `masuta.vercel.app` for now.
- [x] **Portfolio entry (decided):** a short case study page with a Play button.
- [x] **Map depth (decided):** 8 regions + 6 tea towns in v1, getting more detailed with replays (see the map section).
