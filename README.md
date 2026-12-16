# Esethu Woodworks — The Living Blueprint

Training-first V1 for the 100 Websites Challenge. This project is a static React site; it has no backend and sends no enquiry data until a visitor opens WhatsApp.

**Public site:** [esethu-woodworks on GitHub Pages](https://frankd-ux.github.io/esethu-woodworks/)

## Local review

Requires Node.js 20.19+ or 22.12+.

```sh
npm ci
npm run dev -- --host 127.0.0.1
```

Use the local URL printed by Vite. For a production preview:

```sh
npm run build
npm run preview -- --host 127.0.0.1
```

The five sheets use hash routes (`#/`, `#/training`, `#/design-studio`, `#/about`, `#/contact`). Vite builds relative asset URLs, so `dist/` can be served from the root or a GitHub Pages repository subpath without rewrite rules. The [Pages workflow](.github/workflows/pages.yml) builds and publishes `dist/` on pushes to `main`.

## Implementation

- `src/main.tsx`, `pages.tsx`, and `components.tsx` define the shared frame, numbered navigation and five pages. `tokens.css` carries the supplied design tokens; `styles.css` layers responsive drafting layouts on top. Fonts are self-hosted via Fontsource.
- `src/Blueprint.tsx` contains the cabinet and workshop line drawings. GSAP and ScrollTrigger progressively draw the hero; reduced-motion visitors see the complete drawing immediately. The workshop figure is explicitly labelled as an illustration.
- `src/studio/model.ts` defines the dimension-to-parts contract and pure assembly clock. Each part has an ID, dimensions, surface, and exact assembled and exploded positions. The viewport evaluates transforms from elapsed time, so returning to the assembled pose does not depend on prior frames. To add a live concept, supply a new `FurnitureModel` and connect its dimension configuration to the existing scene and cycle.
- `src/studio/StudioConfigurator.tsx` lazy-loads the React Three Fiber scene once the wardrobe is visible. The scene uses demand rendering, stopping the autonomous clock while off-screen, while the document is hidden, or when reduced motion is requested. React Three Fiber owns and disposes of the declarative geometries and materials. The supplied SVG views cover unavailable WebGL and the five planned concept categories.
- `src/content.ts` holds contact details, concept names and approved session data. An empty `trainingSessions` list offers a next-session enquiry. The training and furniture flows build URL-encoded messages for the business’s WhatsApp number.

## Tests and screenshots

```sh
npx playwright install chromium
npm run build
npm test
```

The suite serves the production build under a repository subpath. It checks responsive layout, browser errors and asset availability, automated WCAG rules, keyboard navigation, WhatsApp hand-off, the live wardrobe and fallback, and exact model poses over repeated cycles. `npm run screenshots` refreshes the review images in `review/` using a 1440 × 1024 desktop viewport and a 390 × 844 mobile viewport.

## Content awaiting approval

- Authentic founder, workshop and learner photos with permission to publish, plus captions and image descriptions.
- Confirmed training dates, venue details, daily schedule, and the five-day format; any equipment, participation or booking requirements the business wants published.
- Approved founder biography details and custom furniture project examples, if available. The studio currently shows illustrative concepts; only the wardrobe has live 3D configuration.
