# MicroMax

A searchable collection of 155 interactive examples from What the Web. Each card has its original prompt, an editor, a copy action, a color override and a bookmark. Each title opens an indexable detail page with usage and Figma notes.

## Run

Use Node.js 22.12+ or Node.js 24 and npm.

```sh
npm ci
npm test
npm start
```

The server listens on port 3000 by default. Set `PORT` to change it. Restart after editing source files. No build step or database is required.

## GitHub Pages

Set the Pages publishing source to **GitHub Actions** in the repository settings. Push to `main` or run **Publish MicroMax** in Actions. The workflow tests the app, takes the deployment URL from GitHub, generates static HTML and uploads only the contents of `dist/`.

To preview a static build at the domain root, run `npm run build` and serve `dist/` on port 4173. To build for a project path, set `SITE_URL` to the full site URL including the repository name. Every page has its own directory and a canonical URL ending in a slash.

Project sites publish discovery files under the repository path. Search engines consult the domain root for robots.txt. To control that file, use a dedicated custom domain or manage the account's root Pages site. Submit the project sitemap directly when using a shared domain.

## Node deployment

Run `npm ci --omit=dev` and `npm start` on a public Node host. Set `SITE_URL` to the public HTTPS origin, with no path. This controls canonical URLs, structured data, the sitemap and crawler files. The request host is used for local testing when `SITE_URL` is unset. Serve from the root of the domain.

The public catalog, categories, and interaction pages use server-rendered HTML. The server exposes `/robots.txt`, `/sitemap.xml`, `/llms.txt` and `/LLMs.txt`. The personal saved view is marked noindex. Allow anonymous GET requests through the hosting provider and CDN. Submit the deployed sitemap to search engines as needed. Crawl permissions do not guarantee indexing.

Before publication, review the policy text in `public/app.js` against the deployment's logging, storage, and legal requirements. The app includes no tracking scripts or advertising. The footer opens consent controls for optional color persistence. Requested bookmarks and functional settings are stored in the browser.

## Demos

These are local interaction examples. Network, authentication, billing, rewards, notification delivery, multi-user activity and media playback use sample state. Camera feedback simulates capture. Voice meters request microphone access only when activated and process levels in the browser. The mic surge example types sample captions, which can be edited. It does not transcribe speech. Sound effects use Web Audio after enabling sound. Haptics depend on browser and device vibration support. Test production integrations separately.

## Files

- `library.json` contains the names, prompts, references and categories.
- `server.js` renders pages and discovery files. `wave.js` draws the masthead graphic.
- `public/app.js` handles gallery controls, persistence and policy dialogs.
- `public/demos.js` contains the examples, keyed by their original numbers.
- `test.js` verifies catalog completeness, links and metadata.
- Inter and Manrope are locally served from Fontsource. Icons come from Lucide. See the packages for their licenses.
