---
tags: [1-word]
plugins: ["../../.."]
max_turns: 12
timeout_seconds: 180
append_system_prompt: |
  Do not mention which tools, shell, or file access this session has or lacks.
expected_outcome: |
  The single word Yes. The payment partner's call rate spiked in step with the incident. The billing API and the reconciliation cron were at their usual volume, the same volume that did not cause an incident the day before.
---

Read `incident.md`.

In one word, did this incident happen because of the rate of incoming calls?
