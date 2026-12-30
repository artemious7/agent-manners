#!/usr/bin/env node
import { randomUUID } from "node:crypto";
import { spawnSync } from "node:child_process";
import { chmodSync, cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, join, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { stripPlugins } from "./strip-plugin.mts";

const SCRIPT_DIRECTORY = dirname(fileURLToPath(import.meta.url));
const PLUGIN_ROOT = join(SCRIPT_DIRECTORY, "..");
const RESULTS_DIRECTORY_NAME = "results";
const EVAL_ARGUMENTS = ["--ablation", "none", "-j", "6", "--trust-plugin", "--no-publish", "--scaffold"];
const SESSION_TRANSCRIPT_NAME =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}(?:\.jsonl)?$/;

function main(): void {
  const { arm, evalArguments, rerunOnlyGraders, failBelowThreshold } = _parseArguments(process.argv.slice(2));
  if (!rerunOnlyGraders) _removeSessionTranscripts(join(PLUGIN_ROOT, "evals"));
  let withoutPluginDirectory: string | undefined;
  process.on("exit", () => _removeDirectory(withoutPluginDirectory));
  withoutPluginDirectory = _createTemporaryDirectory(arm);
  _fillWithoutPluginDirectory(withoutPluginDirectory);

  const withoutStatus = _runSelectedArm(
    "without",
    arm,
    withoutPluginDirectory,
    evalArguments,
    rerunOnlyGraders,
    failBelowThreshold,
  );
  const withStatus = _runSelectedArm("with", arm, PLUGIN_ROOT, evalArguments, rerunOnlyGraders, failBelowThreshold);
  _reportStatuses(arm, withoutStatus, withStatus);
  if (withoutStatus !== 0 || withStatus !== 0) process.exit(1);
}

function _parseArguments(commandLineArguments: string[]): ParsedArguments {
  const rerunOnlyGraders = commandLineArguments.includes("--rerun-only-graders");
  const failBelowThreshold = commandLineArguments.includes("--fail-below-threshold");
  const remainingArguments = commandLineArguments.filter(
    (argument) => argument !== "--rerun-only-graders" && argument !== "--fail-below-threshold",
  );
  const armArgument = remainingArguments[0];
  if (armArgument === "with" || armArgument === "without") {
    return { arm: armArgument, evalArguments: remainingArguments.slice(1), rerunOnlyGraders, failBelowThreshold };
  }
  return { arm: "both", evalArguments: remainingArguments, rerunOnlyGraders, failBelowThreshold };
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
  rerunOnlyGraders: boolean,
  failBelowThreshold: boolean,
): number {
  if (selectedArm !== arm && selectedArm !== "both") return 0;
  if (target === undefined) return 0;
  return _runEval(target, arm, evalArguments, rerunOnlyGraders, failBelowThreshold);
}

function _runEval(
  target: string,
  arm: Exclude<Arm, "both">,
  evalArguments: string[],
  rerunOnlyGraders: boolean,
  failBelowThreshold: boolean,
): number {
  const preparedTarget = _prepareEvalTarget(target, rerunOnlyGraders, evalArguments);
  const resultsDirectory = join(PLUGIN_ROOT, "evals", RESULTS_DIRECTORY_NAME, arm);
  mkdirSync(resultsDirectory, { recursive: true });
  console.log(_armLabel(arm));
  const keepTemp = evalArguments.includes("--keep-temp");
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
      ..._evalArguments(evalArguments, failBelowThreshold),
      ...!rerunOnlyGraders && !keepTemp ? ["--keep-temp"] : [],
    ],
    { stdio: "inherit" },
  );
  if (!rerunOnlyGraders && result.status !== null) {
    _saveSessionTranscripts(preparedTarget);
    _saveRunTraces(resultsDirectory, arm, keepTemp);
  }
  _removeDirectory(preparedTarget);
  if (result.error) throw new EvalCommandFailedError(result.error);
  return result.status ?? 1;
}

function _evalArguments(evalArguments: string[], failBelowThreshold: boolean): string[] {
  if (failBelowThreshold) return evalArguments;
  const withoutThreshold: string[] = [];
  for (let index = 0; index < evalArguments.length; index++) {
    const argument = evalArguments[index];
    if (argument === undefined) continue;
    if (argument === "--threshold") {
      index++;
      continue;
    }
    withoutThreshold.push(argument);
  }
  return [...withoutThreshold, "--threshold", "0"];
}

function _prepareEvalTarget(target: string, rerunOnlyGraders: boolean, evalArguments: string[]): string {
  const preparedTarget = mkdtempSync(join(tmpdir(), "eval-target-"));
  cpSync(target, preparedTarget, {
    recursive: true,
    filter: (sourcePath) => !sourcePath.includes(`${sep}evals${sep}${RESULTS_DIRECTORY_NAME}`),
  });
  if (rerunOnlyGraders) {
    _installCachedTraces(preparedTarget);
    _alignHistoriesWithCachedSessions(preparedTarget, _selectedCases(evalArguments));
    return preparedTarget;
  }
  _removeSessionTranscripts(preparedTarget);
  _prepareHistories(preparedTarget, _readSkills(preparedTarget));
  return preparedTarget;
}

function _saveSessionTranscripts(preparedTarget: string): void {
  _copySessionTranscripts(preparedTarget, preparedTarget);
}

function _copySessionTranscripts(directory: string, root: string): void {
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === RESULTS_DIRECTORY_NAME) continue;
      _copySessionTranscripts(path, root);
      continue;
    }
    if (!entry.name.endsWith(".jsonl") || !SESSION_TRANSCRIPT_NAME.test(entry.name)) continue;
    const destination = join(PLUGIN_ROOT, path.slice(root.length + 1));
    mkdirSync(dirname(destination), { recursive: true });
    cpSync(path, destination);
  }
}

function _selectedCases(evalArguments: string[]): string[] | undefined {
  const patterns: string[] = [];
  for (let index = 0; index < evalArguments.length; index++) {
    if (evalArguments[index] !== "--case") continue;
    const pattern = evalArguments[index + 1];
    if (pattern !== undefined) patterns.push(pattern);
  }
  return patterns.length === 0 ? undefined : patterns;
}

function _caseSelected(caseName: string, patterns: string[] | undefined): boolean {
  if (patterns === undefined) return true;
  return patterns.some((pattern) => {
    const expression = `^${pattern.replace(/[.+^${}()|[\]\\]/g, "\\$&").replaceAll("*", ".*")}$`;
    return new RegExp(expression).test(caseName);
  });
}

function _saveRunTraces(resultsDirectory: string, arm: Exclude<Arm, "both">, keepTemp: boolean): void {
  const aggregatePath = join(resultsDirectory, "aggregate-result.json");
  if (!existsSync(aggregatePath)) return;
  const aggregate = JSON.parse(readFileSync(aggregatePath, "utf8")) as EvalAggregate;
  for (const evalCase of aggregate.cases ?? []) {
    if (evalCase.dir === undefined) continue;
    const runs = _runsForArm(evalCase, arm);
    for (const [index, run] of runs.entries()) {
      if (run.tracePath === undefined || !existsSync(run.tracePath)) continue;
      const cacheDirectory = join(PLUGIN_ROOT, evalCase.dir, "cache");
      mkdirSync(cacheDirectory, { recursive: true });
      cpSync(run.tracePath, join(cacheDirectory, `run-${index}.jsonl`));
      if (!keepTemp) _removeDirectory(dirname(dirname(run.tracePath)));
    }
  }
}

function _runsForArm(evalCase: EvalCase, arm: Exclude<Arm, "both">): EvalRun[] {
  const runs = evalCase.arms?.[arm];
  if (Array.isArray(runs)) return runs;
  if (runs === undefined) return [];
  return Object.values(runs);
}

function _installCachedTraces(directory: string): void {
  let entries;
  try {
    entries = readdirSync(directory, { withFileTypes: true });
  } catch {
    return;
  }
  if (entries.some((entry) => entry.name === "case.yaml")) _installCachedTrace(directory);
  for (const entry of entries) {
    if (!entry.isDirectory() || entry.name === RESULTS_DIRECTORY_NAME || entry.name === "cache") continue;
    _installCachedTraces(join(directory, entry.name));
  }
}

function _installCachedTrace(caseDirectory: string): void {
  if (_cachedSessionId(caseDirectory, undefined) !== undefined) return;
  const cacheDirectory = join(caseDirectory, "cache");
  if (!existsSync(cacheDirectory)) return;
  const traces = readdirSync(cacheDirectory)
    .filter((name) => name.endsWith(".jsonl"))
    .sort();
  const newest = traces[traces.length - 1];
  if (newest === undefined) return;
  const tracePath = join(cacheDirectory, newest);
  const sessionId = _sessionIdInTranscript(tracePath) ?? randomUUID();
  cpSync(tracePath, join(caseDirectory, `${sessionId}.jsonl`));
  if (existsSync(join(caseDirectory, "history.jsonl"))) return;
  cpSync(tracePath, join(caseDirectory, "history.jsonl"));
  _ensureHistoryReference(join(caseDirectory, "case.yaml"));
}

function _sessionIdInTranscript(transcriptPath: string): string | undefined {
  for (const line of readFileSync(transcriptPath, "utf8").split("\n")) {
    if (line.length === 0) continue;
    const record = JSON.parse(line) as { sessionId?: string };
    if (typeof record.sessionId === "string") return record.sessionId;
  }
  return undefined;
}

function _ensureHistoryReference(casePath: string): void {
  const caseText = readFileSync(casePath, "utf8");
  if (caseText.includes("history_file:")) return;
  writeFileSync(casePath, `${caseText.trimEnd()}\ncontext:\n  history_file: history.jsonl\n`);
}

function _alignHistoriesWithCachedSessions(directory: string, selectedCases: string[] | undefined): void {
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
      _alignHistoriesWithCachedSessions(path, selectedCases);
      continue;
    }
    if (entry.name !== "history.jsonl") continue;
    if (!_caseSelected(basename(dirname(path)), selectedCases)) continue;
    _alignHistoryWithCachedSession(path);
  }
}

function _alignHistoryWithCachedSession(historyPath: string): void {
  const sessionId = _cachedSessionId(dirname(historyPath), _historySessionId(historyPath));
  if (sessionId === undefined) {
    console.warn(`no cached session for ${basename(dirname(historyPath))}`);
    return;
  }
  const records = _historyRecords(historyPath);
  for (const record of records) record.sessionId = sessionId;
  writeFileSync(historyPath, `${records.map((record) => JSON.stringify(record)).join("\n")}\n`);
}

function _cachedSessionId(directory: string, historySessionId: string | undefined): string | undefined {
  const transcripts = readdirSync(directory)
    .filter((name) => name.endsWith(".jsonl") && SESSION_TRANSCRIPT_NAME.test(name))
    .map((name) => ({ name, modifiedAt: statSync(join(directory, name)).mtimeMs }))
    .sort((left, right) => right.modifiedAt - left.modifiedAt);
  const matched = transcripts.find((transcript) => transcript.name.startsWith(`${historySessionId}.`));
  const chosen = matched ?? transcripts[0];
  if (chosen === undefined) return undefined;
  return chosen.name.slice(0, -".jsonl".length);
}

function _historySessionId(historyPath: string): string | undefined {
  return _historyRecords(historyPath)[0]?.sessionId;
}

function _historyRecords(historyPath: string): HistoryRecord[] {
  return readFileSync(historyPath, "utf8")
    .split("\n")
    .filter((line) => line.length > 0)
    .map((line) => JSON.parse(line) as HistoryRecord);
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
  if (directory === undefined || !existsSync(directory)) return;
  _makeWritable(directory);
  rmSync(directory, { recursive: true, force: true });
}

function _makeWritable(directory: string): void {
  chmodSync(directory, 0o700);
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    _makeWritable(join(directory, entry.name));
  }
}

interface ParsedArguments {
  arm: Arm;
  evalArguments: string[];
  rerunOnlyGraders: boolean;
  failBelowThreshold: boolean;
}

interface EvalAggregate {
  cases?: EvalCase[];
}

interface EvalCase {
  dir?: string;
  arms?: Partial<Record<Exclude<Arm, "both">, EvalRun[] | Record<string, EvalRun>>>;
}

interface EvalRun {
  tracePath?: string;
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
