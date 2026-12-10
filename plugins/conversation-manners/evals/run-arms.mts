#!/usr/bin/env node
import { randomUUID } from "node:crypto";
import { spawnSync } from "node:child_process";
import { cpSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { stripPlugins } from "./strip-plugin.mts";

const SCRIPT_DIRECTORY = dirname(fileURLToPath(import.meta.url));
const PLUGIN_ROOT = join(SCRIPT_DIRECTORY, "..");
const RESULTS_DIRECTORY_NAME = "results";
const EVAL_ARGUMENTS = ["--ablation", "none", "-j", "6", "--trust-plugin", "--no-publish"];
const SESSION_TRANSCRIPT_NAME =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}(?:\.jsonl)?$/;

function main(): void {
  _removeSessionTranscripts(join(PLUGIN_ROOT, "evals"));
  const { arm, evalArguments } = _parseArguments(process.argv.slice(2));
  let withoutPluginDirectory: string | undefined;
  process.on("exit", () => _removeDirectory(withoutPluginDirectory));
  withoutPluginDirectory = _createTemporaryDirectory(arm);
  _fillWithoutPluginDirectory(withoutPluginDirectory);

  const withoutStatus = _runSelectedArm("without", arm, withoutPluginDirectory, evalArguments);
  const withStatus = _runSelectedArm("with", arm, PLUGIN_ROOT, evalArguments);
  _reportStatuses(arm, withoutStatus, withStatus);
  if (withoutStatus !== 0 || withStatus !== 0) process.exit(1);
}

function _parseArguments(commandLineArguments: string[]): ParsedArguments {
  const armArgument = commandLineArguments[0];
  if (armArgument === "with" || armArgument === "without") {
    return { arm: armArgument, evalArguments: commandLineArguments.slice(1) };
  }
  return { arm: "both", evalArguments: commandLineArguments };
}

function _createTemporaryDirectory(arm: Arm): string | undefined {
  if (arm === "with") return undefined;
  return mkdtempSync(join(tmpdir(), "eval-arms-"));
}

function _fillWithoutPluginDirectory(directory: string | undefined): void {
  if (directory === undefined) return;
  _copyEvalCases(join(directory, "evals"));
  stripPlugins(directory);
}

function _removeSessionTranscripts(directory: string): void {
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === RESULTS_DIRECTORY_NAME) continue;
      _removeSessionTranscripts(path);
      continue;
    }
    if (SESSION_TRANSCRIPT_NAME.test(entry.name)) rmSync(path, { recursive: true, force: true });
  }
}

function _copyEvalCases(destination: string): void {
  mkdirSync(destination);
  const evalsRoot = join(PLUGIN_ROOT, "evals");
  for (const entry of readdirSync(evalsRoot, { withFileTypes: true })) {
    if (!entry.isDirectory() || entry.name === RESULTS_DIRECTORY_NAME) continue;
    cpSync(join(evalsRoot, entry.name), join(destination, entry.name), { recursive: true });
  }
}

function _runSelectedArm(
  arm: Exclude<Arm, "both">,
  selectedArm: Arm,
  target: string | undefined,
  evalArguments: string[],
): number {
  if (selectedArm !== arm && selectedArm !== "both") return 0;
  if (target === undefined) return 0;
  return _runEval(target, arm, evalArguments);
}

function _runEval(target: string, arm: Exclude<Arm, "both">, evalArguments: string[]): number {
  const preparedTarget = _prepareEvalTarget(target);
  const resultsDirectory = join(PLUGIN_ROOT, "evals", RESULTS_DIRECTORY_NAME, arm);
  mkdirSync(resultsDirectory, { recursive: true });
  console.log(_armLabel(arm));
  const result = spawnSync(
    "claude",
    [
      "plugin",
      "eval",
      preparedTarget,
      ...EVAL_ARGUMENTS,
      "--output-dir",
      resultsDirectory,
      "--report",
      join(resultsDirectory, "report.html"),
      ...evalArguments,
    ],
    { stdio: "inherit" },
  );
  _removeDirectory(preparedTarget);
  if (result.error) throw new EvalCommandFailedError(result.error);
  return result.status ?? 1;
}

function _prepareEvalTarget(target: string): string {
  const preparedTarget = mkdtempSync(join(tmpdir(), "eval-target-"));
  cpSync(target, preparedTarget, {
    recursive: true,
    filter: (sourcePath) => !sourcePath.includes(`${sep}evals${sep}${RESULTS_DIRECTORY_NAME}`),
  });
  _removeSessionTranscripts(preparedTarget);
  _prepareHistories(preparedTarget, _readSkills(preparedTarget));
  return preparedTarget;
}

function _readSkills(pluginDirectory: string): Map<string, string> {
  const skills = new Map<string, string>();
  const skillsDirectory = join(pluginDirectory, "skills");
  let entries;
  try {
    entries = readdirSync(skillsDirectory, { withFileTypes: true });
  } catch {
    return skills;
  }
  for (const entry of entries) {
    if (!entry.isDirectory()) continue;
    const skillPath = join(skillsDirectory, entry.name, "SKILL.md");
    try {
      skills.set(entry.name, readFileSync(skillPath, "utf8").trimEnd());
    } catch {
      continue;
    }
  }
  return skills;
}

function _prepareHistories(directory: string, skills: Map<string, string>): void {
  let entries;
  try {
    entries = readdirSync(directory, { withFileTypes: true });
  } catch {
    return;
  }
  for (const entry of entries) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === RESULTS_DIRECTORY_NAME) continue;
      _prepareHistories(path, skills);
      continue;
    }
    if (entry.name !== "history.jsonl") continue;
    _prepareHistory(path, skills);
  }
}

function _prepareHistory(historyPath: string, skills: Map<string, string>): void {
  const lines = readFileSync(historyPath, "utf8").split("\n").filter((line) => line.length > 0);
  const records = lines.map((line) => JSON.parse(line) as HistoryRecord);
  const sessionId = randomUUID();
  const uuids = new Map<string, string>();
  for (const record of records) {
    if (typeof record.uuid === "string" && !uuids.has(record.uuid)) uuids.set(record.uuid, randomUUID());
  }
  for (const record of records) {
    record.sessionId = sessionId;
    record.uuid = _mappedUuid(record.uuid, uuids);
    record.parentUuid = _mappedUuid(record.parentUuid, uuids);
    _embedSkill(record, skills);
  }
  writeFileSync(historyPath, `${records.map((record) => JSON.stringify(record)).join("\n")}\n`);
}

function _mappedUuid(uuid: string | null | undefined, uuids: Map<string, string>): string | null | undefined {
  if (typeof uuid !== "string") return uuid;
  return uuids.get(uuid) ?? uuid;
}

function _embedSkill(record: HistoryRecord, skills: Map<string, string>): void {
  const content = record.message?.content;
  if (typeof content !== "string") return;
  const [skillName, ...rest] = content.split("\n");
  const skill = skillName === undefined ? undefined : skills.get(skillName.trim());
  if (skill === undefined) return;
  const task = rest.join("\n").replace(/^\n/, "");
  record.message.content = `${skill}\n\n${task}`;
}

function _armLabel(arm: Exclude<Arm, "both">): string {
  if (arm === "with") return "with plugin";
  return "without plugin";
}

function _reportStatuses(arm: Arm, withoutStatus: number, withStatus: number): void {
  if (arm !== "both") return;
  console.log(`without exit ${withoutStatus}, with exit ${withStatus}`);
}

function _removeDirectory(directory: string | undefined): void {
  if (directory === undefined) return;
  rmSync(directory, { recursive: true, force: true });
}

interface ParsedArguments {
  arm: Arm;
  evalArguments: string[];
}

interface HistoryRecord {
  uuid?: string;
  parentUuid?: string | null;
  sessionId?: string;
  message: {
    content: string;
  };
}

type Arm = "with" | "without" | "both";

class EvalCommandFailedError extends Error {
  constructor(cause: Error) {
    super(`claude plugin eval failed to start: ${cause.message}`);
    this.name = "EvalCommandFailedError";
    this.cause = cause;
  }
}

try {
  main();
} catch (error: unknown) {
  const message = error instanceof Error ? error.message : String(error);
  console.error(message);
  process.exit(1);
}
