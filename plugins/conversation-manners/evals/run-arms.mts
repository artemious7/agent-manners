#!/usr/bin/env node
import { spawnSync } from "node:child_process";
import { cpSync, mkdirSync, mkdtempSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { stripSkillCommands } from "./strip-skill-command.mts";

const SCRIPT_DIRECTORY = dirname(fileURLToPath(import.meta.url));
const PLUGIN_ROOT = join(SCRIPT_DIRECTORY, "..");
const SKILL_COMMAND = "/conversation-manners:at-my-pace";
const RESULTS_DIRECTORY_NAME = "results";
const EVAL_ARGUMENTS = ["--ablation", "none", "-j", "6", "--trust-plugin", "--no-publish"];

function main(): void {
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
  stripSkillCommands(directory, SKILL_COMMAND);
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
  const resultsDirectory = join(PLUGIN_ROOT, "evals", RESULTS_DIRECTORY_NAME, arm);
  mkdirSync(resultsDirectory, { recursive: true });
  console.log(_armLabel(arm));
  const result = spawnSync(
    "claude",
    [
      "plugin",
      "eval",
      target,
      ...EVAL_ARGUMENTS,
      "--output-dir",
      resultsDirectory,
      "--report",
      join(resultsDirectory, "report.html"),
      ...evalArguments,
    ],
    { stdio: "inherit" },
  );
  if (result.error) throw new EvalCommandFailedError(result.error);
  return result.status ?? 1;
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
