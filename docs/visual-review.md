# Visual review

Review incomplete as of 2026-12-28, after 0.14.0. See [changes](../CHANGELOG.md) and [rationale](provenance.md) (passes 9–11).

## State

- `bun run check` passes after the last change.
- Full recapture after final CSS/script change (V14, 54 sets, 3483 pictures). Differences from V13: moving parts, intended Firefox large-list change, WebKit icon page captured before icons loaded in V13.
- Chromium, Firefox, and WebKit layouts match in standard, accessible, XP, and dark modes. Letter shapes, container fonts, and scroll bars differ.

## Reviewed

All = Chromium, Firefox, WebKit. Examples = 89 live docs demos. Desktop = 45 desktop/window views plus 33 menu/message box/window arrangement views.

| What | Engines | Note |
| --- | --- | --- |
| Examples: standard, accessible (4.5:1), Windows XP, dark scheme (Night) | all | 1012px wide, 100% |
| Examples: dark setting of the system, 125%, 200% | Chromium | |
| Examples: forced colors, light and dark | Chromium, Firefox | |
| Examples: 320px with touch | all | 360px with Roboto and Liberation Sans in Chromium |
| Desktop: standard, dark, XP | all | |
| Desktop: forced colors, light and dark | Chromium, Firefox | |
| Desktop: 390px with touch | Chromium | |
| Docs, all 33 topics, whole length | all | 1012px; 360px with touch in Chromium |
| Icons: all 205, at 32px and 16px | all | redrawn, 30 sign-in providers added |
| Boot screen, logon, sign-in, blue screen, screen savers | all | |
| Rest, hover, focus, pressed | per control | `inter.mjs`, `st.mjs` |
| Fields the browser filled in | all, imitated | real autofill only in Chromium |
| Open drop-down lists, search fields, selected text | all | |
| Dates: empty, filled, each part current, light and dark selection, 1x to 3x | all | |
| `native.css` against the classes, about 48 elements, seven settings | all | |
| Text rows of fields, 1x to 3x, six fonts | all | |
| Longer, unbreakable, and missing text in every example | Chromium in full | the others: see below |
| A scheme with a light selection | Chromium | |
| Print, pages without scripts, 404, tap highlight, sideways scrolling | | |
| Android: Chrome and GeckoView in an emulator | | in passes 9 and 10, not since |
| iOS and macOS: WebKit's own rules for them under the library | WebKit | an imitation, pass 10 |

## Not reviewed

1. **Real devices.** Safari on macOS and iOS, Chrome and Firefox on macOS, any browser on Windows, a real phone. `-webkit-text-size-adjust` on iOS is untested.
2. **Autofill in Firefox and Safari.** Imitated with the browsers' rules; no script can make either fill in a field.
3. **Android after pass 10.** Dates, filled-in fields, `win2k-fields`, `win2k-segmented`, `listview()`, and the startup screen changed since.
4. **`win2k-accurate` as a whole.** Only its topic and the pixel tests use it; no capture shows all examples.
5. **`prefers-contrast: more`.** Not captured. It sets three darker grays and title colors, like the accessible look.
6. **Combinations**: XP with dark, accessible with dark, touch with dark or XP, own schemes other than Night and the light selection.
7. **Full captures at 150%, 175%, 300%**, and at any scale but 100% in Firefox and WebKit. Two sheets of components at 125% and 150% are in the visual tests.
8. **Long, unbreakable, and missing text in Firefox and WebKit.** All were captured, before the last two fixes (startup name, list width), and compared in size; about a third were looked at, none with unbreakable words.
9. **Other languages.** Dates in other formats, long translated labels in real use, right-to-left (nothing in the docs promises it).
10. **Animations in motion.** Judged from stills.
11. **Older browsers** other than Chromium 125 and 150.
12. **Ladybird**: dropped on 2026-12-28. Its workarounds in `src/css/` stay.

## Seen and left

- Letter edges vary by engine (browser rendering).
- Firefox: its own shape of scroll bar and open list, no clear button in a search, wider spacing and a calendar icon in a date field without `win2k-datefield`, its own highlight where a policy blocks `data:` images.
- Safari draws the rows of a native `<select multiple>` itself.
- Filled-in drop-downs retain their colors after a scheme change.
- Oversized words overflow buttons, tabs, and group boxes. Spaces allow wrapping.
- All-empty table headers make a 4px row. Removed `height: 17px` fix because it exceeded button header height by 1px at 125% and 150%.
- A selected thumbnail without a name leaves a short dash below its frame.
- 303px wide with finger-sized buttons, Firefox cuts the title "Notes" without an ellipsis: it has 18px.

## How to continue

Marcel’s local cache (`~/.cache/win2kcss-review/`, 5.4 GB with emulator) holds the capture scripts and pictures outside this repository. Clearing it deletes them. Scripts use this repo’s Playwright against `_site/`. Never commit captures or anything measured from Windows.

1. Build. Captures read `_site/`, tests read `dist/`; never build during a capture.

   ```sh
   bun scripts/build.ts && bun scripts/site.ts
   ```

2. Capture everything before changing anything, about 35 to 55 minutes. `x.sh` gives Firefox a virtual display; without it Firefox opens windows on the desktop or hides its scroll bars.

   ```sh
   cd ~/.cache/win2kcss-review && ./x.sh bash full.sh V15 > full15.log 2>&1
   ```

3. Run both comparisons. `chg.py` finds changes since the last capture. `lay.py` finds cross-engine layout differences. Using only `chg.py` missed a Firefox fault for several rounds.

   ```sh
   python3 chg.py V14 V15 $(ls out/V15)
   python3 lay.py V15 std:ff std:wk acc:ffacc acc:wkacc xp:ffxp xp:wkxp night:ffnight night:wknight dl:ffdl dl:wkdl m:ffm m:wkm
   ```

   Always different: `progress-01`, `screens-00`, `-03`, `-05`, `display-marquee`, `-pipes`, `-saver`, `tasks-perf`, `saver`. The page's scroll bar makes `ff320` 17px narrower than `p320`. `mt` lacks the two `max` pictures: phones have no maximize button.

4. Inspect pictures. Sheet of selected pictures: `sel.py OUT DIR,DIR name,name`. Whole set: `packd.py DIR OUT`.

5. States the full capture lacks. Firefox runs with `./x.sh node`, WebKit with `./wk.sh`, which takes the script without `node`.

   | Script | Shows |
   | --- | --- |
   | `mut.mjs --kind=long\|word\|empty` | examples with other text |
   | `wrap.mjs`, `bare.mjs` | dates, with and without a button |
   | `af.mjs`, `afsel.mjs`, `real.mjs` | filled-in fields; `real.mjs` with real autofill |
   | `natcmp.mjs` | `native.css` against the classes |
   | `pick.mjs`, `pickf.mjs`, `sr.mjs` | open lists, search fields |
   | `st.mjs`, `inter.mjs` | hover, focus, pressed |
   | `base.mjs`, `trk.mjs` | text rows, columns of `win2k-fields` |
   | `misc.mjs`, `side.mjs` | print, no scripts, 404, sideways scrolling |
   | `ioscap.mjs`, `iosq.mjs` | Apple's rules under the library |
   | `emu.sh`, `boot.sh`, then `android.mjs`, `ademo.mjs`, `fenix.mjs` | Android |

6. Fix in `src/`, `site/`, or `scripts/`, never in `dist/` or `_site/`. Add a test that fails without the fix. Run `bun run test --update-snapshots=all`, look at the changed baselines, then run `bun run check`.

7. Recapture and compare after the last fix. The review is complete once the comparison finds nothing.

8. If the look changed: `./wk.sh readme-shots.mjs`, copy the pictures in `out/readme/` to `docs/screenshots/` and `site/social.png`; check the sizes in `README.md` against `bun scripts/sizes.ts`. Append to `docs/provenance.md` and update this page.

### Where to start

- Points 4 and 5 above are cheap: add `win2k-accurate` and `prefers-contrast` to `full.sh`.
- Point 8: `./x.sh node mut.mjs --kind=word --engine=firefox`, `./wk.sh mut.mjs --kind=word --engine=webkit`, the same for `long` and `empty`.
- Point 3: the emulator scripts, about 178 pictures.
- Point 1 needs a Mac, a Windows PC, or a phone.

### Traps

- Tests must poll for delayed WebKit selection paint.
- WebKit captures can precede lazy loading of docs icons.
- Pixel heights with snapped borders shift at 125% and 150%.
- Text replacement of `:autofill` also hits `:-webkit-autofill-strong-password`, which the CSS uses to detect Safari.
- Call something a limit of an engine only after reading its source: several "limits" turned out to be fixable.
