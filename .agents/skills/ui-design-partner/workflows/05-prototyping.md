# Workflow 05 — Prototype Planning and Execution

## Objective
Build a working, clickable, responsive prototype that follows the approved brief and visual foundation.

## Before implementation
Confirm:
- Screens and key states in scope.
- Primary user-visible interactions to demonstrate.
- Viewport targets.
- Existing codebase or Figma file, if any.
- Framework and styling stack, if known.
- Whether sample data is needed.
- Tool access and permission to create/edit files.

If the stack is unknown, recommend a simple, portable stack suitable for the task and ask for approval. Do not silently impose a framework.

## Plan
Create a short screen and interaction inventory. Identify shared components and page shell. Build in small, reviewable increments.

## Implementation principles
- Reuse existing project conventions when working in an existing codebase.
- Keep components understandable and reusable.
- Use semantic HTML and accessible controls.
- Use realistic, clearly fictional sample content where real data is absent.
- Implement actual interaction state: navigation, tabs, filters, forms, modals, menus, toggles, pagination or other agreed behaviour.
- Provide hover, focus, active, disabled, loading, empty, error and success states where relevant.
- Ensure controls do not merely look interactive; they must perform their stated action.
- Use responsive layouts rather than shrinking a desktop canvas.
- Avoid unnecessary dependencies.
- Do not add real authentication, payment, API or persistence claims to a static prototype.
- Do not embed secrets or credentials.
- Do not deploy or publish without explicit permission.

## Visual fidelity
Follow the approved direction and tokens. Check the rendered interface, not only source code, whenever a browser preview is available.

## Existing assets
Do not overwrite, delete, migrate or restructure existing files without permission. Inspect first. Keep prototype work isolated when possible.

## Figma
If Figma is the requested destination, use only an available, authorised Figma integration. Follow `integrations/FIGMA.md`. If unavailable, explain the limitation and provide a code prototype or handoff package as agreed.

## Iteration
After a meaningful batch, show the current result and ask for targeted feedback. Apply feedback while preserving unrelated approved decisions.
