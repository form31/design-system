// SPDX-License-Identifier: Apache-2.0
// SPDX-FileCopyrightText: The Form 31 Authors

import assert from "node:assert/strict";
import { test } from "node:test";
import { problem } from "../checks/dco.js";

const person = "Signed-off-by: Jane Doe <jane@example.com>";

test("a person signs off their own commit", () => {
  assert.equal(problem("jane@example.com", `Add a part\n\n${person}`), "");
  assert.notEqual(problem("joe@example.com", `Add a part\n\n${person}`), "");
  assert.notEqual(problem("jane@example.com", "Add a part"), "");
});

test("a person signs off an agent's commit", () => {
  const agent = "noreply@anthropic.com";
  assert.equal(problem(agent, `Add a part\n\n${person}`), "");
  assert.notEqual(problem(agent, `Add a part\n\nSigned-off-by: Claude <${agent}>`), "");
  assert.notEqual(problem(agent, "Add a part"), "");
});
