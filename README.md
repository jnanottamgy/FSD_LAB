# FSD Lab (23CSL57): exam prep

**Start here:** double-click `STUDY_GUIDE.html`. It opens in your browser and works without internet. It has the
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
