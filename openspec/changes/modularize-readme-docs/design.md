## Context

The project currently keeps extensive player guidance, repository structure,
roadmap and changelog material in `README.md`. The documentation change spans
Markdown files and release metadata but does not change runtime behavior.

## Goals / Non-Goals

**Goals:**
- Make `README.md` a concise, scannable project landing page.
- Preserve all existing player-guide, architecture, roadmap and changelog
  information when moving it to specialized documents.
- Keep all specialized documents discoverable and mutually linked.
- Align the 0.38.2 release metadata and assistant maintenance guidance.

**Non-Goals:**
- Changing game behavior, source code or dependencies.
- Rewriting the informational content for a different audience.
- Archiving this OpenSpec change or adding unrelated documentation.

## Decisions

- Keep `README.md` as the primary landing page and use relative links to
  `docs/` for detailed reading. This preserves normal GitHub navigation and
  avoids duplicating long sections.
- Store player instructions in `docs/how-to-play.md`, repository/module
  structure in `docs/architecture.md`, and release history in
  `docs/CHANGELOG.md`. Each moved section is retained verbatim in substance.
- Add 0.38.2 to both the release history and roadmap, and update package
  metadata through the project's version command workflow.
- Update `AGENTS.md` references so future roadmap/changelog maintenance targets
  `docs/CHANGELOG.md`.

## Risks / Trade-offs

- Moving sections can introduce broken relative links or accidental omissions.
  Mitigation: link and section checks plus a source-section-to-destination
  comparison.
- README concision may be hard to reconcile with setup and credits detail.
  Mitigation: keep required top-level sections and use concise setup/credits
  where possible while preserving essential information.
