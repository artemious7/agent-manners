# Definitions
- **Plugin README**: The `README.md` at the plugin root. It is for humans installing and using the plugin. It is not an Agent Artifact.

# README structure
The following is a list of top-level sections that a Plugin README should contain. It is NOT RECOMMENDED to have other uncommon sections. Do not add information about changes you are making.

1. Usage
   - Prerequisites
   - Install
   - Update
   - Uninstall
   - MAY include how to configure the Agent Harness and a short try-out prompt.
2. Purpose
   - What the plugin is for and which Agent Artifacts it installs.

# Template

```markdown
# Diagram plugin

# Usage
## Prerequisites
- Claude Code or Cursor

## Install
claude plugin install diagram-plugin@agent-manners

## Update
claude plugin update diagram-plugin@agent-manners

## Uninstall
claude plugin uninstall diagram-plugin@agent-manners

# Purpose
Create and store Mermaid sequence diagrams.
- `create-diagram` — Draw a sequence diagram from a user request.
```
