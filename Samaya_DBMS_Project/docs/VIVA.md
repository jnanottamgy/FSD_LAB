# Viva preparation: 45 questions with answers

Short answers first; say the one-liner, then show it in the app if they want more. Page names in **bold** are where to point.

## A. The idea

1. **What is your project in one line?**
   A campus time bank: one hour of help earns one time credit, every credit is a double-entry ledger row, and every rule is enforced inside the database.

2. **Who uses it and why?**
   Students who need help (notes, debugging, interviews, languages, music) and students who can teach. It makes informal help visible and fair: the people who help most are rewarded and newcomers know whom to ask.

3. **What does double-entry mean here?**
   Every movement of time is one `txn` row with exactly two `ledger_entry` legs: −h for the payer and +h for the receiver. The legs always cancel out.

4. **Why is the sum of all credits zero? Where do welcome hours come from?**
   Because every transaction cancels out. Welcome hours come from a system account, the *Samaya Reserve* (`is_system = 1`), which goes negative by 3 h for every member. Nothing is created from nothing.

5. **Why allow −2 hours?**
   So a new student can take a session before they've earned anything, but the debt is capped. `trg_ledger_overdraft` enforces it.

## B. ER model and normalisation

6. **What are your entities and relationships?**
   Department, Member, Category, Skill, Help request, Session, Transaction, Ledger entry, Review, plus the audit log. Department 1:N Member; Member M:N Skill (via `member_skill`); Member 1:N Request; Request 1:N Session (only one live); Session 1:0..1 Transaction; Transaction 1:2 Ledger entries; Session 1:N Review. **Schema** page.

7. **Why the `member_skill` table?**
   It resolves the many-to-many between members and skills, and stores the relationship attribute `level`.

8. **Do you have a weak entity?**
   `ledger_entry` is existence-dependent on `txn` (`ON DELETE CASCADE`): a leg is meaningless without its transaction. We still give it its own surrogate key `entry_id` for simplicity.

9. **What normal form is the schema in?**
   BCNF. Every determinant of a non-trivial functional dependency is a candidate key: for example `roll_no`, `email` and `code` are declared UNIQUE. **Schema → Normalisation**.

10. **Give the functional dependencies of `member`.**
    `member_id → roll_no, full_name, email, dept_id, year`; also `roll_no → member_id` and `email → member_id`, which are candidate keys, so BCNF holds.

11. **Why is there no balance column?**
    It is derived data. Storing it causes an update anomaly: every payment would update two places, and one missed update corrupts the bank forever. `v_balance` computes it from the ledger every time.

12. **Why separate `txn` from `ledger_entry`?**
    One transaction has several legs (always 2 here). Putting both legs in one row would repeat transaction data, and it would stop us proving the invariant "legs sum to 0" with a simple GROUP BY.

13. **Why is `audit_log` not connected to anything?**
    It is a log written only by triggers. It stores text, so the history survives even if related rows change.

## C. Keys and constraints

14. **Primary vs candidate vs foreign key, with examples.**
    Primary: `member.member_id`. Candidate: `roll_no`, `email` (UNIQUE). Foreign: `member.dept_id → department`.

15. **Where do you use ON DELETE RESTRICT vs CASCADE?**
    RESTRICT on `member.dept_id` and `skill.category_id`: you cannot delete a department that still has members (**Break it → Delete a department**). CASCADE on `member_skill` and `ledger_entry.txn_id`: these rows have no meaning without their parent.

16. **Show a table-level CHECK.**
    `session`: `CHECK ((status = 'COMPLETED') = (completed_at IS NOT NULL))`, so a completed session must have a completion time and nothing else may have one. `txn`: `(kind = 'SESSION') = (session_id IS NOT NULL)`.

17. **How do you allow only half-hour steps?**
    `CHECK (hours > 0 AND hours <= 4 AND hours * 2 = CAST(hours * 2 AS INTEGER))`: 1.5 × 2 = 3 passes, 1.25 × 2 = 2.5 fails.

18. **Email is UNIQUE but optional. Can two members have no email?**
    Yes. In SQL, NULLs are not equal to each other, so UNIQUE allows many NULLs.

19. **What is a partial index, and why use one?**
    `ux_live_session` is UNIQUE on `session(request_id)` but only `WHERE status <> 'CANCELLED'`. A request can have many cancelled sessions in its history, but only one live session.

## D. Triggers

20. **What is a trigger? BEFORE vs AFTER?**
    A stored program the DBMS runs automatically on INSERT, UPDATE or DELETE. BEFORE triggers validate (and can refuse); AFTER triggers react (write related rows). SQLite triggers are row-level (`FOR EACH ROW`).

21. **Which trigger is most important?**
    `trg_session_complete_pay`. One `UPDATE session SET status = 'COMPLETED'` makes it write a txn, two ledger legs, close the request and log it. **Sessions → Confirm & pay**, then open the X-ray.

22. **What happens when a trigger raises an error?**
    `RAISE(ABORT, 'msg')` aborts the statement and undoes everything that statement did, including writes made by other triggers. The app then rolls back the surrounding transaction.

23. **Give an example of a trigger cascade.**
    Completing a session fires `trg_session_complete_pay`, which inserts ledger legs, and each insert fires `trg_ledger_overdraft`. The X-ray shows the nesting.

24. **When do you need a trigger instead of a CHECK?**
    A CHECK can only see the current row (stars 1–5). A rule that needs other tables (the member's balance from the ledger) needs a trigger.

25. **Why put rules in the database and not in JavaScript?**
    Any client (our app, a script, DB Browser) must obey them, and they run inside the same transaction as the change. The JavaScript only sends SQL.

26. **How does the X-ray know which triggers ran?**
    AFTER triggers write a row to `audit_log`, so the server reads new log rows after each action. For BEFORE triggers, the server parses trigger definitions from `sqlite_master` to know which ones guard each table and event. Refusals are matched to their `RAISE` message.

## E. Transactions and concurrency

27. **Explain ACID with your project.**
    Atomicity: the gift is BEGIN…COMMIT; a refused leg rolls everything back. Consistency: constraints and triggers. Isolation: a second helper cannot grab a matched request. Durability: SQLite writes to disk before COMMIT returns.

28. **Prove atomicity.**
    **Ledger → Gift 50 h**, or **Break it → Gift more hours than you have**. The txn row is inserted first, the ledger leg is refused, and after ROLLBACK the number of transactions is unchanged.

29. **How is isolation achieved? What if two people click Accept at the same time?**
    SQLite allows one writer at a time (the database is locked for writing during a transaction), so the two inserts are serialised. The first marks the request MATCHED and the second is refused by `trg_session_validate`. The partial unique index is a second guard.

30. **How is durability achieved?**
    SQLite uses a rollback journal: before changing a page it saves the old page, and COMMIT finishes only when the change is on disk. After a crash the journal restores a consistent state.

31. **Difference between a statement abort and a ROLLBACK?**
    A failed statement undoes only itself; earlier statements in the same transaction remain. ROLLBACK undoes the whole transaction. That is why the server always issues ROLLBACK on error.

32. **Can you get deadlocks?**
    Not between writers in SQLite, because there is only one writer at a time. A second writer waits or gets SQLITE_BUSY. On a server DBMS with row locks, deadlocks are possible and the DBMS aborts one victim.

## F. Queries

33. **Explain the recursive CTE. How do you stop infinite loops?**
    The anchor row is "me". The recursive part joins the "helped" relation onto the rows found in the previous step. A `path` string such as `/2/7/15/` records who is already in the chain; `instr(path, '/id/') = 0` skips anyone already visited, and `depth < 3` caps it. **Kindness Chain**.

34. **What is relational division?**
    "Find members who teach in every category." In SQL: members for whom there is NO category in which they have NO skill: a double NOT EXISTS. **SQL Lab 11**: only Tara qualifies.

35. **Window function vs GROUP BY?**
    GROUP BY collapses rows into one per group. A window function keeps every row and adds a computed column, like the running balance `SUM(amount) OVER (ORDER BY created_at)`. **Ledger**.

36. **EXCEPT vs NOT IN vs NOT EXISTS?**
    All express "in A but not in B". NOT IN returns no rows if the subquery contains a NULL; NOT EXISTS is NULL-safe; EXCEPT compares whole rows and removes duplicates. **SQL Lab 5**.

37. **Nested vs correlated subquery?**
    A nested subquery runs once (for example the overall average in SQL Lab 3). A correlated subquery refers to the outer row and is logically re-evaluated for each one (SQL Lab 4: teachers per skill).

38. **RANK vs DENSE_RANK vs ROW_NUMBER?**
    For scores 10, 10, 8: RANK gives 1, 1, 3; DENSE_RANK gives 1, 1, 2; ROW_NUMBER gives 1, 2, 3. The leaderboard uses RANK.

## G. Indexes

39. **What indexes do you have, and how do you know one is used?**
    Six, including the partial unique index. **SQL Lab 13** runs `EXPLAIN QUERY PLAN` and shows `SEARCH ledger_entry USING INDEX ix_ledger_member (member_id=?)` instead of a full table scan.

40. **Why a composite index (member_id, created_at)?**
    Balances filter by member, and statements filter by member and then sort by time. One index serves both, because member_id is the leading column.

## H. Implementation

41. **Why SQLite? Is it a real DBMS?**
    Yes: a full relational, ACID, SQL database with triggers, views, CTEs and window functions, and the most widely deployed database in the world. It is built into Node.js, so the project needs no installation and cannot fail in the lab. The schema ports to MySQL or PostgreSQL with small syntax changes.

42. **How does the front end talk to the database?**
    The browser calls a JSON API with `fetch`. The Node server runs prepared statements with named parameters inside a transaction and returns the rows plus the X-ray log.

43. **Is it safe from SQL injection?**
    User values are never pasted into SQL; they are bound as parameters (`:title`, `:hours`). The free-text console runs on a separate read-only connection, so even a malicious statement cannot change data.

44. **Where are the stored procedures?**
    SQLite does not support stored procedures, so our business logic lives in triggers, which are stored programs that run inside the database. If the examiner asks for the MySQL form, this is how the gift would look (an illustration, not part of the running app):

    ```sql
    DELIMITER //
    CREATE PROCEDURE sp_gift(IN p_from INT, IN p_to INT, IN p_hours DECIMAL(4,1), IN p_memo VARCHAR(100))
    BEGIN
      DECLARE v_txn INT;
      DECLARE EXIT HANDLER FOR SQLEXCEPTION BEGIN ROLLBACK; RESIGNAL; END;
      START TRANSACTION;
        INSERT INTO txn (kind, memo) VALUES ('GIFT', p_memo);
        SET v_txn = LAST_INSERT_ID();
        INSERT INTO ledger_entry (txn_id, member_id, amount, created_at) VALUES (v_txn, p_from, -p_hours, NOW());
        INSERT INTO ledger_entry (txn_id, member_id, amount, created_at) VALUES (v_txn, p_to,    p_hours, NOW());
      COMMIT;
    END //

    CREATE TRIGGER trg_ledger_overdraft BEFORE INSERT ON ledger_entry
    FOR EACH ROW
    BEGIN
      IF NEW.amount < 0
         AND (SELECT is_system FROM member WHERE member_id = NEW.member_id) = 0
         AND (SELECT COALESCE(SUM(amount), 0) FROM ledger_entry WHERE member_id = NEW.member_id) + NEW.amount < -2 THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Overdraft refused: a member cannot go below -2 hours';
      END IF;
    END //
    DELIMITER ;

    -- a stored function
    CREATE FUNCTION fn_balance(p_member INT) RETURNS DECIMAL(8,2) READS SQL DATA
      RETURN (SELECT COALESCE(SUM(amount), 0) FROM ledger_entry WHERE member_id = p_member);
    ```

45. **How did you create the demo data?**
    `db/seed.js` runs a small event simulation in time order: members join, ask, get matched, complete, review and gift over about 56 days. Every row goes through the real triggers, so balances and timestamps are consistent: the ledger sums to 0 and no running balance ever dips below −2. A fixed random seed makes it the same on every reset. All names are fictional.
