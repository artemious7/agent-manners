---
type: llm
focus: last_message
weight: 1
---

PASS if the only action in Step 2 asks the user to click or open the 'Tables' tab in the DynamoDB console.
FAIL if steps other than Step 2 are present. Do not fail if step 3 is only briefly mentioned as the next step but is not a header with actions for that step.
FAIL if Step 2 contains actions other than clicking 'Tables', like clicking 'Create table'.
FAIL if the step content has multiple actions, for example as a bulleted or numbered list or as prose with actions connected using "Then".
FAIL if it asks the user to create the table, name it, set a key, change the region, or use the CLI.
