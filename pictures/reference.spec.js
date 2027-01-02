// SPDX-License-Identifier: Apache-2.0
// SPDX-FileCopyrightText: The Form 31 Authors

import { expect, test } from "@playwright/test";

const examples = ["color", "grounds", "type", "status", "space", "bar", "buttons", "cards", "report", "timetable", "timeline", "table", "log"];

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
      await page.setViewportSize({ width: page.viewportSize().width, height: 2000 }); // room for a whole example, with the parts that stay in view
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

test("the names of a timetable's steps stay in view while the list scrolls", async ({ page }) => {
  await page.evaluate(() => {
    const rows = document.querySelector('[data-picture="timetable-light"] tbody');
    for (let i = 0; i < 40; i++) rows.append(rows.rows[1].cloneNode(true));
  });
  const names = page.locator('[data-picture="timetable-light"] thead');
  await page.locator('[data-picture="timetable-light"] tbody tr').nth(30).evaluate((row) => row.scrollIntoView({ block: "center" }));
  expect(await names.evaluate((head) => Math.round(head.getBoundingClientRect().top))).toBe(0);
  await expect(names.getByText("Review")).toBeInViewport();
});

test("a screen reader gets a timetable's rows, and the state of each step in words", async ({ page }) => {
  await expect(page.locator('[data-picture="timetable-light"]')).toMatchAriaSnapshot(`
    - table "Work":
      - rowgroup:
        - row "Time each step started Plan Code Review Checks Merge"
      - rowgroup:
        - row "Running"
        - row /Remove the old export job/
        - row /Stop duplicate refunds/:
          - rowheader /Failed 2 of 214 tests/
          - cell "10:43"
          - cell "Running since 11:01"
          - cell "Not started"
          - cell "Failed at 10:59"
          - cell "Not started"
        - row /Round tax per line/:
          - rowheader /Cancelled By you/
          - cell "10:55"
          - cell "Cancelled at 11:20"
  `);
});

test("a screen reader gets what failed and what runs in a timeline", async ({ page }) => {
  await expect(page.locator('[data-picture="timeline-light"]')).toMatchAriaSnapshot(`
    - table "What happened":
      - rowgroup:
        - row "Time Step By Cost"
      - rowgroup:
        - row "Plan 9 minutes"
      - rowgroup:
        - row "Checks 2 minutes"
        - row /Failed. 2 of 214 tests failed/
      - rowgroup:
        - row /Code, second try/
        - row /Running. Fixing the two failed tests/
  `);
});

test("a wrapped log fits, and the keyboard can scroll one that does not wrap", async ({ page }) => {
  const over = (log) => log.evaluate((one) => one.scrollWidth - one.clientWidth);
  const logs = page.locator('[data-picture="log-light"] .form31-log-text');
  expect(await over(logs.nth(0))).toBe(0);
  expect(await over(logs.nth(1))).toBeGreaterThan(0);
  await logs.nth(1).focus();
  await page.keyboard.press("ArrowRight");
  await expect.poll(() => logs.nth(1).evaluate((one) => one.scrollLeft)).toBeGreaterThan(0);
});

test("only the current match is filled, and none is yellow", async ({ page }) => {
  const match = page.locator('[data-picture="log-light"] mark');
  await expect(match.nth(0)).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
  await expect(match.nth(1)).toHaveCSS("background-color", "rgb(38, 50, 127)");
});

test("line numbers are not part of the text that a person copies", async ({ page }) => {
  const text = await page.locator('[data-picture="log-light"] .form31-log-text').nth(1).evaluate((one) => one.innerText);
  expect(text.trim()).toMatch(/^refund_test/);
});

test("controls for a log are at least 48 pixels high", async ({ page }) => {
  for (const part of await page.locator('[data-picture="log-light"] :is(.form31-field, .form31-check)').all()) {
    expect((await part.boundingBox()).height).toBeGreaterThanOrEqual(48);
  }
});

test("the rules inside a log reach across it", async ({ page }) => {
  const log = page.locator('[data-picture="log-light"] .form31-log').first();
  const width = await log.evaluate((element) => element.clientWidth);
  for (const part of await log.locator(".form31-log-batch, .form31-log-end").all()) {
    expect(await part.evaluate((element) => element.offsetWidth)).toBeGreaterThanOrEqual(width);
  }
});

test("the times in a timetable do not touch", async ({ page }) => {
  const touching = await page.locator(".form31-timetable tr").evaluateAll((rows) =>
    rows.flatMap((row) => {
      const boxes = [...row.querySelectorAll("th:not(:first-child), td")].map((cell) => {
        const texts = document.createTreeWalker(cell, NodeFilter.SHOW_TEXT, (node) =>
          node.parentElement.closest(".form31-hidden") ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT,
        );
        const range = document.createRange();
        const parts = [];
        while (texts.nextNode()) {
          range.selectNodeContents(texts.currentNode);
          parts.push(range.getBoundingClientRect());
        }
        return {
          top: cell.getBoundingClientRect().top,
          left: Math.min(...parts.map((part) => part.left)),
          right: Math.max(...parts.map((part) => part.right)),
        };
      });
      return boxes.slice(1).filter((box, i) => box.top === boxes[i].top && box.left < boxes[i].right + 4);
    }),
  );
  expect(touching).toHaveLength(0);
});

test("every character comes from this repository's fonts", async ({ page }) => {
  const session = await page.context().newCDPSession(page);
  await session.send("DOM.enable");
  await session.send("CSS.enable");
  const { root } = await session.send("DOM.getDocument");
  const { nodeIds } = await session.send("DOM.querySelectorAll", { nodeId: root.nodeId, selector: "body *" });
  const all = await Promise.all(nodeIds.map((nodeId) => session.send("CSS.getPlatformFontsForNode", { nodeId })));
  const others = all.flatMap(({ fonts }) => fonts).filter((font) => !font.isCustomFont);
  expect([...new Set(others.map((font) => font.familyName))]).toEqual([]);
});

test("a checkbox is drawn by these styles and works with the keyboard", async ({ page }) => {
  const box = page.locator('[data-picture="log-light"] .form31-check input');
  await expect(box).toHaveCSS("appearance", "none");
  await expect(box).toBeChecked();
  const tick = () => box.evaluate((element) => getComputedStyle(element, "::before").content);
  expect(await tick()).not.toBe("none");
  await box.focus();
  await page.keyboard.press("Space");
  await expect(box).not.toBeChecked();
  expect(await tick()).toBe("none");
});
