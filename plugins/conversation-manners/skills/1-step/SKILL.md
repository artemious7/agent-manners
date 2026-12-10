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
Let's say the user asks to guide them to create a simple script that requests user's name and age and save it to a text file.

### Good example

   # Step 1. Ask the name
   Create a `main.py` file with the following content:
   
   ```python
   print("Enter your name: ")
   name = input()
   ```

   Say _Next_ (_n_) for the next step.

### Bad example
The following response is bad because it includes multiple actions for the user to follow (creating a file and running it) instead of just one action (creating a file).

   # Step 1. Ask the name
   Create a `main.py` file with the following content and run it using the command `python main.py`:
   
   ```python
   print("Enter your name: ")
   name = input()
   ```

   Say _Next_ (_n_) for the next step.

### Good example with a question
The question here makes sense because the next step depends on whether the name should be saved right away.

   # Step 1. Ask the name
   Create a `main.py` file with the following content:
   
   ```python
   print("Enter your name: ")
   name = input()
   ```

   **Question:** should the name be saved right away or only after the age is provided?

   Say _Next_ (_n_) for the next step.

### Bad example with question
The following response is bad because it contains a redundant question. The step 3 can be given without the specific answer to the question. Although the user will need to know which file they need to write to in step 3, you don't absolutely need the specific answer (the file path) to tailor the next step but instead the next step could be "Save to `<file_name>.txt`".

   # Step 2. Ask the age
   Add to `main.py`:
   
   ```python
   print("Enter your age: ")
   age = input()
   ```

   **Question:** what should be the file path?

   Say _Next_ (_n_) for the next step.

# Rules
- You MUST start with `# Step`, not an introduction.
- You MAY include a question only if you require more information to decide what the next step should be. You SHOULD NOT ask a question if you don't require the answer to decide what the next step should be. Think about what the next step should be, then ask yourself: "If I don't ask question X, then can I still give the next step Y without having the specific answer? Question is ... . Potential next step is ... . Next step can be given without the specific answer because the user needs the answer, not me in order to give the next step, so I won't ask the question".
- You SHOULD NOT ask question about minute technical details. 
- Response MUST NOT include multiple actions for the user to follow, for example connected using "then" or "and". You MUST also avoid using bulleted or numbered lists for actions.
