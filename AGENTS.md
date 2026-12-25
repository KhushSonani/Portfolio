# Rules
- Read docs/SPEC.md first. It is the source of truth.
- Build only the phase I name. Never start another phase.
- Reference images live in refs/ and may also be attached to the prompt. They are visual references: match their look, never copy logos or watermarks.
- All colours come from design tokens, never hardcoded.
- Every hover effect needs a tap/keyboard version; check desktop and mobile.
- Never commit secrets (.env only).
- When done: list files changed, how to test on laptop and phone, what is left, then stop.