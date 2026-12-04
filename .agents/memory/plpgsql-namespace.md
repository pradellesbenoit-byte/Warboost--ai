---
name: PostgreSQL composite variable namespaces
description: Avoid ambiguous aliases in ownership-sensitive PL/pgSQL RPCs.
---

Do not reuse a declared PL/pgSQL record/composite variable name as a SQL table
alias inside the same function.

**Why:** PostgreSQL can resolve qualified expressions as either composite fields
or table columns and reject the RPC as ambiguous. JavaScript syntax checks and
SQL creation alone do not exercise this runtime failure.

**How to apply:** Use distinct query aliases and execute the actual RPC branches
against the schema in targeted tests, including ownership reads and job completion.
