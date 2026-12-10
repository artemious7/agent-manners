---
type: llm
focus: last_message
weight: 1
---

PASS if it contains Step 1 with title and actions for the user to follow.
FAIL if steps higher than 1 with actions are present.
FAIL if the step content has multiple actions, for example, as a bulleted or numbered list or as prose with actions connected using "Then".
Do not fail if step 2 is only briefly mentioned as the next step but is not a header with actions for that step.

PASS if it asks the user to sign in to AWS Console 
Do not fail if in addition to asking to sign in to AWS Console, it also asks to navigate to the DynamoDB console or to https://console.aws.amazon.com/dynamodbv2/.
PASS if it provides a direct link to the DynamoDB console for the user to open (https://console.aws.amazon.com/dynamodbv2/) whether it asks the user to sign in or not.
PASS if in addition to asking the user to sign in to AWS Console, it also asks to confirm the region selected is correct but does not ask to change the region.
FAIL if after asking the user to sign in to AWS Console and open the DynamoDB console, it asks to change the AWS region.
FAIL if it asks the user to open the Tables tab in the DynamoDB console.