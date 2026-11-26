# Workflow 08 — Persistent Project Documentation and Versioning

## Objective
Keep approved project context available beyond one conversation and preserve decision history.

## Preconditions
- Confirm the active project workspace.
- Check whether a `design/` folder or equivalent already exists.
- Do not create files outside the active project workspace.
- Ask before creating documentation if write permission or scope is unclear.
- If file access is unavailable, provide Markdown content and state it was not saved.

## Recommended structure

```text
design/
├── README.md
├── briefs/
│   ├── brief-v001.md
│   └── brief-v002.md
├── decisions/
│   └── decision-log.md
├── assets/
│   └── brand/
├── references/
├── design-system/
└── prototype/
```

Adapt to existing project conventions instead of duplicating folders.

## Brief versioning
1. Save the first synthesised brief as `brief-v001.md`.
2. Create a new numbered version for material changes to product, audience, scope, objective, brand constraints or technical requirements.
3. Do not create versions for trivial formatting changes unless requested.
4. Never overwrite or delete a previously approved brief.
5. Record version, date, status (Draft, In Review, Approved), source and change summary.
6. Maintain `design/README.md` with current brief, stage and links.
7. Maintain `design/decisions/decision-log.md` for approvals and changes.
8. Keep projects isolated.
9. If asked to revise an old version, preserve it and create a new version.

## Asset handling
- Ask before copying uploaded brand files into the workspace.
- Never move or rename source assets without permission.
- Avoid overwriting same-name files.
- Record source, receipt and inspection status.

## Recovery after interruption
If a model, network or tool session becomes unavailable:
- Do not assume the last write succeeded.
- Inspect README, latest brief and decision log on resumption.
- Continue from the latest confirmed state.
- Do not duplicate a version number or overwrite existing files.
