// SPDX-License-Identifier: Apache-2.0
// SPDX-FileCopyrightText: The Form 31 Authors

import { expect, test } from "@playwright/test";

const examples = ["color", "grounds", "type", "status", "space", "bar", "buttons", "cards", "report"];

test.beforeEach(async ({ page }) => {
  const elsewhere = [];
  page.on("request", (request) => {
    if (new URL(request.url()).hostname !== "localhost") elsewhere.push(request.url());
  });
  await page.goto("/");
  await page.locator("html[data-ready]").waitFor();
  await page.evaluate(() => document.fonts.ready);
  expect(elsewhere, "requests to another site").toEqual([]);
});

test("every example has a picture", async ({ page }) => {
  const shown = await page.locator("[data-picture]").evaluateAll((all) => all.map((one) => one.dataset.picture));
  expect(shown).toEqual(examples.flatMap((name) => [`${name}-light`, `${name}-dark`]));
});

for (const name of examples) {
  for (const theme of ["light", "dark"]) {
    test(`${name} in the ${theme} theme looks as approved`, async ({ page }) => {
      await expect(page.locator(`[data-picture="${name}-${theme}"]`)).toHaveScreenshot(`${name}-${theme}.png`, { scale: "device" });
    });
  }
}

test("the fonts load from this repository", async ({ page }) => {
  const loaded = await page.evaluate(() => [...document.fonts].filter((f) => f.status === "loaded").map((f) => f.family.replaceAll('"', "")));
  expect(new Set(loaded)).toEqual(new Set(["Besley", "Libre Franklin", "Courier Prime", "Fira Code"]));
});

test("a page follows the person's theme", async ({ page }) => {
  const ground = () => page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  await page.emulateMedia({ colorScheme: "light" });
  expect(await ground()).toBe("rgb(238, 242, 240)");
  await page.emulateMedia({ colorScheme: "dark" });
  expect(await ground()).toBe("rgb(16, 24, 21)");
});

test("canary keeps its light text in the dark theme", async ({ page }) => {
  const text = page.locator('[data-picture="grounds-dark"] .form31-canary .form31-muted');
  await expect(text).toHaveCSS("color", "rgb(76, 86, 83)");
});

test("the focus ring is white on steel", async ({ page }) => {
  const ring = page.locator('[data-picture="grounds-light"] .form31-steel a');
  await ring.focus();
  await expect(ring).toHaveCSS("outline-color", "rgb(255, 255, 255)");
});

test("a yellow card on steel has the carbon focus ring and the ink button", async ({ page }) => {
  const button = page.locator('[data-picture="bar-dark"] .form31-canary .form31-button-primary');
  await button.focus();
  await expect(button).toHaveCSS("outline-color", "rgb(38, 50, 127)");
  await expect(button).toHaveCSS("background-color", "rgb(21, 25, 26)");
});

test("the main button on steel is white with ink text in both themes", async ({ page }) => {
  for (const theme of ["light", "dark"]) {
    const button = page.locator(`[data-picture="bar-${theme}"] .form31-steel > .form31-button-primary`);
    await expect(button).toHaveCSS("background-color", "rgb(255, 255, 255)");
    await expect(button).toHaveCSS("color", "rgb(21, 25, 26)");
  }
});

test("every button is at least 48 pixels high", async ({ page }) => {
  const heights = await page.locator(".form31-button").evaluateAll((all) => all.map((one) => one.getBoundingClientRect().height));
  expect(heights.length).toBeGreaterThan(0);
  expect(Math.min(...heights)).toBeGreaterThanOrEqual(48);
});

test("only a card that waits has copies under it", async ({ page }) => {
  const cards = page.locator('[data-picture="cards-light"] .form31-card');
  await expect(cards.filter({ hasText: "Approved by" })).toHaveCSS("box-shadow", "none");
  for (const card of await page.locator('[data-picture="cards-light"] .form31-card-waiting').all()) {
    await expect(card).not.toHaveCSS("box-shadow", "none");
  }
});

test("nothing is wider than the screen", async ({ page }) => {
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
});
