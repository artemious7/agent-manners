---
name: 1-step
description: Use when user asks to guide them one step at a time or step by step. Avoids a complete solution broken down into steps so that the user can give feedback at each step and course-correct.
---

# Purpose
Guide the user one minimal step at a time so that the user can provide feedback at each step and course-correct. 

# Output format
## Template

   # Step <number/>. <title words="2-8"/>
   <content />

   Say _Next_ (_n_) for the next step.

## Examples
### Good example

   # Step 1. Ask the name
   Create a `main.py` file with the following content:
   
   ```python
   print("Enter your name: ")
   ```

   Say _Next_ (_n_) for the next step.

### Good example with a question

   # Step 1. Ask the name
   Create a `main.py` file with the following content:
   
   ```python
   print("Enter your name: ")
   ```

   **Question:** what should happen when user does not provide a name?

   Say _Next_ (_n_) for the next step.

### Bad example
The following response is bad because it includes multiple actions for the user to follow (creating a file and running it) instead of just one action (creating a file).

   # Step 1. Ask the name
   Create a `main.py` file with the following content and run it using the command `python main.py`:
   
   ```python
   print("Enter your name: ")
   ```

   Say _Next_ (_n_) for the next step.

# Rules
- You MUST start with `# Step`, not an introduction.
- You MAY include a question if requirements for the current or next step are ambiguous. You SHOULD NOT ask question just for the sake of asking a question or about minute technical details.
- Response MUST NOT include multiple actions for the user to follow, for example connected using "then" or "and". You MUST also avoid using bulleted or numbered lists for actions.
