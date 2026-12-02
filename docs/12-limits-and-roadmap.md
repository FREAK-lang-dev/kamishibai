# Limits and roadmap

## Limits in 0.3

- **Many tabs and delayed cues use Hyakki.** The plain rift loop serves one connection at a time. See [Serving it](06-serving-it.md).
- **Broadcast and reconnect state live in one server process.** Route reconnecting tabs back to that process if you serve the same show from multiple workers. See [Forms and live cues](14-live-features.md).
- **State is words, ints, bools and word lists.** Hold ids for anything bigger.
- **Komas and handlers are names**, dispatched by your stage (or the pressed `press_stage`), because V3.5 has no task values.
- **Every event is a round trip.** A bound input sends one small frame per keystroke.
- **Travel starts the scene fresh.** A reconnect can keep the current scene for up to 30 seconds.
- `scene_query` turns `+` into spaces; captures and queries keep `%XX` escapes as sent.

## Roadmap

- **1.x on V4:** komas and handlers as real task values (no stage, no kenzoku arm), shapes as state.
- **Later, with a FREAK wasm target:** komas running in the browser (**kaze**) and pages that start on the server and move to the browser (**musubi**), with the same koma code and the same patch format.
