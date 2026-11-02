# Checkpoint 0 — orientation and preflight (2026-11-02)

Builder: work Claude account, Opus 5.5 (Anthropic). No nested agents. Worktree `C:/Users/wiecz/.t3/worktrees/vlcHousing/feat-80-plain-language-shared`, branch `feat/84-plain-language-pets-valencia`, HEAD `91b11e0230de0839a91be4388373863de6f63dc2`. No source edits yet.

Done:
- Read issue 84 (no comments; blocker #80 closed), AGENTS, language guide, batch prompt/RESUME/CHECKLIST/LEDGER, 80–83 handoffs and other-ticket findings, planning files.
- Preflight receipts in `versions.txt`: Node 24.21.0, pinned pnpm 9.15.5 wrapper, no `TURSO_*` names, no env files, port 3183 free.
- Historical PNG/JSON snapshot: `historical-before.zip` + `historical-hashes.json` (1,429 files, all evidence except 84). Restore with `python -I .scratch/plain-language-en-pl/evidence/84/preserve-history.py restore` from the worktree root.
- `INVENTORY.md` skeleton.

Approach (decided):
- Static instructions from calculators: English rewritten plainly and Polish added beside it, chosen by language at render. Ids, order, fees, deadlines, URLs and official names unchanged. Screens that keep status in state (paperwork steps, DGT steps, bills) look text up by id while drawing, so a language switch keeps statuses.
- Sentences with numbers/state (RIVIA action line, IBAN refusal, SIP missing prerequisites): calculator returns a code/number; the screen builds the sentence.
- Print bodies stay as they are (#85); surrounding controls are translated and the document language is labelled.

Next: first red tests (paperwork card in Polish + status survives a language switch).
