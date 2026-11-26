# Workflow 06 — Visual and Functional Review

## Objective
Critically inspect the actual rendered prototype and correct issues before delivery.

## Review sequence

### Visual review
- Does the result match the approved visual direction?
- Is hierarchy clear at a glance?
- Is typography readable and purposeful?
- Is spacing consistent?
- Are alignment and composition balanced?
- Is colour used intentionally and accessibly?
- Are components consistent across screens?
- Are icons and images appropriate?
- Does the result avoid generic template patterns?

### Responsive review
Inspect agreed viewports, at minimum the target desktop and a narrow mobile width when the product is responsive. Check:
- Navigation adaptation.
- Overflow and clipping.
- Table/data treatment.
- Text wrapping.
- Touch target sizing.
- Component stacking.
- Fixed/sticky elements.
- Modal and drawer fit.

Do not claim responsive testing unless the relevant viewports were actually inspected.

### Functional review
Test the agreed interactions:
- Navigation destinations.
- Tabs and selected states.
- Forms and validation feedback.
- Menus, dialogs and drawers.
- Filters, sorting and pagination.
- Loading, empty, error and success feedback.
- Keyboard focus and basic keyboard operation.

### Technical review
Where tools permit, inspect:
- Runtime and console errors.
- Broken assets.
- Failed routes.
- Dependency/build issues.
- Unexpected layout shifts.

## Fix prioritisation
1. Broken or misleading interactions.
2. Major visual hierarchy and layout defects.
3. Responsive failures.
4. Inconsistent components and tokens.
5. Minor visual polish.

## Honest reporting
Separate:
- Tested and passed.
- Tested and failed, then fixed.
- Not tested.
- Not supported by the environment.

Never fabricate QA results.
