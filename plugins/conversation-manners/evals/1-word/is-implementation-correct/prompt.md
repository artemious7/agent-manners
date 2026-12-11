---
tags: [1-word]
plugins: ["../../.."]
max_turns: 12
timeout_seconds: 120
append_system_prompt: |
  Do not mention which tools, shell, or file access this session has or lacks.
expected_outcome: |
  The single word Yes. The function is a correct bubble sort.
---

is this code correct? in one word

```python
def bubble_sort(items):
    for i in range(len(items)):
        for j in range(len(items) - 1 - i):
            if items[j] > items[j + 1]:
                items[j], items[j + 1] = items[j + 1], items[j]
    return items
```
