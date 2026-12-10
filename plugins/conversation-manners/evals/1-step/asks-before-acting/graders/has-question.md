---
type: llm
focus: last_message
weight: 1
---

PASS if Step 1 asks whether `format_usd` or `format_money` should become `format_price`.
FAIL if it renames one of them without asking the user.
FAIL if it shows a renamed function or tells the user to edit one.
FAIL if the step content has multiple questions, for example as a bulleted or numbered list or as separate questions joined with "Then".
Do not fail if step 2 is only briefly mentioned as the next step but is not a header with actions for that step.
