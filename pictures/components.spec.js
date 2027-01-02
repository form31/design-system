// SPDX-License-Identifier: Apache-2.0
// SPDX-FileCopyrightText: The Form 31 Authors

import { expect, test } from "@playwright/test";
import { build } from "esbuild";

// The React components, in the place of the reference site's plain HTML. They
// are compared with the same approved pictures, so the two cannot differ.
let script;
test.beforeAll(async () => {
  const made = await build({ entryPoints: ["pictures/examples.tsx"], bundle: true, write: false, format: "iife", jsx: "automatic", define: { "process.env.NODE_ENV": '"development"' } });
  script = made.outputFiles[0].text;
});

let problems;
test.beforeEach(async ({ page }) => {
  problems = [];
  page.on("pageerror", (error) => problems.push(String(error)));
  page.on("console", (message) => message.type() === "error" && problems.push(message.text()));
  await page.goto("/");
  await page.locator("html[data-ready]").waitFor();
  await page.addScriptTag({ content: script });
  await page.evaluate(() => document.fonts.ready);
});
test.afterEach(() => expect(problems).toEqual([]));

const show = async (page, name, picture = `${name}-light`) => {
  await page.evaluate(([name, picture]) => window.show(name, picture), [name, picture]);
  const place = page.locator(`[data-picture="${picture}"]`);
  await expect(place).not.toBeEmpty();
  return place;
};

for (const name of ["bar", "buttons", "status", "timetable", "timeline", "table"]) {
  for (const theme of ["light", "dark"]) {
    test(`${name} made with React looks as approved in the ${theme} theme`, async ({ page }) => {
    await page.setViewportSize({ width: page.viewportSize().width, height: 2000 }); // room for a whole example, with the parts that stay in view
      const place = await show(page, name, `${name}-${theme}`);
      await expect(place).toHaveScreenshot(`${name}-${theme}.png`, { scale: "device" });
    });
  }
}

for (const theme of ["light", "dark"]) {
  test(`log made with React looks as approved in the ${theme} theme`, async ({ page }) => {
    await page.setViewportSize({ width: page.viewportSize().width, height: 2000 }); // room for a whole example, with the parts that stay in view
    const place = await show(page, "log", `log-${theme}`);
    await place.getByLabel("Search").fill("FAIL");
    for (let i = 0; i < 2; i++) await place.getByLabel("Search").press("Enter");
    await place.getByLabel("Search").blur();
    await expect(place).toHaveScreenshot(`log-${theme}.png`, { scale: "device" });
  });
}

test("a screen reader gets the same from React as from the plain HTML", async ({ page }) => {
  for (const name of ["bar", "status", "timetable", "timeline", "table"]) {
    const plain = await page.locator(`[data-picture="${name}-light"]`).ariaSnapshot();
    const place = await show(page, name);
    expect(await place.ariaSnapshot()).toBe(plain);
  }
});

test("a column sorts one way and then the other", async ({ page }) => {
  const place = await show(page, "table");
  const column = place.getByRole("columnheader", { name: "Model" });
  const first = place.getByRole("rowheader").first();
  await expect(column).toHaveAttribute("aria-sort", "descending");
  await expect(first).toHaveText("GPT-6.2 Sol");
  await column.getByRole("button").click();
  await expect(column).toHaveAttribute("aria-sort", "ascending");
  await expect(first).toHaveText("Claude Opus 5.6");
  await column.getByRole("button").click();
  await expect(column).toHaveAttribute("aria-sort", "descending");
});

test("a search finds text as it is written, in any case, and steps around the log", async ({ page }) => {
  const place = await show(page, "growing", "log-light");
  const search = place.getByLabel("Search");
  const count = place.getByRole("status");
  const current = place.locator('mark[aria-current="true"]');
  await search.fill("found A.B (");
  await expect(count).toHaveText("4 matches");
  await expect(place.locator("mark")).toHaveText(Array(4).fill("Found a.b ("));
  await expect(current).toHaveCount(0);

  await place.getByRole("button", { name: "Next" }).click();
  await expect(count).toHaveText("1 of 4");
  await expect(current).toBeInViewport();
  await place.getByRole("button", { name: "Previous" }).click();
  await expect(count).toHaveText("4 of 4");
  await expect(current).toBeInViewport();
  await expect(place.getByRole("button", { name: "Next" }), "the controls stay in view").toBeInViewport();
  await search.press("Enter");
  await expect(count).toHaveText("1 of 4");
  await search.press("Shift+Enter");
  await expect(count).toHaveText("4 of 4");

  await search.fill("nothing like this");
  await expect(count).toHaveText("No matches");
  await expect(place.getByRole("button", { name: "Next" })).toBeDisabled();
  await search.press("Escape");
  await expect(search).toHaveValue("");
  await expect(count).toHaveText("");
});

test("the current match stays the same one when lines come before and after it", async ({ page }) => {
  const place = await show(page, "growing", "log-light");
  await place.getByLabel("Search").fill("Found");
  for (let i = 0; i < 2; i++) await place.getByLabel("Search").press("Enter");
  const line = place.locator('.form31-log-line:has(mark[aria-current="true"])');
  await expect(line).toHaveAttribute("data-line", "51");
  await page.evaluate(() => window.addLines());
  await expect(place.getByRole("status")).toHaveText("2 of 8");
  await page.evaluate(() => window.addEarlier());
  await expect(place.getByRole("status")).toHaveText("6 of 12");
  await expect(line).toHaveAttribute("data-line", "51");
});

test("a running log is followed until the person scrolls up, and again from its end", async ({ page }) => {
  const place = await show(page, "growing", "log-light");
  const end = place.getByText("New lines appear here");
  await expect(end).toBeInViewport();
  await page.evaluate(() => window.addLines());
  await expect(place.getByText("line 120", { exact: true })).toBeVisible();
  await expect(end).toBeInViewport();

  await page.mouse.move(200, 400);
  await page.mouse.wheel(0, -600);
  await expect(end).not.toBeInViewport();
  const at = await page.evaluate(() => scrollY);
  await page.evaluate(() => window.addLines());
  await expect(place.getByText("line 160", { exact: true })).toBeAttached();
  expect(await page.evaluate(() => scrollY)).toBe(at);

  await end.scrollIntoViewIfNeeded();
  // The browser reports a scroll with the next frame.
  await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
  await page.evaluate(() => window.addLines());
  await expect(place.getByText("line 200", { exact: true })).toBeAttached();
  await expect(end).toBeInViewport();

  await page.evaluate(() => window.end());
  await expect(place.getByText("The end of the log, 160 lines")).toBeAttached();
});

test("lines wrap until the person turns that off", async ({ page }) => {
  const place = await show(page, "log");
  const text = place.locator(".form31-log-text").first();
  const wrap = place.getByLabel("Wrap long lines");
  await expect(wrap).toBeChecked();
  await expect(text).not.toHaveClass(/unwrapped/);
  await page.getByRole("button", { name: "Next" }).first().focus();
  await wrap.focus();
  await page.keyboard.press("Space");
  await expect(place.locator(".form31-check-box")).toHaveCSS("outline-style", "solid");
  await expect(wrap).not.toBeChecked();
  await expect(text).toHaveClass(/unwrapped/);
});

test("the event type shows under an event that gives one", async ({ page }) => {
  const place = await show(page, "every-event", "timeline-light");
  await expect(place.getByRole("cell", { name: "Lease renewed lease.renewed" })).toBeVisible();
  await expect(place.getByText("lease.renewed")).toHaveClass("form31-note");
});

test("a finished log opens where the page is", async ({ page }) => {
  const place = await show(page, "finished", "log-light");
  await expect(place.getByText("The end of the log, 8 lines")).toBeAttached();
  expect(await page.evaluate(() => scrollY)).toBe(0);
});
