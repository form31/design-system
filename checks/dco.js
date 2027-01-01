// SPDX-License-Identifier: Apache-2.0
// SPDX-FileCopyrightText: The Form 31 Authors

// Fails when a commit in BASE..HEAD has no Signed-off-by line from its author,
// or, when an agent wrote it, from a person.
import { execFileSync } from "node:child_process";
import { pathToFileURL } from "node:url";

const agents = new Set(["noreply@anthropic.com"]);

// problem says what is wrong with a commit's sign-off, or returns "".
export function problem(author, message) {
  const signed = [...message.matchAll(/^Signed-off-by: .+ <([^<>]+)>$/gm)].map(([, email]) => email.toLowerCase());
  const email = author.toLowerCase();
  if (agents.has(email)) {
    return signed.some((one) => !agents.has(one)) ? "" : "an agent wrote it, and no person signed it off";
  }
  return signed.includes(email) ? "" : `no Signed-off-by line from its author, ${author}`;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const base = process.env.BASE || "origin/main";
  const log = execFileSync("git", ["log", "--format=%H%n%ae%n%B%x00", `${base}..HEAD`], { encoding: "utf8" });
  const commits = log.split("\0").map((one) => one.trim()).filter(Boolean);
  let failed = false;
  for (const commit of commits) {
    const [hash, author, ...message] = commit.split("\n");
    const wrong = problem(author, message.join("\n"));
    if (wrong) {
      console.error(`${hash.slice(0, 12)}: ${wrong}`);
      failed = true;
    }
  }
  if (failed) process.exit(1);
  console.log(`${commits.length} commits checked`);
}
