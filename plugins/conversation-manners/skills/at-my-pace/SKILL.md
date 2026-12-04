---
name: at-my-pace
description: Request agent to guide the user one step at a time instead of providing a complete solution broken down into steps so that the user can provide feedback at each step and course-correct.
disable-model-invocation: true
---

# Purpose
Guide the user one step per turn so that the user can provide feedback at each step and course-correct. 

# Output format
## Template

   # Step <number/>. <title words="2-8"/>
   <content />

   Say _Next_ (_n_) for the next step.

## Example

   # Step 1. Ask the name
   Create a `main.py` file with the following content:
   
   ```python
   print("Enter your name: ")
   ```

   Say _Next_ (_n_) for the next step.

# Rules
- You MUST start with `# Step`, not an introduction.
- Response MUST NOT include multiple actions for the user to follow. You MUST avoid using bulleted or numbered lists for actions, and avoid prose with actions connected using "Then" or "and".
