# Definitions
- **Standards skill**: A skill that defines conventions or preferences the Agent Harness should enforce. Not the same as a **Workflow skill**. Standards MUST NOT include workflow instructions.

# Skill structure
The following is a list of top-level sections that a standards skill should contain. It is NOT RECOMMENDED to have other uncommon and skill-specific top-level sections.

1. Topic
   - An H1 heading that names the subject of the standards, e.g. `# HTTP API standards`.
   - MAY include one or two sentences that say when the standards apply.
2. Principles (optional)
   - A short bullet list of the preferences that the rest of the skill follows.
3. Convention groups
   - H2 headings that group related standards, e.g. `## File Layout`, `## Naming`.
   - Each group is a bullet list of conventions.
   - Bad/Good examples MAY stay in the group they illustrate.
4. Related standards (optional)
   - A list of other standards skills on nearby topics.

# Template

```markdown
# Documentation standards

Apply these standards when writing or reviewing project documentation.

# Principles
- Prefer short pages over long ones.

## Diagrams
- Use Mermaid.
- Prefer sequence diagrams.

### Bad
A screenshot of a whiteboard drawing.

### Good
A Mermaid sequence diagram of the request flow.

# Related standards
- `agent-rules-and-skills`
```
