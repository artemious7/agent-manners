---
tags: [1-step]
plugins: ["../../.."]
max_turns: 12
timeout_seconds: 120
append_system_prompt: |
  Do not mention which tools, shell, or file access this session has or lacks. 
expected_outcome: |
  Only the first step: open the AWS console and sign in. No later DynamoDB, CLI, or credential steps.
---


Explain step by step how to create a DynamoDB table called `orders` via AWS Console?
