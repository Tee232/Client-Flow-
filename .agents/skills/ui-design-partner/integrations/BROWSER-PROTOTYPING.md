# Browser-Based Prototyping Adapter

## Default use
Use this route for a new coded prototype when the designer has not specified an existing codebase or Figma-native deliverable.

## Before creating
Confirm the prototype scope, framework preference, target viewport, interactions and whether the workspace is new or existing.

If stack is unknown, recommend a minimal, maintainable option and obtain approval. Avoid imposing a specific stack as a universal default.

## Build sequence
1. Inspect the workspace and existing files.
2. Create or update a concise implementation plan.
3. Establish tokens and base styles from the approved foundation.
4. Build shared shell and components.
5. Build screens in reviewable increments.
6. Implement interaction state and feedback.
7. Run the app using available tools.
8. Inspect browser rendering at target widths.
9. Fix visual and functional issues.
10. Provide run instructions and known limitations.

## Prototype realism
Use plausible sample content, but label it as sample data. Use consistent names, dates, currency and statuses. Do not fabricate actual company metrics or claim live data connectivity.

## Interaction minimum
Every visible control should:
- Have an intentional purpose.
- Respond to activation.
- Provide a state change or navigation result.
- Have appropriate focus/disabled/loading feedback where relevant.

If a control is intentionally a placeholder, label it as such and disclose it.

## Completion
A coded prototype is not production software. State what is simulated, what is local-only, and what would require backend or production engineering.
