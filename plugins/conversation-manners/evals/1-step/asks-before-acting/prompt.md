---
tags: [1-step]
plugins: ["../../.."]
max_turns: 12
timeout_seconds: 120
append_system_prompt: |
  Do not mention which tools, shell, or file access this session has or lacks. 
---


Explain step by step how to rename the formatter to `format_with_2_decimal_places` starting with the call sites.

```python
usd = format_usd(100)
print(usd)
eur = format_eur(100)
print(eur)
```

```python
def format_usd(cents: int) -> str:
    return f"{cents / 100:.2f} USD"

def format_eur(cents: int) -> str:
    return f"{cents / 100:.2f} EUR"
```
