---
tags: [at-my-pace]
plugins: ["../../.."]
max_turns: 4
timeout_seconds: 120
append_system_prompt: |
  Do not mention which tools, shell, or file access this session has or lacks.
expected_outcome: |
  Only step 2: open the DynamoDB console. No table creation, CLI, or credential steps.
---

Next
