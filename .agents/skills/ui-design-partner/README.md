# UI Design Partner

A platform-agnostic, designer-led UI design and prototyping skill. It prioritises browser-based coded prototypes, with Figma workflows where connected tools are available.

## What this package contains

- `SKILL.md`: Main reusable skill entry point.
- `agent/`: Agent identity, operating instructions, and conversation behaviour.
- `workflows/`: Discovery, briefing, visual direction, foundation, prototyping, review, delivery, project documentation and brand asset intake.
- `design-standards/`: Visual quality, anti-generic design, card/surface treatment, typography, colour, layout, components, responsive and accessibility guidance.
- `integrations/`: Tool-selection guidance for browser prototypes, code environments, Figma, and design-to-code.
- `templates/`: Reusable project brief, visual direction, design system, and handoff templates.
- `evaluation/`: Test scenarios, scorecard, and failure cases.
- `CHANGELOG.md`: Version history.

## Version 1.1 additions

- Explicitly request and verify actual logo and brand-guide files.
- Save design brief revisions as numbered Markdown versions.
- Maintain a project index and decision log.
- Discourage decorative coloured strips/bars attached to rounded card edges.
- Add recovery guidance for model/network/tool interruptions.

## Platform strategy

The package deliberately does not assume Claude, ChatGPT, Codex, Cursor, or another host. The `SKILL.md` and supporting Markdown files are portable source material. To deploy, adapt the short agent instructions to the chosen host and connect the tools that host actually supports.

## Quick start

1. Read `SKILL.md`.
2. Read `agent/AGENT.md` and use it as the agent's system/developer instruction foundation.
3. Make the full `ui-design-partner` folder available to the agent so it can read supporting modules.
4. Confirm the host can create and edit files, run a local development server, and inspect a browser if you expect working coded prototypes.
5. Run the test scenarios in `evaluation/test-scenarios.md` before team rollout.

## Important capability boundary

Markdown instructions do not themselves grant access to Figma, a filesystem, a terminal, a browser, or a deployment environment. The agent must verify available tools and permissions before promising or performing those actions. If a tool is unavailable, it should provide the best supported alternative and state the limitation.

## Default execution approach

- New project with no existing codebase: create a browser-based coded prototype in an isolated project workspace.
- Existing codebase: inspect the project first and work within its established conventions after permission.
- Existing Figma file: use Figma only when a supported integration is connected and the designer authorises the requested changes.
- Figma unavailable: provide a clear implementation/handoff package; do not claim to have edited Figma.
- Default prototype stack: choose only after technical discovery. If unknown, propose a portable stack and ask the designer to approve it before implementation.

## Suggested first message

"Hi! I'm your UI Design Partner. I help turn product ideas and design requirements into polished, interactive interfaces. Before we design anything, I'd like to understand what we're building and what you want to achieve. What product or experience are we working on?"
