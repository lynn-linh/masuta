# Fixture traces

Traces recorded through the real game: Chromium mouse events → `attachInput` → `TraceRecorder` → the scene,
seeded (`?seed=42`), at the desktop frame size. Each file is one step's trace, the same JSON the game saves.

| File | Step | Motion |
| --- | --- | --- |
| `sift-taps.json` | Sift | Taps on a roughly even beat, plus one burst of fast shakes (drops clumps) |
| `whisk-zigzag.json` | Whisk | A wobbly zigzag at about 3 turns a second, then a hold at the center and a lift |
| `pour-slow.json` | Pour | Press and drag about 50 px: a slow, slightly drifting pour |
| `swirl-circles.json` | Swirl | Three slightly uneven circles |

The motion is scripted (with wobble) by `tests/e2e/record.spec.ts`, not drawn by a person. Re-record with:

```bash
RECORD=1 npx playwright test record --project=desktop
```

Real phone traces from playtests should replace or join these: play with `?debug`, then use **Save traces** in
the results drawer. Open any trace in the game with `?replay=<name>` (files here) or the file picker on the replay screen.
