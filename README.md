# Fallout themes

Two Fallout color themes for [T3 Code](https://t3.codes) on web and desktop, also packaged
as an Open VSX theme extension for VS Code-compatible editors:

| Theme | Id | Look |
| --- | --- | --- |
| Fallout TV: Vault 33 | `fallout-vault-33` | Vault-tec blue steel with Vault 33 gold |
| Fallout: Wasteland Pip-Boy | `fallout-wasteland` | Pip-Boy green phosphor on wasteland black |

Each theme is one JSON file in the T3 Code themes folder format (top-level `canvas` and
`accent`, palette derived by T3 Code, plus explicit `colors` overrides, a light `variants`
palette, and custom CSS).

## Install

T3 Code watches the themes folder and picks the file up by itself.

```sh
mkdir -p ~/.t3/userdata/themes
cp themes/fallout-vault-33/theme.json ~/.t3/userdata/themes/fallout-vault-33.json
cp themes/fallout-wasteland/theme.json ~/.t3/userdata/themes/fallout-wasteland.json
```

Then choose **Fallout TV: Vault 33** or **Fallout: Wasteland Pip-Boy** in
**Settings → Appearance**, or ask an agent in T3 Code to switch, e.g.
"switch to the fallout-wasteland theme". On Windows the folder is
`%USERPROFILE%\.t3\userdata\themes\`.

To go back, select any built-in theme (`t3-code`, `t3-chat`, `grove`, `ocean`, `ember`,
`iris`) or remove the copied file.

## Validate

```sh
npm run validate
```

`tools/validate.mjs` reimplements the checks the T3 Code server (0.1.11) applies before it
publishes a theme file. It is worth running before committing: **T3 Code silently drops a
file that breaks these rules.** It checks:

- theme id from the folder name: `^[a-z0-9][a-z0-9-]{0,47}$`, not `system`/`light`/`dark`,
  not a built-in or a legacy alias, not the mobile-only `t3-code`
- file size, JSON shape, `name` (≤48 chars), required `appearance`
- `canvas`/`accent` as `#rgb` or `#rrggbb`, 1–64 character color role names and values
- `variants` limited to `light` and `dark`
- `css` ≤100,000 characters, no `@import`, `image-set()`, `src()`, and `url()` only with
  `data:` or `#id`
- at least one palette source (`canvas`+`accent` or non-empty `colors`)
- optional background image beside the theme ≤16 MB, not a symlink

## Open VSX package

The theme search inside T3 Code queries the Open VSX marketplace
(`https://open-vsx.org/api/-/search?category=Themes`). A GitHub repository is not indexed by
it, so the repo also builds an Open VSX extension:

```
extension/                 VS Code theme extension (publisher wayjam, name fallout-themes)
  package.json             manifest; contributes.themes is generated
  README.md, LICENSE
tools/build-extension.mjs  T3 theme -> VS Code color themes (dark + light variants)
tools/package-extension.mjs  packages dist/wayjam.fallout-themes-<version>.vsix
```

```sh
npm run build        # writes extension/themes/*.json and the manifest entries
npm run package:vsix # runs vsce, writes dist/wayjam.fallout-themes-<version>.vsix
npm test             # validate + build + package
```

T3 Code imports a marketplace theme by reading `contributes.themes` and converting the VS
Code workbench colors back into a T3 palette. **Custom T3 CSS does not travel through a VS
Code theme**, so the marketplace version carries the palette only; copy the JSON files above
if you want the scanlines and CRT effects.

### CI and release

`.github/workflows/test.yaml` validates the T3 themes, generates the VS Code themes, and
packages the VSIX on every push and pull request.

`.github/workflows/release.yaml` (manual **Release** workflow) bumps
`extension/package.json`, commits, tags `vX.Y.Z`, creates a GitHub release, and dispatches
`publish.yaml`.

`.github/workflows/publish.yaml` runs on a published release or manually, verifies the tag
matches `extension/package.json`, packages the VSIX, and publishes with `ovsx`:

```sh
npx --yes ovsx publish dist/wayjam.fallout-themes-<version>.vsix -p "$OVSX_PAT"
```

One-time setup before the first release:

1. Create an <https://accounts.eclipse.org/user/register> account with the same GitHub
   account you use on open-vsx.org.
2. Log in to <https://open-vsx.org>, open your profile, and sign the Publisher Agreement.
3. Generate an access token at <https://open-vsx.org/user-settings/tokens>.
4. Create the namespace that matches `publisher` in `extension/package.json`:

   ```sh
   npx --yes ovsx create-namespace wayjam -p "$OVSX_PAT"
   ```

5. Add the token as the repository secret `OVSX_PAT` under **Settings → Secrets and
   variables → Actions**.
6. Run the **release** workflow; the published extension appears at
   <https://open-vsx.org/extension/wayjam/fallout-themes>.

Checking availability first: `https://open-vsx.org/api/wayjam` returns 404 until the
namespace exists, and both it and `wayjam.fallout-themes` currently return 404, so the id is
free.

## License

MIT. Theme names reference the Fallout franchise; no game assets are included.
