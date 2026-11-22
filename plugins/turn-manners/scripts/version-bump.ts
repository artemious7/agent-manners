#!/usr/bin/env node
/**
 * Bump a plugin patch version (invoked by pre-commit when that plugin's files change).
 * Keeps .claude-plugin/plugin.json and .cursor-plugin/plugin.json in sync.
 * A plugin with no .cursor-plugin/plugin.json only bumps the Claude manifest.
 *
 * Exit codes:
 *   0 — already bumped, or wrote a new version and staged plugin.json
 *   2 — unexpected error
 *
 * Usage: node version-bump.ts <plugin-directory-relative-to-repo-root>
 */
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { basename, join } from "node:path";

const REPO_ROOT = resolveRepoRoot();
const PLUGIN_DIRECTORY_RELATIVE = parsePluginDirectoryArgument();
const PLUGIN_NAME = basename(PLUGIN_DIRECTORY_RELATIVE);
const CLAUDE_PLUGIN_JSON_RELATIVE = join(PLUGIN_DIRECTORY_RELATIVE, ".claude-plugin", "plugin.json");
const CURSOR_PLUGIN_JSON_RELATIVE = join(PLUGIN_DIRECTORY_RELATIVE, ".cursor-plugin", "plugin.json");

function main(): void {
  process.chdir(REPO_ROOT);

  const hasCursor = existsSync(join(REPO_ROOT, CURSOR_PLUGIN_JSON_RELATIVE));
  const manifestPaths = hasCursor
    ? [CLAUDE_PLUGIN_JSON_RELATIVE, CURSOR_PLUGIN_JSON_RELATIVE]
    : [CLAUDE_PLUGIN_JSON_RELATIVE];
  const headVersion =
    readVersionAtRef(CLAUDE_PLUGIN_JSON_RELATIVE, "HEAD") ??
    (hasCursor ? readVersionAtRef(CURSOR_PLUGIN_JSON_RELATIVE, "HEAD") : undefined) ??
    "0.0.0";
  const claudeVersion = readVersionFromFile(CLAUDE_PLUGIN_JSON_RELATIVE);
  const cursorVersion = hasCursor ? readVersionFromFile(CURSOR_PLUGIN_JSON_RELATIVE) : claudeVersion;
  const currentVersion = versionGreaterThan(cursorVersion, claudeVersion) ? cursorVersion : claudeVersion;

  if (versionGreaterThan(currentVersion, headVersion) && claudeVersion === cursorVersion) {
    git(["add", "--", ...manifestPaths]);
    return;
  }

  const newVersion = versionGreaterThan(currentVersion, headVersion)
    ? currentVersion
    : bumpPatch(currentVersion);

  writeVersion(CLAUDE_PLUGIN_JSON_RELATIVE, newVersion);
  if (hasCursor) writeVersion(CURSOR_PLUGIN_JSON_RELATIVE, newVersion);
  git(["add", "--", ...manifestPaths]);

  console.log(`${PLUGIN_NAME} plugin version → ${newVersion} (was ${headVersion} at HEAD)`);
}

function parsePluginDirectoryArgument(): string {
  const pluginDirectoryRelative = process.argv[2];
  if (typeof pluginDirectoryRelative !== "string" || pluginDirectoryRelative.length === 0) {
    throw new Error("usage: version-bump.ts <plugin-directory-relative-to-repo-root>");
  }
  return pluginDirectoryRelative;
}

function readVersionAtRef(relativePath: string, ref: string): string | undefined {
  try {
    const contents = git(["show", `${ref}:${relativePath}`]);
    return parseVersion(contents);
  } catch {
    return undefined;
  }
}

function readVersionFromFile(relativePath: string): string {
  const contents = readFileSync(join(REPO_ROOT, relativePath), "utf8");
  return parseVersion(contents);
}

function writeVersion(relativePath: string, version: string): void {
  const absolutePath = join(REPO_ROOT, relativePath);
  const data = JSON.parse(readFileSync(absolutePath, "utf8")) as PluginManifest;
  data.version = version;
  writeFileSync(absolutePath, `${JSON.stringify(data, null, 2)}\n`);
}

function parseVersion(contents: string): string {
  const data = JSON.parse(contents) as PluginManifest;
  if (typeof data.version !== "string" || data.version.length === 0) {
    throw new Error("plugin.json is missing a version string");
  }
  return data.version;
}

function bumpPatch(version: string): string {
  const [major, minor, patch] = versionParts(version);
  return `${major}.${minor}.${patch + 1}`;
}

function versionGreaterThan(left: string, right: string): boolean {
  const leftParts = versionParts(left);
  const rightParts = versionParts(right);
  for (let index = 0; index < 3; index += 1) {
    if (leftParts[index] !== rightParts[index]) {
      return leftParts[index] > rightParts[index];
    }
  }
  return false;
}

function versionParts(version: string): [number, number, number] {
  const [major = "0", minor = "0", patch = "0"] = version.split(".");
  return [Number(major), Number(minor), Number(patch)];
}

function git(args: string[]): string {
  return execFileSync("git", args, { encoding: "utf8", cwd: REPO_ROOT });
}

function resolveRepoRoot(): string {
  return execFileSync("git", ["rev-parse", "--show-toplevel"], { encoding: "utf8" }).trim();
}

try {
  main();
} catch (error: unknown) {
  const message = error instanceof Error ? error.message : String(error);
  console.error(message);
  process.exit(2);
}

interface PluginManifest {
  version: string;
  [key: string]: unknown;
}
