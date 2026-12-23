# PyTgCalls Documentation Bot

Serverless Telegram bot (`tgcloud`) for [PyTgCalls](https://github.com/pytgcalls/pytgcalls) and [NTgCalls](https://github.com/pytgcalls/ntgcalls) documentation.

## Features

- Inline docs search (`@bot play`), page linking (`+Quick Start+`), and Rich HTML views with section/language tabs
- GitHub issue/PR shortcuts (`#123`, `nt#123`) and chat helper shortcuts (`nohello`, `xy`, `gdb`, etc.)
- Syncs `docs.json` from GitHub raw URL into Telegram Serverless SQLite (`doc_entries`) every 6h

## Commands

```bash
npm install
npm test                             # run local unit tests
npx tgcloud login                    # link your bot
npx tgcloud push                     # deploy tgcloud/ and schedules
npx tgcloud migrate                  # apply SQLite schema
npx tgcloud run tasks/syncDocs '{}'  # seed/refresh docs from GitHub
```
