# Blazor phrasebook

| Blazor | kamishibai |
|---|---|
| `Counter.razor` | `counter.koma` (see [.koma templates](08-koma-templates.md)), or `task counter(k: Koma) -> void { ... }` plus a line in your stage |
| `@page "/counter"` | `scene(show, "/counter", "counter")` |
| `@page "/pilots/{id}"` | `scene(show, "/pilots/:id", "pilot")` + `scene_param(k, "id")` |
| `NavigationManager.NavigateTo(url)` | `travel(k, url)` |
| `<NavLink href=...>` | `travel_link(k, path)` / `@travel="/path"` |
| `@if` / `@foreach` | `@if` / `@each` in a .koma |
| `<p>Count: @count</p>` | `el(k, "p")`, `ink(k, "Count: " + word_from_int(count))`, `shut(k)` |
| `private int count = 0;` | `pilot mut count = hold_int(k, "count", 0)` |
| `count++; ` (+ automatic re-render) | `count = stir_int(k, "count", count + 1)` |
| `@onclick="Increment"` | `cue(k, "click", "increment")` + `if cued(k, "increment") { ... }` |
| `@onkeydown` with a key check | `cue_key(k, "Enter", "add")` |
| `@bind="name"` | `bind(k, "name")` |
| `@bind` on a checkbox | `bind_check(k, "done")` |
| `<Gauge Unit="Shiranui" Start="40" />` | `panel(k, "gauge", "")`, `gift_word(k, "unit", "Shiranui")`, `gift_int(k, "start", 40)`, `shut(k)` |
| `[Parameter] public int Start { get; set; }` | `gifted_int(k, "start", 0)` |
| `@key="item.Id"` | `key(k, id)` right after `el` |
| `OnInitialized()` | `if debut(k) { ... }` |
| `Dispose()` | `if cued(k, "curtain") { ...; give back }` |
| `@((MarkupString)html)` | `ink_raw(k, html)` |
| `<PageTitle>` | `stage_title(k, title)` |
| `NavigationManager.Uri` query | `scene_query(k, "q")` |
| circuit | ito |
| `bUnit` | `ito_fake` + `fake_cue` / `fake_input` + `ito_html` |
| Blazor Server | what kamishibai is |
| an RCL / component library package | a kenzoku (akuma plugin) |
| Blazor WebAssembly / Auto | planned as "kaze" / "musubi" once FREAK has a wasm target |
