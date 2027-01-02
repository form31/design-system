// SPDX-License-Identifier: Apache-2.0
// SPDX-FileCopyrightText: The Form 31 Authors

import { defineConfig } from "@playwright/test";

const port = 4732;

export default defineConfig({
  testDir: "pictures",
  // One set of approved pictures for every computer: the fonts and the browser
  // come with the repository's pinned packages.
  snapshotPathTemplate: "pictures/approved/{arg}-{projectName}{ext}",
  forbidOnly: true,
  // Two computers draw the edges of some letters a little differently: 157
  // pixels at most between a cloud thread and CI on 2027-01-01.
  expect: { toHaveScreenshot: { maxDiffPixels: 250 } },
  use: {
    baseURL: `http://localhost:${port}`,
    // At twice the size and without hinting, text has the same width on both.
    // Without LCD text, neither colors the edges of letters.
    deviceScaleFactor: 2,
    launchOptions: { args: ["--font-render-hinting=none", "--disable-lcd-text"] },
  },
  webServer: {
    command: "npm start",
    env: { PORT: String(port) },
    url: `http://localhost:${port}/`,
  },
  projects: [
    { name: "desktop", use: { viewport: { width: 1280, height: 900 } } },
    { name: "phone", use: { viewport: { width: 390, height: 844 } } },
  ],
});
