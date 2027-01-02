# Form 31 design system

The parts that every site of Form 31 is made from. It follows [brand/ui.md](https://github.com/getpumi/design/blob/main/brand/ui.md), the written description of the look, and the decisions that it names.

| Folder | What it holds |
|---|---|
| `styles/` | Colors, type, spacing and grounds as plain CSS, for any page |
| `components/` | The same parts as React components, in TypeScript, on [React Aria](https://react-aria.adobe.com/) |
| `fonts/` | The four fonts, with their licenses |
| `reference/` | The reference site: each part in the light and the dark theme, with when to use it. It is served at design.form31.dev |
| `pictures/` | The approved picture of each part, and the test that compares them |

## Use it on a site

A site names one commit of this repository in its `package.json`, and moves to a newer one in a pull request of its own:

```json
"dependencies": {
  "@form31/design-system": "github:form31/design-system#<commit>"
}
```

Then it loads `@form31/design-system/styles.css`, or copies `styles/` and `fonts/` side by side into the folder that it serves. A page uses the custom properties, such as `var(--form31-color-ink)`, and sets no color, font or corner of its own.

A page follows the person's theme. To set it, put `data-theme="light"` or `data-theme="dark"` on an element.

With React, the site also installs `react`, `react-dom` and `react-aria-components`, loads the same styles once, and takes the parts from `@form31/design-system/react`:

```tsx
import { Timetable } from "@form31/design-system/react";
```

They are published as TypeScript, which the site's own bundler compiles, such as Vite or esbuild. Links go through React Aria's `RouterProvider` when the site has one. Each prop is described in `components/`.

## Work on it

With Node.js 22 or newer:

```sh
npm ci
npm start                    # the reference site, at http://localhost:4731/
npm test                     # the colors and their contrast
npm run types                # the types of the React components
npx playwright install chromium
npm run pictures             # compares each part with its approved picture
npm run pictures:approve     # writes the pictures again, after a change you want
```

A merge to `main` deploys the reference site to design.form31.dev; `wrangler.jsonc` is its configuration.

The React components are compared with the pictures of the plain HTML, so the two cannot differ.

A pull request that changes a picture shows it before and after, and approving the pull request approves the picture.
