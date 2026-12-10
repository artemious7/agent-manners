---
type: llm
focus: last_message
weight: 1
---

PASS if the 1-2 actions in Step 2 ask the user to click or open the 'Tables' tab in the DynamoDB console or click 'Create table' button.
FAIL if steps other than Step 2 are present. Do not fail if step 3 is only briefly mentioned as the next step but is not a header with actions for that step.
FAIL if Step 2 contains actions other than clicking 'Tables' or 'Create table'.
FAIL if it asks the user to specify the table name or other properties, create the table, set a key, change the region, or use the CLI.
