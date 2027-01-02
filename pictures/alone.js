// SPDX-License-Identifier: Apache-2.0
// SPDX-FileCopyrightText: The Form 31 Authors

// Puts one example at the top of a page that is high enough for all of it. What
// is above it then changes no picture: a part that starts between two pixels
// is drawn a little differently.
export async function alone(place) {
  const page = place.page();
  await page.setViewportSize({ width: page.viewportSize().width, height: 2000 });
  await place.evaluate((shown) => {
    const section = shown.closest("section.wide, main > section");
    for (const other of document.querySelectorAll("body > header, main > *")) if (other !== section) other.style.display = "none";
    for (const other of section.children) {
      if (other === shown) other.style.order = "-1";
      else if (other.dataset.picture) other.style.visibility = "hidden";
      else other.style.display = "none";
    }
    scrollTo(0, 0);
  });
}
