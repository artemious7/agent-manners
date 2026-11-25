---
name: create-ubiquitous-language
description: Use when asked to create ubiquitous language vocabulary for a project.
disable-model-invocation: true
---

# Workflow steps
1. **Scan** the codebase, tests, API definitions, in-repo documentation, public documentation, and the glossaries for commonly used **terms**.
2. **Generate** the ubiquitous language vocabulary for the repo according to the schema and write it to the file.
3. Add to repo's `AGENTS.md` a short **instruction to always use** the ubiquitous language in agent responses, documentation, code, tests, etc.  

# Rules
- Ubiquitous language SHOULD not include business rules.
- You SHOULD NOT include terms that are self-explanatory and obvious.
- Symlink `AGENTS.md` to `CLAUDE.md`.  

# Tools
- Ubiquitous language file path in project: `definitions/ubiquitous-language.yaml`

# Output format
**Schema**: @references/ubiquitous-language.schema.json  
**Example**: @references/ubiquitous-language.example.yaml 


