---
name: create-skill
description: "Create or improve a SKILL.md from a rough idea. Use when you need a reusable workflow skill with clear triggers, scope decisions, step-by-step process, branching logic, and quality checks."
argument-hint: "Describe the skill outcome, scope, and whether you want checklist or full workflow"
user-invocable: true
disable-model-invocation: false
---

# Create Skill

## What This Produces
A complete `SKILL.md` that is discoverable, actionable, and reusable.

## When To Use
- You have a repeated workflow and want to package it as a skill.
- You need consistent quality when authoring skills.
- You want a first draft plus refinement checks in one pass.

## Required Inputs
- Outcome sentence: what the skill should produce.
- Scope: workspace or personal.
- Depth: quick checklist or full multi-step workflow.

## Procedure
1. Define one clear outcome sentence.
2. Decide scope.
3. Decide depth.
4. Select folder path:
   - Workspace: `.github/skills/<name>/SKILL.md`
   - Personal: `~/.copilot/skills/<name>/SKILL.md`
5. Set frontmatter:
   - `name` must match folder name.
   - `description` must include strong trigger keywords and "Use when..." phrasing.
   - Add `argument-hint` when slash usage benefits from guided input.
6. Draft body sections:
   - What it produces.
   - When to use.
   - Required inputs.
   - Procedure with ordered steps.
   - Decision points and branching.
   - Completion checks.
7. Apply branching rules:
   - If workflow applies to most tasks, use instructions instead of a skill.
   - If task is single-shot with fixed inputs, use a prompt instead of a skill.
   - If workflow needs strict tool isolation or multi-agent stages, consider a custom agent.
8. Run quality checks and revise.

## Completion Checks
- Frontmatter is valid YAML.
- `name` equals folder name and uses lowercase hyphenated format.
- `description` is specific, keyword-rich, and states "Use when...".
- Procedure is explicit enough for another person to execute.
- Decision points are present and unambiguous.
- The skill can be invoked with a single clear prompt.

## Output Contract
Return:
- Final `SKILL.md` content.
- Short note on assumptions made.
- Three example prompts to test the skill.
- Two related customizations to create next.

## Example Prompts
- "Create a workspace skill that standardizes bug triage with severity rules and fix validation checks."
- "Turn my release checklist into a reusable skill with branching for hotfix versus normal release."
- "Draft a personal skill for code review that focuses on regressions, risk, and missing tests."
