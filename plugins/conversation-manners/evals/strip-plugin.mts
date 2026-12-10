import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, join } from "node:path";

const PROMPT_FILE_NAME = "prompt.md";
const FRONTMATTER_OPEN = "---\n";
const FRONTMATTER_CLOSE = "\n---\n";

export function stripPlugins(root: string): void {
  for (const entry of readdirSync(root, { recursive: true })) {
    const relativePath = String(entry);
    if (basename(relativePath) !== PROMPT_FILE_NAME) continue;
    _stripPlugins(join(root, relativePath));
  }
}

function _stripPlugins(promptPath: string): void {
  const prompt = _splitFrontmatter(promptPath, readFileSync(promptPath, "utf8"));
  const frontmatter = prompt.frontmatter
    .split("\n")
    .filter((line) => !line.startsWith("plugins:"))
    .join("\n");
  writeFileSync(promptPath, `${FRONTMATTER_OPEN}${frontmatter}${FRONTMATTER_CLOSE}${prompt.body}`);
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
