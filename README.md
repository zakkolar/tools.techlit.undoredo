# Banner Shop: undo/redo practice

A game where kids run a banner shop for silly, impatient customers. Customers ask for formatting changes (bold, italic, underline, font, text color, background). They catch mistakes ("undo and try again!") and change their minds (undo, and sometimes redo). The History panel on the right shows the undo stack as it changes.

This game was developed with the use of Claude Code. See the [AI Disclosure](AI/AI.md) for more information.

## Where to change things

| What | File |
| --- | --- |
| Everything the shop owner and customers say: instructions, intros, banner text, names on the banners, requests, feedback | `src/i18n/en/dialogue.ts` |
| Interface text: buttons, history captions, tips | `src/i18n/en/ui.ts` |
| Color and font names (shown in the toolbar *and* said by customers) | `src/i18n/en/palette.ts` |
| Color values and font families | `src/data/palette.ts` |
| Default settings (time limit, chances, edits per banner...) | `src/game/config.ts` *and* `public/customize/undoredo.json` |
| Animation timings | `src/game/config.ts` |
| Font files and their licenses | `public/fonts/<font>/` |

## Links and settings
- Without anything after the `#`, the site shows the teacher overview (`src/components/teacher/`).
- `#play` starts a game with the defaults.
- Any settings start a game too, for example `#timeLimit=120&showPlayAgain=true`.

The settings, their defaults and what they do are in `public/customize/undoredo.json`. That file makes the form at [customize.techlit.tools](https://customize.techlit.tools) and the table on the teacher overview. `configFromHash` in `src/game/config.ts` reads them. To add a setting or change a default, edit both files; a test checks that they match.

The site's address is in `src/components/teacher/links.ts`, in the manifest's `preview_link`, and in the link preview tags in `index.html`.

For play-testing, `#undoChance=100&redoChance=100&pickyChance=0` makes customers change their mind after every edit except the last, always followed by a redo. `#pickyChance=100` makes every customer ask to start over.

The number of edits is the total a customer asks for. Edits they later ask to undo count too, including when a picky customer starts over. Customers never change their mind about the last edit, so a finished banner always has something on it.

With `redoEnabled=false`, customers never change their mind back after an undo. The Redo button still works, and customers still ask for a redo if a student undoes something by mistake.

## A round
The shop owner explains the game, and the clock starts when the student clicks Start. When time runs out, play stops right away and the owner says how many customers were helped (finished banners). With `timeLimit=0` there's no clock, and the game never ends.

### Adding a language
Copy `src/i18n/en/` to a new folder, for example `src/i18n/es/`, translate it, and register it in `src/i18n/index.ts`. Then call `setLocale('es')`. There is no language picker yet.

## Code layout
- `src/game/`: the game logic in plain TypeScript, with no Vue.
  - `ShopGame` runs the rounds, the clock and the customer state machine.
  - `RequestGenerator` makes up valid requests.
  - `mistakeFeedback` picks what the customer says about a wrong edit.
  - `HistoryStack` is the undo/redo stack.
  - `banner/`: the banner itself. `BannerState` is an immutable snapshot, formatted letter by letter. `computeEdit` works out what an edit does, and `BannerEditor` applies edits and records history.
- `src/components/`: the Vue UI. `GameScreen` puts the page together.
- `src/composables/`: connect things to Vue.
  - `useShopGame`: the game, its sounds, and the student's actions.
  - `useWallLayout`: measures the screen and keeps the things on the wall in place.
  - `useBannerSelection`: the text selected on the banner.
  - `useKeyboardShortcuts`: Ctrl/⌘ shortcuts.
- `src/layout/wallLayout.ts`: the math for where the sign, displays, toolbar and shelf go, with the sizes and gaps to tune.

## Commands
```sh
npm install
npm run dev         # dev server
npm test            # unit tests (vitest)
npm run type-check
npm run build
```

In dev builds, the game object is available as `window.__shop` for play-testing. For example, `__shop.apply(__shop.request.command)` does the current request.
