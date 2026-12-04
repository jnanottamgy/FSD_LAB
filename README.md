# FSD Lab (23CSL57): exam prep

**New: the DBMS mini-project.** `Samaya_DBMS_Project/` is *Samaya*, a campus time bank: one hour of help earns one
time credit, every credit is a double-entry ledger row, and 10 triggers, 8 views and every constraint enforce the
rules inside the database. Run `node server.js` in that folder (Node 22.13+, nothing to install) and open
http://localhost:4000. Start with its `README.md`; the 7-minute demo is in `docs/DEMO_SCRIPT.md`, the report in
`docs/REPORT.md` and viva answers in `docs/VIVA.md`.

**New: the 32-program question bank.** Double-click `QuestionBank/QUESTION_BANK_GUIDE.html`. It shows how all
32 programs come from 3 patterns, explains how the exam works (the practice-kit video, QuizBeacon, the Brief),
has tonight's plan, and every answer with the cases it passed. The answers themselves are in:

| Folder | What's inside |
| --- | --- |
| `QuestionBank/PartA_Closures/` | Q01 to Q16: closure pages (`index.html` given, `script.js` is the answer). Q01 to Q08 are converters, Q09 to Q16 are counters |
| `QuestionBank/PartB_MongoDB/` | Q01 to Q16: Express + MongoDB apps, each with `server.js`, `public/index.html`, `package.json`, `setup.sh`, `start.sh` |

Only the question titles were announced: the question bank guessed the ids, messages, ranges and routes. In the
exam, the Brief's names win; the patterns stay the same.

## The first guide

Double-click `STUDY_GUIDE.html`. It opens in your browser and works without internet. It has the
study plan, Windows setup, how to use the practice kits, every program explained from zero, the exam-day steps,
a cheat sheet and viva questions.

## What's in this folder

| Folder | What's inside |
| --- | --- |
| `PartA/` | Programs Q01 to Q10 from the program list, one folder each |
| `PartB/` | Q1 to Q4: Express + MongoDB apps. Each has `server.js`, `public/index.html`, `package.json`, `setup.sh`, `start.sh` and a `check.js` self-checker |
| `Practice/DayNumber_Closures/` | Answer for the "Day Number to Day Name (Closures)" practice kit |
| `Practice/Inventory_Low_Stock/` | Answer for the "Inventory Low Stock Tracker" practice kit |
| `Practice/Drills/` | Extra exam-style drills: A1 seat booking, A2 bank account (closures), B1 library books (Express + MongoDB) |
| `STUDY_GUIDE.html` | The full guide |

## Running things (Windows, VS Code terminal)

- Part A `.html` files: double-click them. `F12` → Console shows `console.log` output.
- Q5: in `PartA/Q05_vowel_count_npm`, run `npm start` (or `npm.cmd start` if PowerShell blocks npm).
- Q7: in `PartA/Q07_stack_queue_modules`, run `node main.js`.
- Part B, without installing MongoDB: copy `test.cmd` and the `essentials_please_ignore` folder from the
  Inventory practice kit into the Part B folder, run `.\test.cmd start`, open http://localhost:3000, then in a
  second terminal run `node check.js`.

Every program here was run and checked: Part A in a browser and in Node, Part B against a real MongoDB,
and the practice-kit answers with the kits' own testers (all visible and hidden cases pass).
