# Sözlər · rules for every AI (ChatGPT, Codex, Claude)

The owner's full rulebook is AGENTS.md in jastocasto/studio-os. These are the rules for this repository.

## Which branch is the live site

- **`soz-toxumasi` is the live Sözlər site.** Start every task from it.
- **`main` is the retired 2024 Flask app.** Never edit it or branch from it.
- One Vercel project, `soz-toxumasi`, serves the same site at three addresses: sozler-aze.vercel.app (the main one), sozler-app.vercel.app and soz-toxumasi.vercel.app. The old name is only a label; there is no separate old site.

## How to make a change

1. `git checkout soz-toxumasi && git pull`, then create a new branch from it (for example `codex/short-topic`).
2. Edit files in `dist/` (the site) and `api/` (the private-save endpoint). After changing anything in `dist/`, run `python3 scripts/version_assets.py && python3 scripts/build_offline.py`.
3. Run the tests for what you touched (`node tests/<name>.cjs`; page tests need `linkedom` on `NODE_PATH`).
4. Push the branch. Vercel builds a private preview automatically. Give the owner that preview link and a short summary.
5. Never push to `soz-toxumasi` or deploy to production until the owner approves that change.
6. After a change goes live, clean up Vercel with `scripts/prune_deployments.sh --yes` (run it without `--yes` first to see the plan). The owner's rule (Dec 18 2026) is to keep the live production deployment and the one production deployment before it, and delete older ones. Previews whose commit is already live are deleted; previews of work still waiting for approval are kept. The script needs a Vercel token for api.vercel.com; never write the token into a file or chat.

Follow `DESIGN.md` for interface changes. Use the shared G2 continuous corners on new cards and rectangular controls.

## Owner data

Vocabulary ratings, flashcard progress, bookmarks and reading pages live in the browser (localStorage, keys starting `soz-toxumasi:`) and, once connected, in the encrypted private save (`api/personal-save.mjs`, `dist/personal-save.js`). Never rename those keys or change the saved format without a migration and a test, or the owner loses progress. Never put secrets or the owner's private code in files, prompts or chat. No emojis.
