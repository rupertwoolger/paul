-- spotcheck-{CARD}.sql - card {CARD}: gets NCompassSpotTest ready for the Code Review spot check.
-- Close NCompass first. Run the whole file in SQL Server Management Studio (or sqlcmd -i). Safe to run again.
--   1. First run: saves a checkpoint of NCompassSpotTest (a database snapshot, NCompassSpotTest_checkpoint).
--      Later runs: puts NCompassSpotTest back to that checkpoint first, so every card starts clean.
--   2. Adds this card's test data (below), and prints what it made.
-- When you have finished, close NCompass and run rollback-spotcheck.sql: it puts the database back and removes the checkpoint.
SET NOCOUNT ON;
USE master;
IF DB_ID(N'NCompassSpotTest') IS NULL
BEGIN
  RAISERROR(N'There is no NCompassSpotTest database. Restore the shared template as NCompassSpotTest first.', 16, 1);
  SET NOEXEC ON;
END
GO
IF EXISTS (SELECT 1 FROM sys.databases WHERE source_database_id = DB_ID(N'NCompassSpotTest') AND name <> N'NCompassSpotTest_checkpoint')
BEGIN
  RAISERROR(N'NCompassSpotTest has another snapshot. Drop it first - a database with two snapshots cannot be rolled back.', 16, 1);
  SET NOEXEC ON;
END
GO
IF DB_ID(N'NCompassSpotTest_checkpoint') IS NOT NULL
BEGIN
  PRINT N'Putting NCompassSpotTest back to its checkpoint (disconnects anything still connected)...';
  BEGIN TRY
    ALTER DATABASE NCompassSpotTest SET SINGLE_USER WITH ROLLBACK IMMEDIATE;
    RESTORE DATABASE NCompassSpotTest FROM DATABASE_SNAPSHOT = N'NCompassSpotTest_checkpoint';
    ALTER DATABASE NCompassSpotTest SET MULTI_USER;
    PRINT N'Back at the checkpoint.';
  END TRY
  BEGIN CATCH
    IF DB_ID(N'NCompassSpotTest') IS NOT NULL ALTER DATABASE NCompassSpotTest SET MULTI_USER;
    DECLARE @msg nvarchar(2048) = N'Could not roll back to the checkpoint: ' + ERROR_MESSAGE();
    RAISERROR(@msg, 16, 1);
    SET NOEXEC ON;
  END CATCH
END
ELSE
BEGIN
  -- One sparse file per data file, beside the database's own files.
  DECLARE @files nvarchar(max) = N'', @sql nvarchar(max);
  SELECT @files = @files + CASE WHEN @files = N'' THEN N'' ELSE N', ' END
       + N'(NAME = ' + QUOTENAME(name) + N', FILENAME = N''' + REPLACE(LEFT(physical_name, LEN(physical_name) - CHARINDEX(N'\', REVERSE(physical_name)) + 1), N'''', N'''''')
       + N'NCompassSpotTest_checkpoint_' + name + N'.ss'')'
  FROM sys.master_files WHERE database_id = DB_ID(N'NCompassSpotTest') AND type = 0;
  SET @sql = N'CREATE DATABASE NCompassSpotTest_checkpoint ON ' + @files + N' AS SNAPSHOT OF NCompassSpotTest;';
  BEGIN TRY
    EXEC (@sql);
    PRINT N'Checkpoint saved (NCompassSpotTest_checkpoint).';
  END TRY
  BEGIN CATCH
    DECLARE @msg2 nvarchar(2048) = N'Could not save a checkpoint: ' + ERROR_MESSAGE();
    RAISERROR(@msg2, 16, 1);
    SET NOEXEC ON;
  END CATCH
END
GO
USE NCompassSpotTest;
GO
PRINT N'Adding the test data for card {CARD}...';
GO
-- ===== Card {CARD} test data (the same script as setup-{CARD}.sql on the Test task) =====
