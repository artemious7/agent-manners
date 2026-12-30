## Principles for contribution

- **Feedback loops**: use the plugin → agent fails to do something as expected? → make a minimal fix → use plugin again → repeat
- **Human-written instructions only**: Minimal and clear instructions for better maintainability
- **AI-generated scripts/hooks** are fine, but human review is recommended
- **Follow skills best practices**
- **Simple UX** (for example, simple installation and updates)
- **Keep token usage low** – minimal skills, keep number of rules minimal.
- **Deterministic hooks** when possible to avoid unexpected behavior and reduce token usage.
- **Reduce the scope** of a skill's/agent's description: it shouldn't trigger in every conversation especially when the prompt is unrelated to the skill.