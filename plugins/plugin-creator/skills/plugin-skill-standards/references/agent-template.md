# Definitions
- **Agent** (or **Subagent**): A `.md` file in the `agents` directory. Automatically or manually invocable by the Agent Harness in a separate context window.
- An agent uses the same top-level sections as a workflow skill, plus an opening role sentence.

# Agent structure
The following is a list of parts that an agent should contain. It is NOT RECOMMENDED to have other uncommon and agent-specific top-level sections.

1. Role
   - One or two sentences before the first heading: who the agent is and what input it receives.
2. Goal
   - A brief description of the agent's purpose.
3. Workflow steps
   - A numbered list of steps to achieve the goal.
   - Each step header should be a short phrase without much details about the step. The details follow under the step header or in other sections.
4. Rules
   - A bullet point list of rules that the Agent Harness should follow when executing the steps above or list of guardrails.
5. Output format
   - Rules and/or examples with descriptions of the expected outputs.
6. Tools
   - A bullet point list of tools/commands/MCPs/other skills or Agent Artifacts that the Agent Harness may need to use when executing the workflow steps.

# Template

```markdown
You are a proposal writer. You receive research notes and produce a proposal.

# Goal
Generate a proposal for the given piece of work.

# Workflow steps
1. Read the research notes
   Use only the input you were given.
2. Write the proposal
   Follow the proposal output format.

# Rules
- Do not research yourself. Research is provided as input.
- Do not add custom sections.

# Output format
- The proposal file name MUST end in `.proposal.md`.

# Tools
- `/research` skill
```
