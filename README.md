# Qite-Web

The website for [Qite](https://qite.rishisingh.in), a macOS menu-bar app that asks before Cmd+Q quits an app. This repository also serves the app's update feed (`appcast.xml`) and hosts its downloads under Releases.

## Files

- `index.html`, `icon.png`: the page, including the privacy section at `#privacy`
- `appcast.xml`: the Sparkle update feed
- `CNAME`: the custom domain for GitHub Pages
- `.nojekyll`: serves the files as they are

## Hosting

- Settings → Pages → Deploy from branch → `main` / `/ (root)`, with **Enforce HTTPS** on.
- DNS: `CNAME qite → rishi-singh26.github.io`.

The app has `https://qite.rishisingh.in/appcast.xml` built in. Keep that address working, or installed copies stop receiving updates.

## Publishing a release

1. Export the app with Developer ID, notarize and staple it, then zip or DMG it.
2. Create a GitHub Release here (tag `vX.Y`) and upload the archive.
3. Put the archive in an empty folder and run Sparkle's `generate_appcast`:

   ```sh
   generate_appcast --download-url-prefix https://github.com/rishi-singh26/Qite-Web/releases/download/<tag>/ <folder>
   ```

4. Copy the resulting `appcast.xml` over the one in this repository, commit and push to `main`.

Never commit the Sparkle private key.
