// SPDX-License-Identifier: Apache-2.0
// SPDX-FileCopyrightText: The Form 31 Authors

// Fails when a source file that git tracks does not start with the two SPDX
// lines, or has a type that this check does not know.
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { extname } from "node:path";

const lines = ["SPDX-License-Identifier: Apache-2.0", "SPDX-FileCopyrightText: The Form 31 Authors"];
const source = new Set([".css", ".html", ".js", ".jsonc", ".ts", ".tsx", ".yml"]);
// Files that cannot hold a comment, documents, and the files under fonts/,
// which have a license of their own.
const exempt = /(^|\/)(LICENSE|NOTICE|\.gitignore)$|\.(md|json|png|woff2)$|^fonts\/[\w-]+\.LICENSE\.txt$/;

const files = execFileSync("git", ["ls-files", "-z"], { encoding: "utf8" }).split("\0").filter(Boolean);
const problems = [];
for (const file of files) {
  if (exempt.test(file)) continue;
  if (!source.has(extname(file))) {
    problems.push(`${file}: the check does not know this type of file`);
    continue;
  }
  const top = readFileSync(file, "utf8").split("\n").slice(0, 4).join("\n");
  for (const line of lines) if (!top.includes(line)) problems.push(`${file}: no line "${line}" at the top`);
}
for (const problem of problems) console.error(problem);
if (problems.length > 0) process.exit(1);
console.log(`${files.length} files checked`);
