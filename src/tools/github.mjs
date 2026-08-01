/**
 * GitHub operations via the `gh` CLI.
 * Requires: gh auth login already completed on this machine.
 */

import { execFileSync } from "node:child_process";

function gh(args) {
  try {
    const out = execFileSync("gh", args, { encoding: "utf8", timeout: 30_000 });
    return { ok: true, output: out.trim() };
  } catch (err) {
    return { ok: false, error: err.message || String(err) };
  }
}

function ghJson(args) {
  const r = gh([...args, "--json"]);
  if (!r.ok) return r;
  try {
    return { ok: true, data: JSON.parse(r.output) };
  } catch {
    return { ok: true, data: r.output };
  }
}

/**
 * Create a draft PR.
 * @param {{ repo: string, title: string, body: string, head: string, base?: string }} p
 */
export function createDraftPR({ repo, title, body, head, base = "master" }) {
  return gh([
    "pr", "create",
    "--repo", repo,
    "--title", title,
    "--body", body,
    "--head", head,
    "--base", base,
    "--draft",
  ]);
}

/**
 * Create an issue.
 * @param {{ repo: string, title: string, body: string, labels?: string[] }} p
 */
export function createIssue({ repo, title, body, labels = [] }) {
  const args = ["issue", "create", "--repo", repo, "--title", title, "--body", body];
  if (labels.length) args.push("--label", labels.join(","));
  return gh(args);
}

/**
 * List open PRs.
 * @param {{ repo: string, limit?: number }} p
 */
export function listPRs({ repo, limit = 10 }) {
  const r = gh(["pr", "list", "--repo", repo, "--limit", String(limit), "--json", "number,title,headRefName,state,url"]);
  if (!r.ok) return r;
  try {
    return { ok: true, data: JSON.parse(r.output) };
  } catch {
    return { ok: true, data: r.output };
  }
}

/**
 * Get PR status.
 * @param {{ repo: string, number: number }} p
 */
export function getPR({ repo, number }) {
  return gh(["pr", "view", String(number), "--repo", repo, "--json", "number,title,state,url,body"]);
}

/**
 * Run a git command in a given directory.
 * Only specific safe commands are allowed.
 */
const ALLOWED_GIT_CMDS = new Set([
  "status", "log", "diff", "show", "branch", "remote", "fetch",
  "add", "commit", "push", "checkout", "pull", "stash",
]);

export function runGit({ cwd, args }) {
  const subcommand = args[0];
  if (!ALLOWED_GIT_CMDS.has(subcommand)) {
    return { ok: false, error: `git subcommand '${subcommand}' is not in the allowlist` };
  }
  try {
    const out = execFileSync("git", args, { cwd, encoding: "utf8", timeout: 30_000 });
    return { ok: true, output: out.trim() };
  } catch (err) {
    return { ok: false, error: err.stderr || err.message || String(err) };
  }
}
