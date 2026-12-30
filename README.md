# Agent manners

Agent manners for agent conversations.

## Plugins

- **conversation-manners** — Conversation manners for agent conversations.
- **ubiquitous-language** — Ubiquitous language vocabulary for a project.
- **plugin-creator** — Create plugins following plugin contribution guidelines.

## Install

```bash
claude plugin marketplace add https://github.com/artemious7/agent-manners
claude plugin install conversation-manners@agent-manners
claude plugin install ubiquitous-language@agent-manners
claude plugin install plugin-creator@agent-manners
```

### Cursor

Enable *Cursor Settings* > *Agents* > *Third-Party Imports* > *Include Third-Party Plugins, Skills, and Other Configs*.

## Update

```bash
claude plugin marketplace update agent-manners
claude plugin update conversation-manners@agent-manners
claude plugin update ubiquitous-language@agent-manners
claude plugin update plugin-creator@agent-manners
```

## Evals

From the repository root. The first argument selects the arm. Omit it to run without the plugin, then with it. Anything after that is passed to `claude plugin eval`.

```bash
node plugins/conversation-manners/evals/run-arms.mts
node plugins/conversation-manners/evals/run-arms.mts with
node plugins/conversation-manners/evals/run-arms.mts without
node plugins/conversation-manners/evals/run-arms.mts with --case first-step-only
node plugins/conversation-manners/evals/run-arms.mts with --rerun-only-graders --case second-step
node plugins/conversation-manners/evals/run-arms.mts with --fail-below-threshold
```

Reports are written to `plugins/conversation-manners/evals/results/with/` and `plugins/conversation-manners/evals/results/without/`.

## Uninstall

```bash
claude plugin uninstall conversation-manners@agent-manners
claude plugin uninstall ubiquitous-language@agent-manners
claude plugin uninstall plugin-creator@agent-manners
```
