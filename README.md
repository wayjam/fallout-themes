# Fallout themes

Two Fallout color themes for [T3 Code](https://t3.codes), for VS Code-compatible editors
through the Open VSX theme catalog, and for [Paseo](https://paseo.sh):

| Theme | Id | Look |
| --- | --- | --- |
| Fallout: Vault 33 | `fallout-vault-33` | Vault-tec blue steel with Vault 33 gold |
| Fallout: Wasteland Pip-Boy | `fallout-wasteland` | Pip-Boy green phosphor on wasteland black |

Each theme has a dark base and a light variant.

## Repository layout

```
source/<id>/palette.json    source of truth: neutral palette, no app-specific fields
source/<id>/effects.css     T3 Code custom CSS for this theme
targets/t3/<id>.json        generated T3 Code theme (palette + CSS)
targets/vscode/             Open VSX extension; themes/*.json are generated
targets/paseo/              Paseo plugin; index.client.tsx is generated, client/ is hand-written chrome
tools/                      validation and one builder per target
dist/                       packaged VSIX output
```

`palette.json` is platform-neutral: `name`, `appearance`, a flat map of 61 color roles
(including `canvas` and `accent`), and an optional `variants.light` palette. It is the only
hand-edited color source. `effects.css` is the only hand-edited CSS and is T3-specific.
A color change happens once in `palette.json`; every target is rebuilt from it.

Each target adds its own envelope: T3 Code gets the `version`/`canvas`/`accent`/`css`
fields it expects in `~/.t3/userdata/themes/<id>.json`, VS Code gets workbench keys and
token scopes, and Paseo gets `client.addTheme()` calls.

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
npm run build        # targets/t3/*.json + targets/vscode/themes/*.json + targets/paseo/index.client.tsx
npm run build:t3     # T3 Code themes only
npm run build:vscode # VS Code themes only
npm run build:paseo  # Paseo plugin only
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

An optional background image (`source/<id>/<id>.jpg`, `.png`, `.webp`, ≤16 MB, not a
symlink) is copied next to the generated T3 theme. CSS reaches it with
`var(--theme-background-image)`.

To change a theme, edit `source/<id>/palette.json` or `source/<id>/effects.css`, run
`npm run build`, and commit both the source and the regenerated `targets/t3` /
`targets/paseo/index.client.tsx` files. The Paseo window chrome in `targets/paseo/client/`
is hand-written and is not regenerated.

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

## Paseo plugin

Paseo themes are contributed by plugin code (`client.addTheme`), not by a theme file, so
this target is a plugin package:

```
targets/paseo/
  paseo-plugin.json             plugin manifest
  index.client.tsx              generated addTheme() calls, one per theme variant
  OVERVIEW.md, README.md, LICENSE
```

```sh
npm run build:paseo
paseo plugin install ./targets/paseo
```

The two themes appear under **Settings → Appearance** as `Fallout: Vault 33`,
`Fallout: Vault 33 Light`, `Fallout: Wasteland Pip-Boy`, and
`Fallout: Wasteland Pip-Boy Light`. Paseo expands the palette into its full token set, so
panels, menus, diffs, status colors, and the terminal follow the theme. On desktop and web
the plugin also adds window chrome, gated by a CSS style query so it applies only while one
of these themes is selected: Wasteland gets the Pip-Boy terminal (scanlines, chamfered
plates, a RobCo caption), Vault 33 gets riveted bulkheads and brass trim. The iOS and
Android apps get the colors only. The chrome lives in `targets/paseo/client/` and is
hand-written; `index.client.tsx` is the generated part. Plugins are trusted, unsandboxed
code and must be enabled on the daemon.

## CI and release

`.github/workflows/test.yaml` validates the palettes, builds all three targets, checks the
committed T3 themes and Paseo plugin are current, and packages the VSIX on every push and
pull request.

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
