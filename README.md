# Esethu Woodworks — The Living Blueprint

[Live website](https://frankd-ux.github.io/esethu-woodworks/) · [Training](https://frankd-ux.github.io/esethu-woodworks/#/training) · [Design Studio](https://frankd-ux.github.io/esethu-woodworks/#/design-studio) · [Run locally](#run-locally)

**100 Websites Challenge** · Design direction, user experience and front-end development · React, TypeScript and Three.js

Esethu Mashobane teaches carpentry and builds custom furniture in Nelspruit, South Africa. How could one homepage speak to both audiences? I made the wardrobe come apart. A customer can judge its proportions, while a learner can see how the doors, shelves and panels fit together.

[![The homepage pairs a training invitation with an exploded wardrobe on a blue drafting grid.](review/phase-2/home-exploded.png)](https://frankd-ux.github.io/esethu-woodworks/)

## Why training comes first

Esethu’s TikTok posts put her work as a facilitator front and centre. I had only a few photos of finished commissions, so a furniture gallery would have told a narrow story. I built the homepage around what a visitor could learn to make.

“The future is yours to build” speaks to both the first piece of furniture and the independence a practical skill can offer. I gave **Explore Training** the filled button and **Design Studio** an outline. The difference makes the priority visible while keeping both routes one click away.

The next section breaks the process into **Learn, Practice, Build and Grow**. [Esethu’s story](https://frankd-ux.github.io/esethu-woodworks/#/about) traces her own journey from student to facilitator. I used her supplied portrait on the site and labelled the [workshop scene](docs/workshop-images.md) as an AI illustration to distinguish it from a photograph of an actual class.

## Why a blueprint, and why blue?

A finished piece of furniture hides many of the decisions that went into it. I chose the white lines and deep blue background of a traditional blueprint to bring those decisions back into view. I reserved warm timber tones for the workshop scene and the oak and walnut finishes, so changing a material in the Studio makes a visible difference.

| Colour | Where I used it | Why |
| --- | --- | --- |
| Navy `#071731` | Header, footer and outer frame | The darkest blue holds the pages together and gives the gold logo a clear backdrop. |
| Blueprint blue `#092C70` | Homepage hero and 3D preview | Pale panels, fine dimension lines and white lettering stay distinct as the model moves. |
| Paper `#F8FAFF` and ink `#0B2453` | Programme details, founder story and forms | Reversing the light and dark colours gives longer passages a quieter reading surface. |
| Cobalt `#2447D5` | Primary buttons on paper and selected furniture categories | The strongest blue identifies an action or shows which design is active. |
| Construction blue `#A8BCEB` | Corner marks and translucent rules | Faint guides suggest a drawing sheet without competing with the dimensions. |
| Gold `#F7D37C` | Keyboard focus on dark sections | A warm outline echoes the logo and makes the focused control easy to find against blue. |

Before the grid overlay, the contrast ratio is **12.5:1** for paper white on blueprint blue and **7.1:1** for white on cobalt. See the [colour tokens](src/tokens.css) and [page styles](src/styles.css).

I used **Space Grotesk** for headlines, **Manrope** for reading and forms, and **IBM Plex Mono** for measurements and figure labels. I kept section numbers on the drawing sheets but removed them from navigation so visitors can scan page names directly.

## From a moving wardrobe to six working models

The first prototype paired one interactive wardrobe with five flat drawings. Switching categories meant losing the ability to rotate a piece or take it apart. I extended the same 3D controls to TV units, cabinets, chests of drawers, desks and shelving.

| Assembled · Check the proportions | Exploded · Inspect the construction |
| --- | --- |
| ![Desk with two drawers and overall dimensions](review/phase-2/desk-assembled.png) | ![The same desk with its drawers, top and supports separated](review/phase-2/desk-exploded.png) |

**Try it in the [Design Studio](https://frankd-ux.github.io/esethu-woodworks/#/design-studio).** Select **Desks**, switch to **Exploded**, change the width from 1,350 to 1,600 mm and choose **Apply dimensions**. The desktop and drawer unit resize together. Switch back to **Assembled** to judge the proportions.

In the [desk model](src/studio/model.ts), the drawer unit occupies 31% of the width. A 1,600 mm desk allocates 496 mm to that unit while the panels stay the same thickness. The shared [Three.js renderer](src/studio/FurnitureScene.tsx) calculates each part’s position from elapsed time so repeated assembly cycles return to the same starting point.

The [homepage](src/studio/HeroWardrobe.tsx) shows a ten-second loop from a fixed viewpoint. In the [Studio](src/studio/StudioConfigurator.tsx), visitors control the camera and choose materials and finishes. Both use the same [preview component](src/studio/FurniturePreview.tsx), which loads 3D on demand and pauses it off-screen or in a hidden tab. Reduced motion starts with the furniture assembled. Without WebGL, visitors can switch between SVG views at default proportions and still request a quote.

## Why enquiries go through WhatsApp

A customer can explore a concept before a carpenter confirms the dimensions, materials and price. A learner may need to ask about fees or the next available session. I kept pricing open and gave each visitor a different WhatsApp draft.

- **Training** includes experience, session preference and questions.
- **Furniture** includes the concept, applied dimensions, material and finish.

Visitors review and send the message themselves. The site has no backend and takes no payments or bookings.

## Run locally

Use Node.js 22.12+ or 20.19+ on the 20.x line. GitHub Pages builds with Node.js 22.

```sh
npm ci
npm run dev -- --host 127.0.0.1
```

Open the URL printed by Vite. For a production preview, use the build and preview scripts.

```sh
npm run build
npm run preview -- --host 127.0.0.1
```

### Verification

```sh
npx playwright install chromium
npm run build
npm test
```

[Site tests](tests/site.spec.ts) cover the five routes at widths from 320 to 1920 px, asset loading, keyboard navigation, automated accessibility checks and WhatsApp enquiries. [Furniture tests](tests/furniture.spec.ts) check all six models, assembly paths, WebGL rendering, reduced motion and preview framing. Run `npm run screenshots` to refresh the [3D review images](review/phase-2/) and generate desktop and mobile page captures in the Playwright test output.

### Content and deployment

- [Page components](src/pages.tsx) contain the programme copy, FAQs and founder story. The proposed five-day format and daily schedule still need confirmation.
- [Content settings](src/content.ts) hold contact details, furniture categories and approved training sessions. An empty session list keeps **Next available session** open for enquiries.
- [Hash routing](src/main.tsx) and [relative asset paths](vite.config.ts) let all five pages load directly under the repository subpath. The [GitHub Pages workflow](.github/workflows/pages.yml) builds and publishes `dist/` on pushes to `main`.
