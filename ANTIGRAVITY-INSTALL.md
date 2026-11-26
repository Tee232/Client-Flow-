# UI Design Partner — Antigravity v1.1.0

## Install
1. Extract this archive into the root of the workspace opened in Antigravity.
2. Confirm `.agents/skills/ui-design-partner/SKILL.md` exists.
3. Confirm `.agents/rules/ui-design-partner.md` exists.
4. Reload/reopen the workspace and check Antigravity Customizations for the skill and rule.
5. Start a fresh agent conversation and invoke `/ui-design-partner` if supported, or explicitly ask the agent to use the skill.

## What's new in v1.1.0
- Requests and verifies actual logo/brand-guide files.
- Maintains versioned briefs and a decision log in the workspace.
- Discourages decorative coloured strips attached to rounded card edges.
- Adds model/network/tool interruption recovery.

## Smoke test
"Use the UI Design Partner skill. We have a company logo and brand colours. Do not start designing. Ask me to upload the actual logo and provide colour values or a brand guide. After discovery, save a versioned Markdown brief in the workspace and tell me the exact path. Do not overwrite an earlier brief. Avoid decorative coloured strips attached to rounded cards in visual proposals."

## Note
Skills and rules provide instructions; they do not create tool access. Browser, terminal and Figma capabilities depend on the connected Antigravity environment and permissions.
