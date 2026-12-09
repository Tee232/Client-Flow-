# ClientFlow — Design System
**Version 2.0 | Visual Colour Foundation**

## 1. Design Direction

ClientFlow uses a warm, contemporary creative-studio aesthetic. The visual identity combines muted plum, burnt orange, warm neutrals and earthy dark surfaces.

The interface should feel professional, creative, calm and refined.

## 2. Colour Tokens

### Light Mode

| Token | Hex Code | Usage |
|---|---|---|
| Primary | `#4A3542` | Primary brand elements, active navigation, selected states |
| Primary Hover | `#604553` | Primary hover states |
| Accent | `#D96B3B` | Primary CTAs, important actions |
| Accent Hover | `#BF572E` | CTA hover states |
| Canvas Background | `#F7F4F0` | Main workspace background |
| Surface | `#FFFFFF` | Cards, tables, modals, dropdowns |
| Surface Elevated | `#F0EBE5` | Hover states, nested panels |
| Text Primary | `#292321` | Headings and primary content |
| Text Secondary | `#655B55` | Descriptions and supporting content |
| Text Muted | `#91857D` | Placeholders and timestamps |
| Border Subtle | `#E2DAD2` | Dividers and card outlines |
| Border Strong | `#CFC3B9` | Input borders and emphasis |
| Focus Ring | `#A66B52` | Keyboard focus indicators |

### Dark Mode

| Token | Hex Code | Usage |
|---|---|---|
| Primary | `#D49A7E` | Active navigation and selected states |
| Primary Hover | `#E2B49D` | Primary hover states |
| Accent | `#F08A55` | Primary CTAs and important actions |
| Accent Hover | `#F5A477` | CTA hover states |
| Canvas Background | `#191715` | Main workspace background |
| Surface | `#24211F` | Cards, tables, modals, dropdowns |
| Surface Elevated | `#302B27` | Hover states and nested panels |
| Text Primary | `#F3EDE7` | Headings and primary content |
| Text Secondary | `#C2B6AC` | Descriptions and supporting content |
| Text Muted | `#92877E` | Placeholders and timestamps |
| Border Subtle | `#403932` | Dividers and card outlines |
| Border Strong | `#594D44` | Input borders and emphasis |
| Focus Ring | `#D49A7E` | Keyboard focus indicators |

## 3. Semantic Status Colours

Use consistent status colours in both themes. Status backgrounds should remain subtle, with readable text and icons.

| Status | Light Text | Light Background | Dark Text | Dark Background |
|---|---|---|---|---|
| Success | `#247547` | `#E5F2E9` | `#82C99B` | `#263E30` |
| Warning | `#966019` | `#F8EEDB` | `#E9BD72` | `#493A25` |
| Danger | `#B23A35` | `#F9E8E5` | `#F18B83` | `#4B2927` |
| Information | `#39766F` | `#E5F0ED` | `#83BEB5` | `#263D39` |

## 4. Typography

| Element | Font |
|---|---|
| Headings | Manrope |
| Body text | Source Sans 3 |
| Form labels | Source Sans 3 |
| Buttons | Source Sans 3 |
| Tables | Source Sans 3 |

Use clear typographic hierarchy, restrained font weights and readable line heights.

## 5. Design Principles

- Use burnt orange selectively for important actions, not every interactive element.
- Use muted plum for brand identity and active interface states.
- Keep light mode warm and spacious rather than stark white.
- Keep dark mode warm charcoal rather than pure black or blue-tinted surfaces.
- Avoid neon colours, purple-blue gradients, glows and excessive decorative effects.
- Avoid excessive cards, rounded containers and pill-shaped elements.
- Use subtle borders and consistent spacing to establish hierarchy.
- Maintain consistent buttons, tables, dropdowns, drawers, modals and action menus throughout the application.
- Ensure accessible text contrast and clear interaction states in both themes.

## 6. Theme Behaviour

Support three appearance preferences:

- **Light:** Uses the light colour tokens.
- **Dark:** Uses the dark colour tokens.
- **System:** Automatically follows the operating system appearance preference.

All components must use the appropriate theme tokens. Do not introduce independent colours that conflict with this design system.

**Implementation rule:** This document is the source of truth for ClientFlow's visual colour foundation. Existing components should use these tokens consistently.