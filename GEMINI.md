# GEMINI.md — Gemini-specific instructions

Read `AGENTS.md` first. It is the canonical operating contract for this repository; do not duplicate or override it here.

Gemini-specific rules:

- Do not use `.gemini/commands/speckit.*` or `specs/001`–`010` to plan or start work. They are historical; `MAP.md` and `PROTOCOL.md` supersede the spec-kit workflow.
- Follow the `AGENTS.md` session checklist exactly: pick one `MAP.md` §6 task, write the slice contract, and proceed. Stop only for out-of-scope files, destructive actions, May tool changes, or approvals required by the harness.
- Report with CHANGED / VERIFY / NEXT and cite source paths where claims come from code.
