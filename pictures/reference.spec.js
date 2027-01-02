// SPDX-License-Identifier: Apache-2.0
// SPDX-FileCopyrightText: The Form 31 Authors

import { expect, test } from "@playwright/test";
import { alone } from "./alone.js";

const examples = ["color", "grounds", "type", "status", "space", "bar", "buttons", "cards", "fields", "choices", "question", "acted", "report", "timetable", "timeline", "table", "log"];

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
      const place = page.locator(`[data-picture="${name}-${theme}"]`);
      await alone(place);
      await expect(place).toHaveScreenshot(`${name}-${theme}.png`, { scale: "device" });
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

// Each control on each ground, as a person who uses the keyboard meets it.
const controls = {
  "a primary button": '<button class="form31-button form31-button-primary">Approve</button>',
  "a plain button": '<button class="form31-button">Approve</button>',
  "a quiet button": '<button class="form31-button form31-button-quiet">Approve</button>',
  "a destructive button": '<button class="form31-button form31-button-destructive">Cancel</button>',
  "a confirm button": '<button class="form31-button form31-button-confirm">Cancel</button>',
  "a field": '<input class="form31-field" aria-label="Name">',
  "a field with an error": '<input class="form31-field" aria-label="Name" aria-invalid="true">',
  "a large field": '<textarea class="form31-field" aria-label="Name"></textarea>',
  "a checkbox": '<label class="form31-check"><input type="checkbox"> Show</label>',
  "a picked checkbox": '<label class="form31-check"><input type="checkbox" checked> Show</label>',
  "a radio": '<div class="form31-choice"><label><input type="radio"> Per line</label></div>',
  "a picked radio": '<div class="form31-choice"><label><input type="radio" checked> Per line</label></div>',
};

const contrast = (a, b) => {
  const [light, dark] = [a, b].map((color) => {
    const [r, g, blue] = color.match(/[\d.]+/g).slice(0, 3).map((v) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * blue;
  }).sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
};

for (const theme of ["light", "dark"]) {
  for (const ground of ["page", "sheet", "canary", "steel"]) {
    test(`every control and its focus ring can be seen on ${ground} in the ${theme} theme`, async ({ page }) => {
      await page.evaluate(([theme, ground, controls]) => {
        document.body.innerHTML = `<div data-theme="${theme}"><div id="ground" class="form31-${ground}">${controls.join("")}</div></div>`;
      }, [theme, ground, Object.values(controls)]);
      const under = await page.evaluate(() => {
        let at = document.getElementById("ground");
        while (getComputedStyle(at).backgroundColor === "rgba(0, 0, 0, 0)") at = at.parentElement;
        return getComputedStyle(at).backgroundColor;
      });
      const all = page.locator("#ground").locator("button, input, textarea");
      await page.keyboard.press("Tab");
      for (const [i, name] of Object.keys(controls).entries()) {
        const control = all.nth(i);
        await expect(control, name).toBeFocused();
        const look = await control.evaluate((one) => {
          const { outlineStyle, outlineWidth, outlineColor, borderTopColor, backgroundColor, color } = getComputedStyle(one);
          const words = getComputedStyle(one.closest("label") ?? one).color;
          return { ring: `${outlineStyle} ${outlineWidth}`, outlineColor, borderTopColor, backgroundColor, color, words, control: one.matches("button") };
        });
        expect(look.ring, name).toBe("solid 3px");
        expect(contrast(look.outlineColor, under), `the ring of ${name}`).toBeGreaterThanOrEqual(3);
        const clear = look.backgroundColor === "rgba(0, 0, 0, 0)";
        expect(contrast(look.words, clear || !look.control ? (name.includes("field") ? look.backgroundColor : under) : look.backgroundColor), `the words of ${name}`).toBeGreaterThanOrEqual(4.5);
        // A control is seen by its edge or, as on a filled button, by its fill.
        if (name !== "a quiet button") {
          const seen = Math.max(contrast(look.borderTopColor, under), clear ? 0 : contrast(look.backgroundColor, under));
          expect(seen, `the shape of ${name}`).toBeGreaterThanOrEqual(3);
        }
        await page.keyboard.press("Tab");
      }
    });
  }
}

test("a busy button is as wide as it was", async ({ page }) => {
  const width = async (button) => (await button.boundingBox()).width;
  const buttons = page.locator('[data-picture="buttons-light"] .form31-button');
  const busy = buttons.filter({ hasText: "Cancelling" });
  const before = buttons.filter({ hasText: "Cancel this change" }).first();
  expect(Math.abs((await width(busy)) - (await width(before)))).toBeLessThan(0.5);
  await expect(busy).toHaveAccessibleName("Cancelling");
});

test("the mark of a busy button pulses, unless the person wants less motion", async ({ page }) => {
  const mark = page.locator('[data-picture="buttons-light"] .form31-button-busy .form31-sign').first();
  await expect(mark).not.toHaveCSS("animation-name", "none");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(mark).toHaveCSS("animation-name", "none");
});

test("a choice is picked by its words, by what follows from it and by the keyboard", async ({ page }) => {
  const place = page.locator('[data-picture="question-light"]');
  const radio = (name) => place.getByRole("radio", { name, exact: true });
  await expect(place.getByRole("radio", { checked: true })).toHaveCount(0);
  await expect(radio("Per line")).toHaveAccessibleDescription("The example in the spec is corrected to $0.69.");
  // The words are under the label's area, which takes the press.
  await place.getByText("The example in the spec is corrected to").click({ force: true });
  await expect(radio("Per line")).toBeChecked();
  await page.keyboard.press("ArrowDown");
  await expect(radio("Per invoice")).toBeChecked();
});

test("a field's help and its error are read out with it", async ({ page }) => {
  const place = page.locator('[data-picture="fields-dark"]');
  await expect(place.getByLabel("Name of the change")).toHaveAccessibleDescription("It is shown in every list.");
  await expect(place.getByLabel("Most it may spend")).toHaveAccessibleDescription("Enter an amount in dollars, such as 25.00.");
  await expect(place.getByLabel("Most it may spend")).toHaveCSS("border-top-width", "2px");
});

test("the reason for a question comes before its card, also on a phone", async ({ page }) => {
  const place = page.locator('[data-picture="question-light"]');
  const reason = await place.locator(".form31-reason").boundingBox();
  const card = await place.locator(".form31-card").boundingBox();
  if (page.viewportSize().width < 900) expect(reason.y + reason.height).toBeLessThanOrEqual(card.y);
  else expect(reason.x + reason.width).toBeLessThanOrEqual(card.x);
  const cancel = await place.locator(".form31-cancel").boundingBox();
  expect(cancel.y).toBeGreaterThan(card.y + card.height);
});
