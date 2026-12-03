import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, join } from "node:path";

const PROMPT_FILE_NAME = "prompt.md";
const FRONTMATTER_OPEN = "---\n";
const FRONTMATTER_CLOSE = "\n---\n";

export function stripSkillCommands(root: string, skillCommand: string): void {
  for (const entry of readdirSync(root, { recursive: true })) {
    const relativePath = String(entry);
    if (basename(relativePath) !== PROMPT_FILE_NAME) continue;
    _stripSkillCommand(join(root, relativePath), skillCommand);
  }
}

function _stripSkillCommand(promptPath: string, skillCommand: string): void {
  const prompt = _splitFrontmatter(promptPath, readFileSync(promptPath, "utf8"));
  const frontmatter = prompt.frontmatter
    .split("\n")
    .filter((line) => !line.startsWith("plugins:"))
    .join("\n");
  const body = _withoutLeadingCommand(prompt.body, skillCommand);
  writeFileSync(promptPath, `${FRONTMATTER_OPEN}${frontmatter}${FRONTMATTER_CLOSE}\n${body}`);
}

function _splitFrontmatter(promptPath: string, promptText: string): PromptParts {
  if (!promptText.startsWith(FRONTMATTER_OPEN)) {
    throw new MissingFrontmatterError(promptPath);
  }
  const afterOpen = promptText.slice(FRONTMATTER_OPEN.length);
  const closeIndex = afterOpen.indexOf(FRONTMATTER_CLOSE);
  if (closeIndex < 0) {
    throw new UnclosedFrontmatterError(promptPath);
  }
  return {
    frontmatter: afterOpen.slice(0, closeIndex),
    body: afterOpen.slice(closeIndex + FRONTMATTER_CLOSE.length),
  };
}

function _withoutLeadingCommand(body: string, skillCommand: string): string {
  const lines = _linesOf(body.startsWith("\n") ? body.slice(1) : body);
  const contentLines = _dropSkillCommandLine(lines, skillCommand);
  return _withTrailingNewline(contentLines.join("\n"));
}

function _dropSkillCommandLine(lines: string[], skillCommand: string): string[] {
  if (lines[0]?.trim() !== skillCommand) return lines;
  const afterCommand = lines.slice(1);
  if (afterCommand[0] !== "") return afterCommand;
  return afterCommand.slice(1);
}

function _withTrailingNewline(text: string): string {
  if (text.length === 0 || text.endsWith("\n")) return text;
  return `${text}\n`;
}

function _linesOf(text: string): string[] {
  const withoutTrailingNewline = text.endsWith("\n") ? text.slice(0, -1) : text;
  if (withoutTrailingNewline.length === 0) return [];
  return withoutTrailingNewline.split("\n");
}

interface PromptParts {
  frontmatter: string;
  body: string;
}

export class MissingFrontmatterError extends Error {
  readonly promptPath: string;

  constructor(promptPath: string) {
    super(`${promptPath} is missing frontmatter`);
    this.name = "MissingFrontmatterError";
    this.promptPath = promptPath;
  }
}

export class UnclosedFrontmatterError extends Error {
  readonly promptPath: string;

  constructor(promptPath: string) {
    super(`${promptPath} has unclosed frontmatter`);
    this.name = "UnclosedFrontmatterError";
    this.promptPath = promptPath;
  }
}
