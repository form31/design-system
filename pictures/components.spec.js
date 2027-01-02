// SPDX-License-Identifier: Apache-2.0
// SPDX-FileCopyrightText: The Form 31 Authors

import { expect, test } from "@playwright/test";
import { alone } from "./alone.js";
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

for (const name of ["bar", "buttons", "cards", "fields", "choices", "question", "acted", "status", "timetable", "timeline", "table"]) {
  for (const theme of ["light", "dark"]) {
    test(`${name} made with React looks as approved in the ${theme} theme`, async ({ page }) => {
      const place = await show(page, name, `${name}-${theme}`);
      if (name === "acted") {
        await place.getByRole("radio", { name: "Per line" }).check({ force: true });
        await place.getByRole("button", { name: "Answer and resume" }).click();
        await place.getByRole("button", { name: "Cancel this change" }).click();
        await page.mouse.move(0, 0);
        await page.evaluate(() => document.activeElement.blur());
      }
      await alone(place);
      await expect(place).toHaveScreenshot(`${name}-${theme}.png`, { scale: "device" });
    });
  }
}

for (const theme of ["light", "dark"]) {
  test(`log made with React looks as approved in the ${theme} theme`, async ({ page }) => {
    const place = await show(page, "log", `log-${theme}`);
    await place.getByLabel("Search").fill("FAIL");
    for (let i = 0; i < 2; i++) await place.getByLabel("Search").press("Enter");
    await place.getByLabel("Search").blur();
    await alone(place);
    await expect(place).toHaveScreenshot(`log-${theme}.png`, { scale: "device" });
  });
}

test("a screen reader gets the same from React as from the plain HTML", async ({ page }) => {
  for (const name of ["bar", "cards", "fields", "choices", "question", "status", "timetable", "timeline", "table"]) {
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

test("an answer is sent once, with the choice and the words", async ({ page }) => {
  const place = await show(page, "asking", "question-light");
  const send = place.getByRole("button", { name: "Answer and resume" });
  await place.getByRole("radio", { name: "Per invoice" }).focus();
  await page.keyboard.press("Space");
  await place.getByLabel("Your answer, in your own words").fill("  Round half up. ");
  await send.focus();
  await page.keyboard.press("Enter");
  expect(await page.evaluate(() => window.answers)).toEqual([{ choice: "Per invoice", words: "Round half up." }]);

  const busy = place.getByRole("button", { name: "Resuming" });
  await expect(busy).toBeFocused();
  await expect(place.getByText("Your answer: Per invoice. Round half up.")).toBeVisible();
  await expect(place.getByRole("radio")).toHaveCount(0);
  await page.keyboard.press("Enter");
  await busy.click({ force: true });
  expect(await page.evaluate(() => window.answers.length)).toBe(1);

  await page.evaluate(() => window.refuse());
  await expect(place.getByRole("radio", { name: "Per invoice" }), "the answer is kept when sending fails").toBeChecked();
});

test("an empty answer says what to do, and goes to where", async ({ page }) => {
  const place = await show(page, "asking", "question-light");
  const send = place.getByRole("button", { name: "Answer and resume" });
  const words = place.getByLabel("Your answer, in your own words");
  await send.click();
  await expect(place.getByText("Pick an answer, or write your own.")).toBeVisible();
  await expect(place.getByRole("radio", { name: "Per line" })).toBeFocused();
  await expect(place.getByRole("radiogroup")).toHaveAccessibleDescription("Pick an answer, or write your own.");

  await place.getByText("Something else").click();
  await expect(place.getByText("Pick an answer, or write your own.")).toHaveCount(0);
  await send.click();
  await expect(words).toBeFocused();
  await expect(words).toHaveAccessibleDescription("Write what it should do.");
  await words.fill("Ask the customer.");
  await expect(words).not.toHaveAttribute("aria-invalid", "true");
  await send.click();
  expect(await page.evaluate(() => window.answers)).toEqual([{ choice: null, words: "Ask the customer." }]);
});

test("words alone are an answer", async ({ page }) => {
  const place = await show(page, "asking", "question-light");
  await place.getByLabel("Your answer, in your own words").fill("Ask the customer.");
  await place.getByRole("button", { name: "Answer and resume" }).click();
  expect(await page.evaluate(() => window.answers)).toEqual([{ choice: null, words: "Ask the customer." }]);
});

test("cancel asks once more in the same place, and the person can keep the change", async ({ page }) => {
  const place = await show(page, "cancelling", "question-light");
  const ask = place.getByRole("button", { name: "Cancel this change" });
  const confirm = place.getByRole("group", { name: "Cancel “Round tax per line”?" });
  await ask.focus();
  await page.keyboard.press("Enter");
  await expect(confirm).toBeFocused();
  await expect(confirm).toHaveAccessibleDescription(/stops for good/);
  await expect(ask, "only the one that confirms is left").toHaveCount(1);
  expect(await page.evaluate(() => window.cancelled)).toBe(0);

  await place.getByRole("button", { name: "Keep this change" }).click();
  await expect(confirm).toHaveCount(0);
  await expect(ask).toBeFocused();

  await page.keyboard.press("Enter");
  await page.keyboard.press("Escape");
  await expect(ask).toBeFocused();
  await page.keyboard.press("Enter");
  await page.keyboard.press("Tab");
  await page.keyboard.press("Enter");
  expect(await page.evaluate(() => window.cancelled)).toBe(1);
  await expect(place.getByRole("button", { name: "Cancelling" })).toBeFocused();
  await expect(place.getByRole("button", { name: "Keep this change" })).toBeDisabled();
});

test("a field made with React shows the focus ring on its radio and its checkbox", async ({ page }) => {
  const place = await show(page, "choices");
  await place.getByRole("radio", { name: "Per line" }).focus();
  await page.keyboard.press("ArrowDown");
  await expect(place.locator("[data-focus-visible] > .form31-radio-mark")).toHaveCSS("outline-style", "solid");
  await expect(place.getByRole("radio", { name: "Per invoice" })).toBeChecked();
});
