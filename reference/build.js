// SPDX-License-Identifier: Apache-2.0
// SPDX-FileCopyrightText: The Form 31 Authors

// Writes the reference site to site/: its page, and the styles and fonts that
// the page shows.
import { cpSync, mkdirSync, rmSync } from "node:fs";

const root = new URL("../", import.meta.url);
const site = new URL("site/", root);
rmSync(site, { recursive: true, force: true });
mkdirSync(site);
for (const file of ["index.html", "reference.css", "reference.js"]) cpSync(new URL(`reference/${file}`, root), new URL(file, site));
for (const folder of ["styles", "fonts"]) cpSync(new URL(folder, root), new URL(folder, site), { recursive: true });
