# Spot check scripts (Rupert, 9 Dec 2026)

A Code Review task opens with a short spot check. The reviewer gets the database ready with two scripts.

- `spotcheck-<card>.sql`. On its first run it saves a checkpoint of `NCompassSpotTest` (a database snapshot called `NCompassSpotTest_checkpoint`). On later runs it puts the database back to that checkpoint first. It then adds the card's test data.
- `rollback-spotcheck.sql` is the same file for every card. It puts the database back to the checkpoint and removes the checkpoint.

`make-spotcheck.js <card> <setup-<card>.sql | -> <outDir>` builds the first script: `checkpoint-header.sql`, then the seed, then a closing line. It copies the second script into `<outDir>` alongside it.

## Proven on 9 Dec 2026

On `.\NCOMPASS` (SQL Server 2025 Developer), using card 24432's seed against a restore of `NCompassTest_copyonly_20261124c.bak` as a stand-in template:
- The first run saved the checkpoint and added 620 lines in about 1 s.
- The second run, with a changed table and an open connection, disconnected the connection, rolled back, and added the data exactly once.
- Rollback restored the original counts and dropped the snapshot. A second rollback did nothing.
- With no database present, the script stopped with a clear message.

## Limits

- Database snapshots need SQL Server 2016 SP1 or later; any edition works from then on.
- NCompass must be closed for a rollback.
- Starting a card's build upgrades the schema. Rolling back undoes that too.

## Waiting on

The shared template's location. Developers restore it as `NCompassSpotTest`.
