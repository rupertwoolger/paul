-- rollback-spotcheck.sql - puts NCompassSpotTest back to the checkpoint a spotcheck-<card>.sql saved, then removes the checkpoint.
-- The same file for every card. Close NCompass first; anything still connected is disconnected. Safe to run again.
SET NOCOUNT ON;
USE master;
IF DB_ID(N'NCompassSpotTest_checkpoint') IS NULL
BEGIN
  PRINT N'There is no checkpoint, so there is nothing to roll back.';
  SET NOEXEC ON;
END
GO
BEGIN TRY
  ALTER DATABASE NCompassSpotTest SET SINGLE_USER WITH ROLLBACK IMMEDIATE;
  RESTORE DATABASE NCompassSpotTest FROM DATABASE_SNAPSHOT = N'NCompassSpotTest_checkpoint';
  ALTER DATABASE NCompassSpotTest SET MULTI_USER;
  DROP DATABASE NCompassSpotTest_checkpoint;
  PRINT N'NCompassSpotTest is back as it was, and the checkpoint has been removed.';
END TRY
BEGIN CATCH
  IF DB_ID(N'NCompassSpotTest') IS NOT NULL ALTER DATABASE NCompassSpotTest SET MULTI_USER;
  DECLARE @msg nvarchar(2048) = N'Could not roll back: ' + ERROR_MESSAGE();
  RAISERROR(@msg, 16, 1);
END CATCH
GO
SET NOEXEC OFF;
