# LibraryLite - instructions for Claude Code

Before coding a story, read:
- docs/sdlc/02-requirements.md (acceptance criteria for the story)
- docs/sdlc/03-implementation-plan.md (work breakdown for the story)
- docs/sdlc/04-design/hld.md and lld.md (API contract, schema, validation rules)

For each story:
1. Work on branch feature/<story-key>.
2. Put DB changes in db/migrations/NNN_<name>.sql.
3. Escape all user data in the UI; validate all API input.
4. Write docs/sdlc/05-dev-notes/<story-key>.md with front matter
   (phase 05-development, inputs: the files above) and sections:
   Summary, Files changed, Design deviations (or "None"), How to test.
5. Commit with message "<story-key>: <summary>" and open a PR to main
   titled "[<story-key>] <summary>" that links the story and the dev notes.
