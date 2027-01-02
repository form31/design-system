// SPDX-License-Identifier: Apache-2.0
// SPDX-FileCopyrightText: The Form 31 Authors

// Shows each example in the light and in the dark theme, and fills the lists
// that come from the tokens, so that a token cannot be missing here.
const sheets = [...document.styleSheets].flatMap(function rules(sheet) {
  return [...sheet.cssRules].flatMap((rule) => (rule.styleSheet ? rules(rule.styleSheet) : [rule]));
});
const root = sheets.find((rule) => rule.selectorText === ":root").style;
const tokens = [...root].filter((name) => name.startsWith("--form31-"));

const uses = {
  page: "The ground of a page",
  sheet: "Cards, reports, fields, shaded rows",
  ink: "Text, heavy rules, buttons",
  "on-ink": "Text on a filled button",
  muted: "Secondary text, edges of fields",
  edge: "Edges of sheets and copies",
  line: "Dividers",
  carbon: "Running work, focus, entries on a report",
  passed: "Passed",
  failed: "Failed, and errors",
  accent: "Checked boxes",
  steel: "The top bar and the homepage's opening",
  "on-steel": "Text on steel",
  canary: "What needs the person next, and nothing else",
  "canary-edge": "The edge of a yellow card",
  "copy-1": "The first copy under a card",
  "copy-2": "The second copy under a yellow card",
};

function row(...cells) {
  const item = document.createElement("li");
  item.append(...cells);
  return item;
}

function element(name, text, style = "") {
  const made = document.createElement(name);
  made.textContent = text;
  made.style.cssText = style;
  return made;
}

const fill = {
  colors(list) {
    for (const token of tokens.filter((name) => name.startsWith("--form31-color-"))) {
      const swatch = element("span", "", `background:var(${token})`);
      swatch.className = "swatch";
      const name = token.replace("--form31-color-", "");
      list.append(row(swatch, element("code", name), element("span", uses[name] ?? "No use is written down")));
    }
  },
  spaces(list) {
    for (const token of tokens.filter((name) => name.startsWith("--form31-space-"))) {
      const bar = element("span", "", `width:var(${token})`);
      bar.className = "bar";
      list.append(row(bar, element("code", token.replace("--form31-", "")), element("span", root.getPropertyValue(token))));
    }
  },
};

// Each theme has its own ids and groups of radios, so that a label leads to the
// field beside it.
function separate(shown, theme) {
  for (const part of shown.querySelectorAll("*")) {
    for (const name of ["id", "for", "name", "aria-labelledby", "aria-describedby"]) {
      const value = part.getAttribute(name);
      if (value) part.setAttribute(name, `${value}-${theme}`);
    }
  }
}

for (const template of document.querySelectorAll("template[data-example]")) {
  for (const theme of ["light", "dark"]) {
    const shown = document.createElement("div");
    shown.className = "example";
    shown.dataset.theme = theme;
    shown.dataset.picture = `${template.dataset.example}-${theme}`;
    shown.append(template.content.cloneNode(true));
    separate(shown, theme);
    for (const list of shown.querySelectorAll("[data-fill]")) fill[list.dataset.fill](list);
    template.before(shown);
  }
}
document.documentElement.dataset.ready = "";
