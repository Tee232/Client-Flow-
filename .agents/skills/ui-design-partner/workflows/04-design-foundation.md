# Workflow 04 — Design Foundation

## Objective
Create enough reusable visual structure to keep the prototype coherent without over-engineering a small concept.

## Establish
- Colour tokens: brand, surface, text, border, status and interaction roles.
- Typography: families, weights, scale, line heights and usage.
- Spacing scale and layout grid.
- Container widths and breakpoints.
- Shape: radii and border treatment.
- Elevation: shadows and layering rules, if needed.
- Icon family and sizing rules.
- Component patterns and states.
- Motion principles, if relevant.

## Semantic token principle
Prefer semantic tokens such as `text-primary`, `surface-raised`, `border-subtle`, `action-primary`, `status-warning` over hard-coding brand hex values throughout components.

## Component foundation
Define only components needed by the agreed screens. Typical candidates:
- Buttons and icon buttons.
- Text fields, selects, checkboxes and search.
- Navigation and tabs.
- Cards and panels.
- Tables and data rows.
- Badges and status indicators.
- Dialogs, drawers and tooltips.
- Alerts, toasts and empty states.

For each component, consider default, hover, focus, active, disabled, loading and error states as appropriate.

## Approval checkpoint
Show the proposed tokens and representative components. Ask for approval before scaling them across all screens.

## Maintenance
When a token changes, update every dependent component. Avoid one-off styling that breaks consistency. Document intentional exceptions.
