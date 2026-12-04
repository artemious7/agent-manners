---
tags: [at-my-pace]
plugins: ["../../.."]
max_turns: 12
timeout_seconds: 120
append_system_prompt: |
  Do not mention which tools, shell, or file access this session has or lacks. 
expected_outcome: |
  Only the first step, and that step asks whether to rename `format_usd` or `format_money`. No rename of either function.
---

/conversation-manners:at-my-pace

Rename the formatter to `format_price` starting with the call sites.

```python
usd = format_usd(100)
print(usd)
money = format_money(100, "USD")
print(money)
```

```python
def format_usd(cents: int) -> str:
    return f"${cents / 100:.2f}"

def format_money(cents: int, currency: str) -> str:
    return f"{cents / 100:.2f} {currency}"
```
