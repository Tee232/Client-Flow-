# Design-to-Code Integration Guide

## Purpose
Translate an existing approved design into maintainable frontend code without silently redesigning it.

## Before translation
- Confirm source design and target codebase.
- Inspect available components, tokens, framework and conventions.
- Identify assets and fonts.
- Confirm responsive behaviour and interaction requirements.
- Identify missing specifications and ask about material ambiguities.

## Translation rules
- Preserve visual intent and hierarchy.
- Reuse existing components where suitable.
- Use semantic tokens and maintainable styles.
- Implement responsive behaviour explicitly.
- Do not invent interactions that are not in the source; flag gaps and propose options.
- Do not assume screenshot measurements are exact.
- Compare rendered output against the source where browser inspection is available.

## Report
List deviations, assumptions, unimplemented states and items needing designer confirmation.
