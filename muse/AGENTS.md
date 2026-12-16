# muse

Agent SDK project (`@grok/agent-sdk`). The served prompt is `bot/instructions.md`.

## Loop

```bash
agent-sdk validate --dir .
agent-sdk info --dir . --json
agent-sdk run --dir . --message "..."
agent-sdk eval --dir .
npm run check
```

Run the CLI under Node, never Bun.

## Layout

- `bot/instructions.md` is the always-on prompt.
- `bot/tools/score_job.ts` scores one posting. The rules live in `bot/lib/score.ts`.
- `bot/skills/look-through-jobs.md` is the look-through procedure.
- `evals/` holds filesystem evals.

## Do not

- Put phone numbers or a home address in this folder. The GitHub repo is public.
- Grow host TypeScript for reply wording. That stays in instructions and the skill.
