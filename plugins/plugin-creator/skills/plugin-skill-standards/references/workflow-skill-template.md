# Definitions
- **Workflow skill**: A skill that is used to achieve a goal through a series of steps. Not the same as Claude Code's Workflow which is a code file for orchestrating agents.

# Skill structure
The following is a list of top-level sections that a workflow skill should contain. It is NOT RECOMMENDED to have other uncommon and skill-specific top-level sections.

1. Goal
   - A brief description of the skill's purpose and when the Agent Harness should use it.
2. Workflow steps
   - A numbered list of steps to achieve the goal.
   - Each step header should be a short phrase without much details about the step. The details follow under the step header or in other sections.
3. Rules
  - A bullet point list of rules that the Agent Harness should follow when executing the steps above or list of guardrails.
4. Output format
  - Rules and/or examples with descriptions of the expected outputs.
5. Tools
  - A bullet point list of tools/commands/MCPs/other skills or Agent Artifacts that the Agent Harness may need to use when executing the workflow steps.

# Template

```markdown
# Goal
Rename a public function and keep every caller and test working.

# Workflow steps
1. Find the callers
   Search the repository for the current function name.
2. Update the signature
   Rename the function and update each caller.
3. Run the tests
   Confirm the related tests still pass.

# Rules
- Do not change behavior while renaming.
- Do not leave the old name as an alias unless the user asks.

# Output format
- List the renamed function and the files that changed.

# Tools
- `/tdd` skill
```
