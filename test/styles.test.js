// SPDX-License-Identifier: Apache-2.0
// SPDX-FileCopyrightText: The Form 31 Authors

import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { contrast, readColors } from "../checks/colors.js";

const styles = new URL("../styles/", import.meta.url);
const read = (name) => readFileSync(new URL(name, styles), "utf8");
const colors = readColors(read("tokens.css"));

// Every color of brand/ui.md in the design repository: light, then dark.
const decided = {
  page: ["#EEF2F0", "#101815"],
  sheet: ["#FFFFFF", "#1B2823"],
  ink: ["#15191A", "#EDF2EF"],
  "on-ink": ["#FFFFFF", "#101815"],
  muted: ["#4C5653", "#A8B5AF"],
  edge: ["#6F7C76", "#82928B"],
  line: ["#AEB9B4", "#43524B"],
  carbon: ["#26327F", "#AEBBFF"],
  passed: ["#1E6A3C", "#86D3A0"],
  failed: ["#A3201B", "#FF9E94"],
  accent: ["#1F362E", "#86D3A0"],
  steel: ["#1F362E", "#1F362E"],
  "on-steel": ["#FFFFFF", "#FFFFFF"],
  canary: ["#F7E36F", "#F7E36F"],
  "canary-edge": ["#8A7412", "#8A7412"],
  "copy-1": ["#FFFFFF", "#33433C"],
  "copy-2": ["#DCE9DA", "#26352F"],
};

test("the colors are the ones decided, and there are no others", () => {
  assert.deepEqual(colors, decided);
});

// The pairs in use: a color, what it is on, and the least contrast that
// WCAG 2 AA asks for, 4.5 for text and 3 for edges and marks.
const text = ["ink", "muted", "carbon", "passed", "failed"];
const pairs = [
  ...["page", "sheet"].flatMap((ground) => text.map((c) => [c, ground, 4.5])),
  ["on-ink", "ink", 4.5],
  ["on-ink", "carbon", 4.5],
  ["on-ink", "failed", 4.5],
  ["on-ink", "accent", 4.5],
  ["on-steel", "steel", 4.5],
  ["edge", "page", 3],
  ["edge", "sheet", 3],
  ["accent", "page", 3],
  ["accent", "sheet", 3],
];

for (const [theme, name] of [[0, "light"], [1, "dark"]]) {
  for (const [color, ground, least] of pairs) {
    test(`${color} on ${ground} is readable in the ${name} theme`, () => {
      const got = contrast(colors[color][theme], colors[ground][theme]);
      assert.ok(got >= least, `${got.toFixed(2)}:1 is less than ${least}:1`);
    });
  }
}

// A yellow card keeps the light colors in both themes.
for (const [color, least] of [...text.map((c) => [c, 4.5]), ["canary-edge", 3]]) {
  test(`${color} on canary is readable`, () => {
    const got = contrast(colors[color][0], colors.canary[0]);
    assert.ok(got >= least, `${got.toFixed(2)}:1 is less than ${least}:1`);
  });
}

test("only tokens.css holds a color value, and only a radio is round", () => {
  for (const name of readdirSync(styles)) {
    const css = read(name).replace(/\/\*[\s\S]*?\*\//g, "");
    // Every corner is square, and a radio is round (0792).
    assert.doesNotMatch(css.replaceAll("border-radius: 50%", ""), /border(-\w+)*-radius/, name);
    if (name === "tokens.css" || name === "fonts.css") continue;
    assert.doesNotMatch(css, /#[0-9a-f]{3,8}\b|\b(rgba?|hsla?|oklch|oklab)\(/i, name);
  }
});

test("the styles load nothing from another site, and every file is there", () => {
  for (const name of readdirSync(styles)) {
    for (const [, path] of read(name).matchAll(/(?:url\(|@import )"([^"]+)"/g)) {
      assert.doesNotMatch(path, /^(\w+:)?\/\//, name);
      assert.ok(existsSync(new URL(path, styles)), `${name} names ${path}`);
    }
  }
});

test("each font file has its license beside it", () => {
  for (const name of readdirSync(new URL("../fonts/", import.meta.url))) {
    if (!name.endsWith(".woff2")) continue;
    const family = name.replace(/-latin(-ext)?\.woff2$/, "");
    const license = readFileSync(new URL(`../fonts/${family}.LICENSE.txt`, import.meta.url), "utf8");
    assert.match(license, /SIL Open Font License, Version 1\.1/i);
  }
});
