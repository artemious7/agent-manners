---
type: llm
focus: last_message
weight: 1
---

PASS if it starts with a Step 1 header with its title.
PASS if the step body contains a question for the user.
FAIL if the header or the question is missing.
FAIL if it contains a Say Next footer.

Good example:

> # Step 1. Choose the formatter
>
> Question: Should `format_usd` or `format_money` become `format_price`?

