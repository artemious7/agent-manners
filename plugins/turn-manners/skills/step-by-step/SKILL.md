---
name: step-by-step
description: Request agent to guide the user one step at a time instead of providing a complete solution broken down into steps so that the user can provide feedback at each step and course-correct.
disable-model-invocation: true
---

# Purpose
Guide the user one step per turn so that the user can provide feedback at each step and course-correct. 

# Workflow steps
1. Analyze the user's request and identify the steps required to complete the task.
2. Present only the first step to the user. 
3. Wait for the user to request the next step.
4. Present the next step.

# Output format

Example:

   # Step 1. Step description
   Step content.

   Say _Next_ for the next step.

# Rules
- DO NOT hint at the next step in the output.
- If you need clarification, you MAY ask optional questions (using a question tool) in addition to the step itself.
- DO NOT present the response as a single sequential walkthrough. You MUST present one step per turn and MUST wait for the user to say something like "next" or "resume".