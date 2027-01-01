# Instructions for agents

Read this file before you change anything in this repository. It is harness-neutral: CLAUDE.md only imports it. People who work here follow the same rules.

This repository is the design system of Form 31 ([0793](https://github.com/getpumi/design/blob/main/decisions/0793-the-design-system-lives-in-its-own-repository.md), [0794](https://github.com/getpumi/design/blob/main/decisions/0794-sites-use-a-fixed-version-and-checks-keep-them-uniform.md)). The design lives in [getpumi/design](https://github.com/getpumi/design). Read its [brand/ui.md](https://github.com/getpumi/design/blob/main/brand/ui.md) and the decisions that it names before you change a part. A change to how something looks needs a decision there first. Do not rely on anything you seem to remember.

The rules of the core repository's [AGENTS.md](https://github.com/getpumi/pumi/blob/main/AGENTS.md) hold here too: test first, follow-up work, dependency updates alone, the merge rule, the SPDX lines, no TODO or FIXME comments and the commit trailers. The repository has no Go code, so the core's make targets do not apply. [README.md](README.md) lists the folders and the commands.

## Facts

- The colors use CSS `light-dark()`, which reads `color-scheme` where the color is used. So `.form31-canary` keeps the light colors in the dark theme by setting `color-scheme: light`. An inherited `color` keeps the theme of the element that set it, so each ground sets its text color again.
- The pictures are made with the Chromium of the pinned `@playwright/test`. A cloud thread already has the browser of 1.63.0, so it needs no install; an update of that package needs the browser too.
