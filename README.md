# Qite-Web

The website for [Qite](https://qite.rishisingh.in), a macOS menu-bar app that asks before Cmd+Q quits an app. This repository also serves the app's update feed (`appcast.xml`) and hosts its downloads under Releases.

## Files

The website is plain HTML, CSS and JavaScript, with no build step. The HTML files are the source. A page's address comes from where its file is, so the pages stay in the root. The header and footer are repeated in all five pages, so change them in all five.

- `index.html`: the home page
- `release.html`: every version of the app, with its notes, signature and download. It is filled in from `appcast.xml`, so a new release needs no change here
- `privacy-policy.html`, `terms-of-service.html`: the Privacy Policy and Terms of Service. The app links to both by these exact names, so keep them
- `404.html`: the "Page not found" page. Its paths start with `/` on purpose, because it can be shown at any depth
- `assets/`: everything the pages load
  - `css/style.css`: the stylesheet for all pages
  - `js/site.js`: everything interactive on the home page, and the phone menu
  - `js/release.js`: reads `appcast.xml` for the releases page and the "Try for Free" buttons, and shows the signature after a download
  - `fonts/`: Open Runde (page text outside Safari) and Inter, self-hosted. Keep both license files
  - `img/`: `icons/` for the app icon in each color, `mac/` for the MacBook frames, `screens/` for the app's windows, `wall/` for the wallpapers, and `share.png` for link previews
- `sitemap.xml`, `robots.txt`: the pages for search engines, and the line that points to them. Add any new page to the sitemap
- `appcast.xml`: the Sparkle update feed. The website reads it too
- `CNAME`: the custom domain for GitHub Pages
- `.nojekyll`: serves the files as they are

To preview the site, run `python3 -m http.server 8000` in this folder and open <http://localhost:8000>. This server does not handle addresses without `.html`, or show the 404 page the way GitHub Pages does.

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

The website shows the new version as soon as the updated `appcast.xml` is live. "Try for Free" then downloads it, unless it is in a Sparkle channel such as `beta`.

`release.html` holds the public signing key, in two places. It must match `SUPublicEDKey` in the app's `Info.plist`, so change both places if the key ever changes.

Never commit the Sparkle private key.
