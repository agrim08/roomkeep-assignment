# Decisions

| # | Decision | Why | Trade-off |
|---|---|---|---|
| 1 | Postgres + Prisma over MongoDB | Bed integrity and payments need constraints and transactions | Slightly more setup |
| 2 | Occupancy derived from stays | One source of truth, no drift | Needs indexed queries |
| 3 | Money in integer paise | No float errors | Format at the edge |
| 4 | Partial unique indexes for active stays | Concurrency safety in the DB, not just app code | Raw SQL migration |
| 5 | Offline payments only | Gateway integration is out of assessment scope | Residents cannot pay in-app |
| 6 | 404 for out-of-scope resources | Does not leak existence | Slightly harder debugging |
| 7 | Issued invoices not auto-recalculated | Append-only financial history | Owner adds adjustment lines |
| 8 | Receipts as print views | PDF generation out of scope | No downloadable file |
