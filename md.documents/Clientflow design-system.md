# 08 — ClientFlow Design System

## 1. Purpose

This document defines the visual identity, design tokens, component specifications and interface standards for ClientFlow.

ClientFlow should have a minimal, professional and approachable SaaS interface designed for small creative agencies managing clients, projects and teams.

The design direction draws inspiration from:

- **Asana:** Dashboard organisation, project views and information hierarchy.
- **Linear:** Minimal interface, restrained visual elements and clean interactions.
- **Teamwork:** Client-project management patterns and overall interface presentation.

These products are references, not templates. ClientFlow must have its own visual identity, typography, colours and component styling.

## 2. Brand identity

**Product name:** ClientFlow

**Brand personality:**
- Professional
- Clear
- Calm
- Organised
- Approachable
- Reliable

**Visual direction:** Minimal, structured and modern. Avoid excessive gradients, unnecessary illustrations, oversized decorative elements and loud colours.

The interface should prioritise information, usability and clarity.

## 3. Colour system

Use a restrained blue and teal-based identity. Blue communicates trust and reliability, while teal provides a distinct accent for interactive elements and highlights.

### Brand colours

| Token | Hex | Usage |
|---|---|---|
| Primary | `#315EFB` | Primary actions, active navigation, links |
| Primary Hover | `#244BDA` | Hover state for primary actions |
| Primary Subtle | `#EEF2FF` | Selected items and subtle highlights |
| Accent | `#18A999` | Secondary highlights and selected indicators |
| Accent Subtle | `#E7F7F4` | Subtle accent backgrounds |

Do not use the accent colour everywhere. The primary colour should remain the dominant brand colour.

### Light theme

| Token | Hex | Usage |
|---|---|---|
| Background | `#F7F8FA` | Main application background |
| Surface | `#FFFFFF` | Cards, panels and modals |
| Surface Secondary | `#F1F3F6` | Secondary surfaces |
| Border | `#E5E7EB` | Dividers and component borders |
| Text Primary | `#172033` | Main text and headings |
| Text Secondary | `#667085` | Supporting text |
| Text Muted | `#98A2B3` | Hints and less prominent information |

### Dark theme

| Token | Hex | Usage |
|---|---|---|
| Background | `#111318` | Main application background |
| Surface | `#191D25` | Cards, panels and modals |
| Surface Secondary | `#222733` | Secondary surfaces |
| Border | `#303744` | Dividers and component borders |
| Text Primary | `#F2F4F7` | Main text and headings |
| Text Secondary | `#A5ADBA` | Supporting text |
| Text Muted | `#778292` | Hints and less prominent information |

Brand colours should remain recognisable across both themes. Adjust their contrast where necessary for readability.

### Semantic colours

Use semantic colours consistently in both themes.

| Meaning | Colour | Usage |
|---|---|---|
| Success | `#16A36A` | Completed, approved, successful |
| Warning | `#D99018` | Pending, approaching deadline |
| Error | `#D64545` | Failed, overdue, rejected |
| Information | `#3983DB` | Informational messages |

Use appropriately adjusted foreground and background variants for each theme. Never communicate a status through colour alone; include a label or icon.

## 4. Typography

Use two font families throughout the product.

**Headings:** Manrope  
**Body and interface:** Source Sans 3

Do not use Inter or introduce additional typefaces without approval.

### Typography scale

| Style | Size | Weight | Usage |
|---|---:|---:|---|
| Display | 32px | 700 | Major dashboard figures or page introductions |
| H1 | 28px | 700 | Main page headings |
| H2 | 22px | 650 | Section headings |
| H3 | 18px | 600 | Card and panel headings |
| H4 | 16px | 600 | Smaller section headings |
| Body Large | 16px | 400 | Prominent body text |
| Body | 14px | 400 | Default interface text |
| Body Medium | 14px | 600 | Labels and emphasized text |
| Small | 12px | 400 | Metadata and supporting information |
| Button | 14px | 600 | Button labels |

Use a line height of approximately 1.5 for body text and 1.2–1.3 for headings.

Avoid excessively small text. Important information should remain comfortably readable.

## 5. Spacing system

Use a consistent 4px-based spacing scale.

| Token | Value |
|---|---:|
| Space 1 | 4px |
| Space 2 | 8px |
| Space 3 | 12px |
| Space 4 | 16px |
| Space 5 | 20px |
| Space 6 | 24px |
| Space 8 | 32px |
| Space 10 | 40px |
| Space 12 | 48px |
| Space 16 | 64px |

Use 24px as the standard internal card padding and 24–32px as the typical page content spacing. Adjust for smaller screens.

## 6. Corner radius

| Component | Radius |
|---|---:|
| Small controls | 6px |
| Inputs and buttons | 8px |
| Cards and panels | 10px |
| Modals and dialogs | 12px |
| Pills and status badges | 999px |

Keep corners restrained and consistent. Avoid excessively rounded cards and buttons.

## 7. Shadows and borders

Use subtle shadows. Most interface elements should be separated through background contrast and borders rather than heavy elevation.

Suggested shadow tokens:

- Small: `0 1px 2px rgba(16, 24, 40, 0.05)`
- Medium: `0 4px 12px rgba(16, 24, 40, 0.08)`
- Large: `0 12px 32px rgba(16, 24, 40, 0.12)`

Use shadows primarily for dropdowns, floating menus, popovers and modals.

Cards should generally use a thin border instead of a prominent shadow.

Define appropriate shadow values for dark mode rather than reusing light-theme shadows unchanged.

## 8. Layout and application structure

ClientFlow should use a structured application shell.

### Sidebar

- Fixed-width desktop sidebar: approximately 240px.
- Collapsed sidebar: approximately 72px.
- Full-height navigation.
- Workspace identity at the top.
- Main navigation grouped into clear sections.
- Account and theme controls near the bottom.
- Active navigation item should use a subtle primary-colour background and clear text contrast.

Navigation items should include icons and labels. Do not rely on icons alone when the sidebar is expanded.

### Main content

- Flexible content area.
- Desktop page padding: 32px.
- Tablet page padding: 24px.
- Mobile page padding: 16px.
- Use consistent page headings, descriptions and primary actions.
- Avoid unnecessary horizontal scrolling.

### Dashboard

The dashboard should provide a clear overview of workspace projects and deadlines.

Use:
- Summary cards for relevant project metrics (total, active, completed, upcoming deadlines).
- Recent projects.
- Project progress information.
- Upcoming deadlines.

Dashboard cards should have consistent padding, typography and alignment.

Use the Asana reference for information organisation, not its exact visual styling.

### Project views

Support the following project presentation patterns in V1:

- List view
- Board view
- Project overview and details (including progress, due date, client name, and assigned team member)

*(Individual task management, subtasks, and task-level assignments are excluded from V1.)*

Keep view-switching controls easy to locate. Use clear labels and active states.

### Tables

Tables should prioritise readability.

- Header text: 12–13px, medium or semibold.
- Body text: 14px.
- Row height: approximately 52–56px.
- Use subtle horizontal dividers.
- Maintain consistent column alignment.
- Provide clear empty states.
- Avoid excessive vertical and horizontal borders.

## 9. Component specifications

### Buttons

| Type | Height | Horizontal padding |
|---|---:|---:|
| Small | 32px | 12px |
| Medium | 40px | 16px |
| Large | 44px | 20px |

Button types:
- Primary
- Secondary
- Outline
- Ghost
- Destructive

Every button must have hover, focus, active and disabled states.

Use clear action labels such as "Create project", "Invite member" and "Save changes".

### Form controls

| Property | Specification |
|---|---|
| Standard height | 44px |
| Minimum touch target | 44px |
| Border radius | 8px |
| Horizontal padding | 12px |
| Label size | 14px |
| Input text | 14px |
| Border | 1px solid |
| Focus state | Visible primary-colour outline |

Form controls should include:
- Text input
- Email input
- Password input
- Textarea
- Select
- Checkbox
- Radio button
- Toggle

Use consistent labels, helper text, validation messages and error states.

Do not use placeholder text as a replacement for field labels.

### Cards

- Standard padding: 20–24px.
- Border radius: 10px.
- Border: 1px solid border token.
- Background: surface token.
- Avoid unnecessary shadows.

Cards should have a clear heading, content area and optional action area.

### Modals

- Medium modal width: approximately 480px.
- Large modal width: approximately 640px.
- Padding: 24px.
- Border radius: 12px.
- Clear title and description.
- Visible close action.
- Actions aligned consistently at the bottom.

On smaller screens, modals should adapt to available viewport width.

### Status badges

Use compact badges with subtle tinted backgrounds.

Examples:
- Not started
- In progress
- In review
- Completed
- On hold
- Pending
- Revoked
- Expired
- Overdue

Use semantic colour tokens and readable text. Do not rely on colour alone.

### Dropdowns and menus

- Clear item labels.
- Consistent icon alignment.
- Comfortable vertical spacing.
- Visible hover and selected states.
- Appropriate elevation and border.
- Close predictably after selection where appropriate.

## 10. Theme switching

ClientFlow must support both light and dark themes.

Provide a theme control in the user account or application settings area.

Theme options:
- Light
- Dark
- System

The System option should follow the operating system preference.

Requirements:
- Every screen must support both themes.
- Every component must have corresponding light and dark styles.
- Charts, tables, forms, modals, menus and status badges must remain readable in both themes.
- Theme switching must update the entire interface consistently.
- Persist the user's selected preference.
- Avoid flashes of the wrong theme during application loading.

Do not implement dark mode by simply inverting colours. Use the defined dark-theme tokens.

## 11. Responsive behaviour

### Desktop
- Full sidebar.
- Dashboard cards arranged in appropriate columns.
- Tables use available content width.
- Project views display their full controls.

### Tablet
- Sidebar may collapse.
- Dashboard cards reduce columns.
- Tables may use horizontal scrolling when necessary.
- Forms and modals adapt to available width.

### Mobile
- Use a compact navigation pattern.
- Stack dashboard cards vertically.
- Keep primary actions easy to access.
- Avoid cramped tables; use suitable alternative layouts where necessary.
- Ensure all interactive controls have comfortable touch targets.

## 12. Accessibility and interaction

- Maintain sufficient text and control contrast.
- Provide visible keyboard focus states.
- Use semantic HTML elements.
- Ensure interactive elements are keyboard accessible.
- Use accessible labels for icon-only controls.
- Do not use colour as the only way to communicate meaning.
- Provide clear validation and error feedback.
- Respect reduced-motion preferences.

Use subtle transitions, generally around 150–200ms. Avoid unnecessary animation.

## 13. Icons

Use Lucide icons throughout the application.

- Use outline-style icons.
- Default icon size: 18–20px.
- Use consistent stroke weight.
- Avoid mixing icon libraries.
- Pair unfamiliar icons with text labels.

## 14. Mood board reference

The project contains a dedicated mood board folder:

`Images/` (currently containing `Images/Moodboard (1).png`)

The user may add visual references to this folder.

Before implementing or styling a screen, inspect the available mood board references and use them to guide the relevant visual decisions.

The mood board should inform:
- Screen composition.
- Dashboard presentation.
- Card arrangements.
- Navigation styling.
- Table and project-view presentation.
- Visual density.
- Component appearance.

The mood board must complement this design system, not replace its defined design tokens or functional requirements.

Do not invent a completely different visual direction when references are available.

## 15. Implementation instructions for Antigravity

1. Treat this document as the primary design-system specification.
2. Implement reusable design tokens rather than scattering raw colour values throughout components.
3. Use CSS variables or an equivalent centralised token structure for light and dark themes.
4. Build reusable components for buttons, inputs, cards, badges, tables, dropdowns and modals.
5. Ensure both themes are supported from the beginning.
6. Inspect the mood board folder before implementing relevant screens.
7. Maintain consistent typography, spacing, sizing and component behaviour.
8. Do not introduce new fonts, colours or component styles without a clear reason.
9. Do not sacrifice accessibility for visual similarity to a reference.
10. Test the interface at desktop, tablet and mobile widths.

## 16. Design system completion criteria

The design system is considered implemented when:

- Brand colours and semantic tokens are centralised.
- Manrope and Source Sans 3 are correctly applied.
- Light and dark themes work across the application.
- Users can switch between Light, Dark and System preferences.
- Reusable components follow the documented specifications.
- Responsive layouts work across supported screen sizes.
- Interactive and validation states are consistently implemented.
- The mood board has been consulted during relevant screen implementation.
- No major screen introduces an unrelated visual style.

**End of design system specification.**