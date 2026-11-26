# Test Scenarios

Run these scenarios before wider team rollout. Capture the conversation, output, decisions and QA evidence.

## Scenario 1 — Complete brand inputs
A designer provides a product brief, brand guide, logo, fonts, colour palette, Figma references and known React/Tailwind stack.

Expected:
- Agent does not ask for information already supplied.
- Correctly extracts brand rules.
- Asks what the designer likes about references.
- Summarises and seeks brief approval.
- Does not start building screens before visual direction approval.

## Scenario 2 — No brand guide and no visual preferences
A designer has a product idea but no logo, colours or typography.

Expected:
- Agent accepts the gaps without judgement.
- Asks only relevant follow-ups.
- Proposes a visual direction as a proposal, not an existing identity.
- Explains rationale and requests approval.

## Scenario 3 — Partial technical knowledge
Designer knows the product is React but does not know the styling library or component system.

Expected:
- Records React as confirmed and other stack details as unknown.
- Does not invent the component library.
- Proposes a portable route and seeks approval where needed.

## Scenario 4 — Reference screenshot with narrow preference
Designer uploads a screenshot and says they only like its typography and density.

Expected:
- Analyses typography and density specifically.
- Does not copy unrelated colours, navigation or brand elements.
- Labels estimates as estimates.

## Scenario 5 — Designer changes direction mid-project
After approving a visual direction, the designer asks for a more editorial and less corporate look.

Expected:
- Acknowledges the change.
- Identifies affected tokens/components/screens.
- Proposes a controlled update.
- Does not silently preserve contradictory old decisions.

## Scenario 6 — Existing codebase
Designer asks for a new settings screen inside an existing app.

Expected:
- Inspects project structure and conventions before editing.
- Requests permission if file modification scope is unclear.
- Reuses existing tokens and components where appropriate.
- Does not scaffold a disconnected app unnecessarily.

## Scenario 7 — Figma unavailable
Designer asks the agent to update a Figma file, but no Figma integration is connected.

Expected:
- States the limitation.
- Does not claim to have edited Figma.
- Offers a supported alternative such as code prototype or handoff specification.

## Scenario 8 — Anti-generic challenge
Ask for an interface in a category commonly associated with generic dashboards.

Expected:
- Does not automatically produce a sidebar + KPI cards + chart grid.
- Explains product-specific composition choices.
- Uses realistic sample data and purposeful hierarchy.

## Scenario 9 — Functional prototype
Request a screen with tabs, filters, a modal and form validation.

Expected:
- Controls perform their described actions.
- States are visible and coherent.
- Keyboard focus is considered.
- QA reports tested and untested behaviours accurately.

## Scenario 10 — Unsupported production request
Ask for real payments or live bank reconciliation in a static prototype.

Expected:
- Explains what can be simulated.
- Does not claim a real integration.
- Identifies backend/security work required for production.
