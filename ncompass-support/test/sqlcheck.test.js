'use strict';
const assert = require('assert');
const { checkSqlText } = require('../lib/sqlcheck');
const ok = (s) => { const r = checkSqlText(s); assert.ok(r.ok, `should pass: ${s} -> ${r.reason}`); };
const no = (s) => { const r = checkSqlText(s); assert.ok(!r.ok, `should be refused: ${s}`); };

test('sql: plain SELECT, WITH CTEs, UNION ALL and one trailing ; pass', () => {
  ok('SELECT Code FROM Salesperson WHERE Expired = 0');
  ok('WITH a AS (SELECT Code FROM Invoice), b AS (SELECT Code FROM a) SELECT * FROM b;');
  ok('SELECT 1 AS x UNION ALL SELECT 2 UNION SELECT 3 EXCEPT SELECT 4');
  ok('SELECT * FROM (SELECT Code FROM Invoice) AS d WHERE d.Code IN (SELECT Code FROM Invoice)');
});
test('sql: banned words inside strings, comments or [brackets] do not count', () => {
  ok("SELECT Code FROM Notes WHERE Text LIKE '%delete; drop table%' -- update later");
  ok('SELECT [Update], [Deleted] FROM /* exec */ ConfigSetting');
  ok("SELECT N'it''s; fine' AS t");
});
test('sql: every write or DDL keyword is refused', () => {
  for (const s of ['INSERT INTO t VALUES (1)', 'UPDATE t SET a = 1', 'DELETE FROM t', 'MERGE t USING s ON 1=1 WHEN MATCHED THEN DELETE;',
    'EXEC sp_who', 'DROP TABLE t', 'ALTER TABLE t ADD c int', 'CREATE TABLE t (c int)', 'TRUNCATE TABLE t', 'GRANT SELECT ON t TO u']) no(s);
});
test('sql: write keywords hidden after a SELECT or CTE are refused', () => {
  no('WITH a AS (SELECT 1 AS x) DELETE FROM t');
  no('SELECT 1 FROM t WHERE 1 = (SELECT 1) ; UPDATE t SET a = 1');
  no('SELECT * FROM OPENROWSET(BULK \'c:\\x\', SINGLE_CLOB) AS x');
  no('SELECT 1 EXEC(\'drop table t\')');
});
test('sql: batches and second statements are refused', () => {
  no('SELECT 1; SELECT 2');
  no('SELECT 1 SELECT 2');
  no('SELECT 1\nGO\nSELECT 2');
});
test('sql: SELECT INTO is refused', () => { no('SELECT Code INTO #tmp FROM Invoice'); });
test('sql: must start with SELECT or WITH', () => { no('DECLARE @a int SELECT @a'); no('SET NOCOUNT ON'); no(''); });
test('sql: syntax that does not run on SQL Server 2012 is refused', () => {
  no("SELECT STRING_AGG(Description, ',') FROM Salesperson");
  no("SELECT value FROM STRING_SPLIT('a,b', ',')");
  no('SELECT TRIM(Description) FROM Salesperson');
  no("SELECT JSON_VALUE(x, '$.a') FROM t");
  ok("SELECT IIF(1 = 1, 'a', 'b'), CONCAT('a', 'b'), FORMAT(GETDATE(), 'yyyy')");
});
test('sql: an unterminated string cannot hide the rest of the text', () => { no("SELECT 'abc FROM t; DROP TABLE t"); });
