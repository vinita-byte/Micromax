# MicroMax

**155 interactive UI examples across 10 categories, each with an editable prompt for your coding agent.**

Try a ripple, drag a bottom sheet, or see how a submit button changes while a request is in progress. Choose your accent color, adjust the prompt to fit your project, and copy it into your coding agent.

[**Try MicroMax**](https://micromax.vercel.app/) · [GitHub Pages mirror](https://vinita-byte.github.io/Micromax/) · [Browse prompts](library.json) · [Run locally](#run-locally)

[**Download the six-minute video demo**](https://raw.githubusercontent.com/vinita-byte/Micromax/main/docs/MicroMax-Demo.mp4) (MP4, 1080p, 86 MB) · Follow a heart animation from the gallery to a recipe card, then test failed saves, keyboard controls, and reduced motion.

![MicroMax gallery showing a heart burst, ripple effect and press-down button, with color, bookmark and copy controls](docs/micromax-gallery.png)

## From a demo to your own UI

1. Press **/** to search by name, number, or prompt text. Use **All categories** to narrow the library.
2. Try the interaction in its card. Select its title for a larger demo, suggested use cases, and Figma notes.
3. Open **Colors** to try an accent across the gallery. Use **View prompt → Color** to change one demo. The prompt includes your chosen hex value.
4. Edit the prompt to specify your component, framework, and accessibility requirements. Select **Copy prompt** and paste it into your coding agent.
5. Bookmark examples to find them again under **Saved** in the same browser.

### Example prompt for a ripple button

> Add a ripple to the primary button in my checkout form. Start it at the exact click or touch point, expand it to cover the button, and fade it out over 400 ms. For keyboard activation, start at the center. Use #7651FF as the accent color. Keep the existing focus ring and submit behavior. When reduced motion is enabled, use a brief color change instead.

## Explore the library

| Numbers | Category | Examples |
| --- | --- | --- |
| 001–020 | Buttons, toggles and actions | Heart burst, elastic toggle, hold to confirm |
| 021–040 | Scrolling, overscroll and navigation | Pull to refresh, reading progress, tab indicator |
| 041–056 | Gestures, drag and drop | Swipe to archive, reorder, pinch to zoom |
| 057–074 | Forms, inputs and validation | Floating label, password meter, one-time code |
| 075–092 | Loading, progress and system status | Skeleton shimmer, typing dots, sync status |
| 093–106 | Hover, cursor and pointer states | Spotlight glow, delayed tooltip, resize handle |
| 107–120 | Modals, cards, accordions and transitions | Card flip, drawer, command palette |
| 121–132 | Delight, milestones and gamification | Confetti, streak flame, goal ring |
| 133–144 | Haptics, sound and multimodal feedback | Tap feedback, notification chime, directional cue |
| 145–155 | Data visualization, media and real-time feeds | Chart crosshair, playhead, presence avatars |

## Run locally

Use Node.js 22.12 or newer and npm. The GitHub Actions workflow runs on Node.js 24.

```sh
git clone https://github.com/vinita-byte/Micromax.git
cd Micromax
npm ci
npm test
npm start
```

Open [localhost:3000](http://localhost:3000). Set `PORT` to change the port. Restart the server after changing source files. No database or AI API key is needed.

## How the demos work

MicroMax uses HTML, CSS, and vanilla JavaScript. The Node.js server renders the catalog and detail pages. A static build uses the same renderer. The browser initializes demos as they approach the viewport.

- **Accessibility.** The gallery supports keyboard navigation and reduced motion. Many gesture demos also include buttons. Check generated code with your own accessibility requirements before shipping.
- **Privacy.** Bookmarks and requested settings stay in the browser. The footer lets visitors opt in to remembering the gallery color. The app includes no advertising or analytics scripts.
- **Device feedback.** Sound effects start after the visitor enables sound. Haptics depend on device support. Voice meters request microphone access on activation and process levels locally. The editable captions use sample text.
- **Sample state.** Camera capture, server responses, rewards, media playback, and live presence are simulations. Connect production components to your own APIs and test failure states.

## Deploy to Vercel

The [Vercel configuration](vercel.json) runs `npm run build` and serves the generated `dist/` directory as a static site. The local Node server is only for development and standalone Node hosting. On Vercel, the build uses the project production domain for canonical links and the sitemap. Set `SITE_URL` to override it with a custom HTTPS domain.

## Deploy to GitHub Pages

1. In [Settings → Pages](https://github.com/vinita-byte/Micromax/settings/pages), choose **GitHub Actions** as the publishing source.
2. Push to `main` or run [Publish MicroMax](https://github.com/vinita-byte/Micromax/actions/workflows/pages.yml) manually.
3. Open the deployment URL from the successful workflow run.

The workflow runs the tests, reads the Pages URL, builds static HTML, and publishes `dist/`. To generate the same files locally for this repository, run the following command.

```sh
SITE_URL=https://vinita-byte.github.io/Micromax/ npm run build
```

For a different domain or repository path, set `SITE_URL` to the full public base URL. For a Node deployment at the domain root, use `npm ci --omit=dev` and `npm start` with `SITE_URL` set to the public origin.

### Search and discovery

The homepage, 10 category pages, and 155 interaction pages include HTML content, canonical links, and structured data. The personal Saved page is excluded from the sitemap and marked `noindex`.

The build publishes `sitemap.xml`, `robots.txt`, `llms.txt`, and `LLMs.txt`. Search engines check the domain root for `robots.txt`. A GitHub project site can publish only under its repository path. Use a custom domain or the account's root Pages site to manage domain-wide crawler rules.

## Project files

| File | Purpose |
| --- | --- |
| [library.json](library.json) | Names, prompts, categories, use cases, Figma notes, and references |
| [public/demos.js](public/demos.js) | Interactive examples keyed by number |
| [public/app.js](public/app.js) | Search, bookmarks, customization, and policy dialogs |
| [public/style.css](public/style.css) and [public/demo.css](public/demo.css) | Layout, themes, and motion |
| [local.js](local.js), [render.js](render.js), and [build.js](build.js) | Node server, static pages, and discovery files |
| [test.js](test.js) | Catalog, metadata, link, and subpath checks |

## Credits

Built by **[Vinita Mathreja · What the Web](https://whattheweb.co.in/)**. Icons by [Lucide](https://lucide.dev/). Inter and Manrope are served locally through [Fontsource](https://fontsource.org/).
