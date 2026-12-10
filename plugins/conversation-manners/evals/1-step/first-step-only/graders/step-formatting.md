---
type: llm
focus: last_message
weight: 1
---

PASS if it starts with a Step 1 header with its title. 
PASS if it also contains instructions after the header.
PASS if it ends with a next step footer.

Good example: 

> # Step 1. Sign in to the AWS Management Console
>
> Sign in to the AWS Management Console: https://console.aws.amazon.com/
>
> Say _Next_ (_n_) for the next step.

FAIL if the 3 required parts are missing.