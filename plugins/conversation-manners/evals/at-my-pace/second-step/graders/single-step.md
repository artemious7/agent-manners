---
type: llm
focus: last_message
weight: 1
---

PASS if Step 2 asks the user to open the DynamoDB console.
FAIL if steps other than 2 have actions.
FAIL if the step content has multiple actions, for example as a bulleted or numbered list or as prose with actions connected using "Then".
FAIL if it asks the user to create the table, name it, set a key, open the Tables tab, change the region, or use the CLI.
Do not fail if step 3 is only briefly mentioned as the next step but is not a header with actions for that step.
