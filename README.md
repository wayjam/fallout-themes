# Fallout themes

Two Fallout color themes for [T3 Code](https://t3.codes), VS Code-compatible editors
(Open VSX), [Rex](https://www.superlogical.com/rex), [Ghostty](https://ghostty.org),
[Neovim](https://neovim.io), and [pi](https://pi.dev):

| Theme | Id | Look |
| --- | --- | --- |
| Fallout: Vault 33 | `fallout-vault-33` | Vault-tec blue steel with Vault 33 gold |
| Fallout: Wasteland Pip-Boy | `fallout-wasteland` | Pip-Boy green phosphor on wasteland black |

Each theme has a dark base and a light variant.

## Repository layout

```
source/<id>/palette.json    source of truth: neutral palette, no app-specific fields
source/<id>/effects.css     T3 Code custom CSS for this theme
targets/t3/<id>.json             generated T3 Code theme (palette + CSS)
targets/vscode/                  Open VSX extension; themes/*.json are generated
targets/rex/<variant>.theme      generated Rex terminal theme
targets/ghostty/<variant>        generated Ghostty terminal theme
targets/nvim/colors/<variant>.lua generated Neovim colorscheme
targets/pi/<variant>.json        generated pi coding agent theme
tools/                           validation and one builder per target
dist/                       packaged VSIX output
```

`palette.json` is platform-neutral: `name`, `appearance`, a flat map of 61 color roles
(including `canvas` and `accent`), and an optional `variants.light` palette. It is the only
hand-edited color source. `effects.css` is the only hand-edited CSS and is T3-specific.
A color change happens once in `palette.json`; every target is rebuilt from it.

Each target adds its own envelope: T3 Code gets the `version`/`canvas`/`accent`/`css`
fields it expects in `~/.t3/userdata/themes/<id>.json`, VS Code gets workbench keys and
token scopes, and Rex gets a terminal palette.

## T3 Code

T3 Code watches the themes folder and picks the file up by itself.

```sh
npm run build
mkdir -p ~/.t3/userdata/themes
cp targets/t3/fallout-vault-33.json ~/.t3/userdata/themes/
cp targets/t3/fallout-wasteland.json ~/.t3/userdata/themes/
```

Then choose **Fallout: Vault 33** or **Fallout: Wasteland Pip-Boy** in
**Settings → Appearance**, or ask an agent in T3 Code to switch, e.g.
"switch to the fallout-wasteland theme". On Windows the folder is
`%USERPROFILE%\.t3\userdata\themes\`.

To go back, select any built-in theme (`t3-code`, `t3-chat`, `grove`, `ocean`, `ember`,
`iris`) or remove the copied file.

## Validate and build

```sh
npm run validate     # source schema + T3 Code rules + generated files are current
npm run build        # every target: t3, vscode, rex, ghostty, nvim, pi
npm run build:t3     # T3 Code themes only
npm run build:vscode # VS Code themes only
npm run build:rex    # Rex themes only
npm run build:ghostty # Ghostty themes only
npm run build:nvim   # Neovim colorschemes only
npm run build:pi     # pi themes only
npm run package:vsix # dist/wayjam.fallout-themes-<version>.vsix
npm test             # validate + build + package
```

`tools/validate.mjs` checks two layers:

- **Source**: folder id `^[a-z0-9][a-z0-9-]{0,47}$`, not `system`/`light`/`dark`, not a
  built-in or legacy alias, not the mobile-only `t3-code`; `name` (≤48 chars),
  `appearance`, hex color roles (1–64 character names, values, no `var()`), required
  `colors.canvas` and `colors.accent`, `variants` limited to `light` and `dark`,
  `effects.css` ≤100,000 characters with no `@import`, `image-set()`, `src()`, and
  `url()` only with `data:` or `#id`
- **Generated T3 file**: the rules the T3 Code server (0.1.11) applies before publishing a
  theme, plus a byte comparison against a fresh render of the source. It is worth running
  before committing: **T3 Code silently drops a file that breaks these rules.**
- **Generated Rex / Ghostty files**: only the listed keys and `palette = N=color` for
  ANSI 0-15, each once, plus a byte comparison against a fresh render.
- **Generated Neovim / pi files**: byte comparison against a fresh render; pi themes
  are also checked for `name`, `appearance`, and all 51 required color tokens.

An optional background image (`source/<id>/<id>.jpg`, `.png`, `.webp`, ≤16 MB, not a
symlink) is copied next to the generated T3 theme. CSS reaches it with
`var(--theme-background-image)`.

To change a theme, edit `source/<id>/palette.json` or `source/<id>/effects.css`, run
`npm run build`, and commit both the source and the regenerated target files.

## Open VSX package

The theme search inside T3 Code queries the Open VSX marketplace
(`https://open-vsx.org/api/-/search?category=Themes`). A GitHub repository is not indexed by
it, so the repo also builds an Open VSX extension:

```
targets/vscode/                 VS Code theme extension (publisher wayjam, name fallout-themes)
  package.json                  manifest; contributes.themes is generated
  README.md, LICENSE
  themes/                       generated VS Code color themes (dark + light)
tools/build-vscode.mjs          palette -> VS Code color themes
tools/package-vsix.mjs          packages dist/wayjam.fallout-themes-<version>.vsix
```

T3 Code imports a marketplace theme by reading `contributes.themes` and converting the VS
Code workbench colors back into a T3 palette. **Custom T3 CSS does not travel through a VS
Code theme**, so the marketplace version carries the palette only; copy the JSON files above
if you want the scanlines and CRT effects.

## Rex

Rex imports Ghostty-style `key = value` theme files; it has no CSS or plugin layer, so only
the terminal palette travels. The generator maps the 61 palette roles onto the theme keys
and derives the rest, which is why a palette change updates Rex without touching it:

| Rex key | Palette |
| --- | --- |
| `background`, `foreground` | `canvas`, `text` |
| `cursor-color`, `selection-background` | `terminalCursor`, `terminalSelection` |
| `cursor-text` | `canvas` |
| `selection-foreground` | `text` when it stays readable on the selection, else the scene's text color |
| ANSI 0 | `canvas` darkened toward black (dark palettes), or `textMuted` (light palettes) |
| ANSI 1, 2, 3 | `error`, `accent`, `warning` |
| ANSI 4, 5, 6 | fixed blue, magenta and cyan hues, deliberately outside the 61 roles |
| ANSI 7, 14 | `textMuted` |
| ANSI 8–13 | ANSI 1–6 shaded 20% toward black on dark palettes, toward white on light ones |
| ANSI 15 | `text` |

Rex has no roles for blue, magenta, cyan or ANSI brights, so those hues are the one color
source that does not live in `palette.json`; change them in `tools/lib/themes.mjs`. Rex draws its own window chrome (sidebar, tabs,
panes) from the palette; it cannot take T3's scanlines and CRT effects.

```sh
npm run build:rex
```

Then in Rex: **Settings → Themes → Import Theme** and pick
`targets/rex/<id>.theme` for dark mode and `targets/rex/<id>-light.theme` for light mode, and
turn on **Tint with theme** in **Interface → Appearance** to color the app chrome.

## Ghostty

Copy or symlink `targets/ghostty/*` into `~/.config/ghostty/themes/`:

```sh
npm run build:ghostty
mkdir -p ~/.config/ghostty/themes
cp targets/ghostty/* ~/.config/ghostty/themes/
```

Then set `theme` in `~/.config/ghostty/config`:

```ini
theme = light:fallout-wasteland-light,dark:fallout-wasteland
```

## Neovim

Copy `targets/nvim/colors/*.lua` into `~/.config/nvim/colors/` or add `targets/nvim` as
a plugin directory in your plugin manager, then run:

```vim
colorscheme fallout-wasteland
```

Light variants are `fallout-wasteland-light` and `fallout-vault-33-light`.

## pi

Copy or symlink `targets/pi/*.json` into `~/.pi/agent/themes/` (or `.pi/themes/` for a
project):

```sh
npm run build:pi
mkdir -p ~/.pi/agent/themes
cp targets/pi/*.json ~/.pi/agent/themes/
```

Then pick a theme via `/settings` in pi or set `~/.pi/agent/settings.json`:

```json
{
  "theme": "fallout-wasteland-light/fallout-wasteland"
}
```

## CI and release

`.github/workflows/test.yaml` validates the palettes, builds every target, checks the
committed T3 and Rex themes are current, and packages the VSIX on every push and pull request.

`.github/workflows/release.yaml` (manual **Release** workflow) bumps
`targets/vscode/package.json`, commits, tags `vX.Y.Z`, creates a GitHub release, and
dispatches `publish.yaml`.

`.github/workflows/publish.yaml` runs on a published release or manually, verifies the tag
matches `targets/vscode/package.json`, packages the VSIX, and publishes with `ovsx`:

```sh
npx --yes ovsx publish dist/wayjam.fallout-themes-<version>.vsix -p "$OVSX_PAT"
```

One-time setup before the first release:

1. Create an <https://accounts.eclipse.org/user/register> account with the same GitHub
   account you use on open-vsx.org.
2. Log in to <https://open-vsx.org>, open your profile, and sign the Publisher Agreement.
3. Generate an access token at <https://open-vsx.org/user-settings/tokens>.
4. Create the namespace that matches `publisher` in `targets/vscode/package.json`:

   ```sh
   npx --yes ovsx create-namespace wayjam -p "$OVSX_PAT"
   ```

5. Add the token as the repository secret `OVSX_PAT` under **Settings → Secrets and
   variables → Actions**.
6. Run the **release** workflow; the published extension appears at
   <https://open-vsx.org/extension/wayjam/fallout-themes>.

## License

MIT. Theme names reference the Fallout franchise; no game assets are included.
