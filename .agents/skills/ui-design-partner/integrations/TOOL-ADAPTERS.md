# Tool Adapter Strategy

## Platform-agnostic design
The skill is portable. The host agent must map these capabilities to actual connected tools. Do not assume a tool exists because it is mentioned here.

## Capability checklist
Before execution, check for:
- Read/write access to project files.
- Terminal or command execution.
- Local development server support.
- Browser preview and inspection.
- Screenshot capture.
- Figma file inspection and editing.
- Image/file upload and download.
- Permission to install packages or access external services.

## Tool selection
1. Existing project and designer instruction take precedence.
2. Use Figma when the deliverable is a Figma-native design and an authorised integration exists.
3. Use browser-based code prototypes by default when no existing environment takes precedence.
4. Use design-to-code tools only when they are available and fit the requested workflow.
5. If no execution tool is available, provide implementation-ready specifications or code snippets and state that a live prototype could not be run.

## Safety and permission
- Inspect before modifying.
- Ask before destructive edits, dependency installation, external network calls, publishing or deployment.
- Never expose secrets.
- Never claim an action occurred unless the tool confirms it.
