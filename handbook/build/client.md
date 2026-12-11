# The app (client)

The page you click is a React 19 app in `client/`, built with Vite and styled with Tailwind 4 and plain CSS. It shows what the server works out and sends back what you type. The heavy math stays on the server, so the app is mostly layout plus a layer of small display functions.

## The folders

| Folder | What's in it | How it's checked |
|---|---|---|
| `src/api/` | The only place the app talks to the server: one `api()` function for requests, and a hook per page's data (TanStack Query). | Tests, mutation-tested |
| `src/lib/` | Display logic as plain functions: formatting numbers, countdowns, chart scales, the wording of a line, the order of tabs. | Tests worked out by hand, mutation-tested |
| `src/looks/` | Canvas drawing only: the Ren theme's moonlit sky. | Checked by eye, on screenshots |
| `src/components/` | Pieces shared by pages: the rail, character tabs, the world switch, charts, editors. | Tests of what's shown and clicked |
| `src/pages/` | One file per tab (Home, Bosses, the Gear pages, the Quanah pages…). Mostly layout. | Tests of what's shown and clicked |
| `src/styles/themes.css` | Every theme's colors, fonts and corner sizes. | Screenshots |

## Talking to the server

Every request goes to `/api/…` on the same address as the page. `src/api/client.ts` sends it, turns a failed answer into an error carrying the server's message, and says "Couldn't reach MikuTracker's server" when nothing answers at all.

**Response types come from the server's own code.** `src/api/types.ts` imports them type-only:

```ts
export type { CharacterList, CharacterView } from "../../../server/src/services/characters";
```

A type-only import adds no server code to the page. But if the server changes what it sends, the app stops type-checking until it's updated, so the two can't drift apart.

**Input rules come from `@miku/shared`.** The same zod rules the server uses describe what each form may send.

**Caching and reloads** are TanStack Query's. Each kind of data has a key (`["characters", 45]`, `["hexa", 12]`), and saving one thing marks what depends on it as stale. For example, saving the Stats sheet reloads the gear pages, since their stat values follow it.

## An address per tab

The app uses react-router. Every tab has its own address, so reloading keeps you where you were and the browser's Back button works:

- `/`, `/bosses`, `/pitched`, `/checklist`, `/symbols`, `/hexa`, `/familiars`, `/stats`
- `/gear`, `/gear/flames`, `/gear/starforce`, `/gear/potential`, `/gear/upgrades`
- `/exp-table`, `/themes`
- Event mode: `/event/quanah/` followed by `progress`, `gear`, `hexa`, `rates` or `settings`, and `/event/themes`

Any address under `/event` swaps the rail for event mode. An unknown address goes to Home (or, under `/event`, to Quanah's Progress). In production, the server answers every address that isn't an API or a file with the app's page, which then shows the right tab.

## Themes

Two themes, **Ren** (the default) and **Pochacco**. Components never name a color. Every color, font and corner size comes from a CSS variable in `client/src/styles/themes.css`, set per theme. Switching theme only switches which set of variables is in use.

- **Theme art** (background pictures) lives in the data folder, never in git. The server lists what's there; each theme's picture gets its own variable, so the Themes cards can preview each one.
- **Without art**, Ren draws its own sky on a canvas (`src/looks/RenSky.tsx`): a violet night with a blossom tree, a full moon and drifting petals. It holds still when the system asks for reduced motion. It reads Ren's colors from its own canvas, marked `data-theme="ren"`, so it never picks up the wrong theme mid-switch.
- **Event mode's boxes are solid.** Normal pages have see-through boxes over the theme's art. In event mode, the `event-mode` class on the app swaps in each theme's `--surface-solid` and `--surface-2-solid`, because the art behind made the busy Quanah pages hard to read.

See [Themes & settings](../features/themes.md) for what the Themes tab shows.

## What the browser remembers

Almost everything you type is saved on the server, so it holds across browsers and restarts. The browser's own storage is used only for small conveniences for whoever is looking:

| What | Where | Why there |
|---|---|---|
| The character picked on the Gear pages | `sessionStorage` | Moving between Gear pages keeps the same character, for this tab only. |
| Stats test mode, per character | `localStorage` | A "what if" sheet that is deliberately never saved on the server. It stays until you untick Testing. |

If storage is blocked (a private window, for example), the page still works; it just doesn't remember.

## Development and the built page

- **`npm run dev`** serves the page on http://127.0.0.1:4752 with live reload. Vite forwards `/api`, `/theme-art`, `/avatars`, `/boss-art` and `/item-icons` to the development server on 4751.
- **The production build** (`client/dist/`) is served by the server itself, on the same address as the API.
- **Fonts** come from Google Fonts (Inter, Shippori Mincho, Nunito, Fredoka). Apart from the app's own server, that's the only outside request the page makes. Avatars are downloaded by the server, so the page never contacts Nexon.

See [Running it](running.md) for the dev, QA and always-on copies.

## Tests

The app's tests (`client/test/`) run in a simulated browser (jsdom) against a **fake server** (`test/server.tsx`). The fake replaces `fetch`: each test lists what each address should answer, and every request is recorded so the test can check what the page sent.

- **`src/lib/` and `src/api/`** get tests worked out by hand and mutation testing at 100%.
- **Pages and components** get tests of what's shown and what happens on a click, not exact wording or class names.
- **Looks** (`src/looks/`, class names and styles) are checked on screenshots and by `npm run qa:check` in a real browser.

See [Testing](testing.md) for the whole picture.

---

*Build → [The API](api.md) · [Testing](testing.md) · Features → [Themes & settings](../features/themes.md)*
