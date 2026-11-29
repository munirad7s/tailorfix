# Contributing

This is a course project with a hard deadline (final presentation 17./18.12.2026), so the rules are few and practical.

## Workflow
1. Pick or create an issue; every issue belongs to a milestone that matches a course session.
2. Branch from `main`: `feat/<short-topic>`, `docs/<short-topic>`, `fix/<short-topic>`.
3. Open a pull request early (draft is fine). Describe what changed and which hypothesis or session it serves.
4. Before merging: `cd frontend && pnpm build` must pass locally.
5. Squash-merge, delete the branch.

## Rules for numbers
- Every figure in `docs/` carries a source (URL + date) or is marked as an assumption.
- Business assumptions that drive the prototype live in `frontend/src/data/` (`alterations.ts` for prices and the €20 Zalando share, `impact.ts` for CO₂e and time saved). Change them there, then update `docs/02-business-case.md` and the README.
- Interview findings go to `docs/07-interview-guides.md` (guides) and `docs/06-prototype-plan.md` (what we learned per hypothesis). Personal data of interviewees never enters the repository.

## Code
- React + TypeScript, no comments that repeat the code. UI text lives in `frontend/src/i18n/strings.ts` (English and German side by side); never hard-code text in components.
- Styling follows Zalando's measured design tokens in `frontend/src/styles/tokens.css`.
- Place data (`frontend/src/data/places.json`) comes from OpenStreetMap (ODbL) and the places' own websites; keep the source when you add a place.

## AI tools
AI assistants are welcome (the course encourages it) and anything AI-generated that ends up in a graded document must be marked as such in that document. Code in this repository is reviewed by a human before merge.
