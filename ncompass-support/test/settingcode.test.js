// Settings are named by their on-screen name only (Rupert, 4 Dec 2026).
const assert = require('assert');
const core = require('../lib/core');
const test = global.test || ((n, f) => f());
const names = core.settingEnumNames('Public Enum ncSettingID\r\n    <AvailableOnApi> configCompanyName = 1\r\n    General_EnableScheduleModeServiceApp = 106\r\nEnd Enum\r\nPublic Enum Other\r\n    NotASetting = 1\r\nEnd Enum');
test('reads only ncSettingID members', () => {
  assert.deepStrictEqual([...names].sort(), ['General_EnableScheduleModeServiceApp', 'configCompanyName']);
});
test('catches a setting by number, ID or enum name in prose', () => {
  assert.strictEqual(core.settingCodeIn('Check setting 106 is Yes.', names), 'setting 106');
  assert.strictEqual(core.settingCodeIn('Setting ID 1018 holds it.', names), 'Setting ID 1018');
  assert.strictEqual(core.settingCodeIn('The ncSettingID for it is set.', names), 'ncSettingID');
  assert.strictEqual(core.settingCodeIn('Turn `General_EnableScheduleModeServiceApp` on.', names), 'General_EnableScheduleModeServiceApp');
});
test('leaves on-screen names, ordinary numbers and query blocks alone', () => {
  assert.strictEqual(core.settingCodeIn('Set "Enable Schedule Mode service app" to Yes. Wait 10 minutes for the settings to apply.', names), null);
  const q = 'Run this to see the "Enable Schedule Mode service app" value:\n\n```sql\nSELECT Value FROM ConfigSetting WHERE ncSettingID = 106\n```\n';
  assert.strictEqual(core.settingCodeIn(q, names), null);
});
test('one retry when the reply names a setting by code, then it is posted', () => {
  const parsed = { outcome: 'REPLIED', reply: 'Check setting 106.' };
  const base = { parsed, tokens: 1, maxTokens: 100, isEscalation: false, remainingToday: 1e6, escalationMaxTokens: 1e5, failed: false, settingRef: 'setting 106' };
  const first = core.decideAfterRun({ ...base, attempt: 1 });
  assert.strictEqual(first.action, 'retry');
  assert.ok(/on-screen name/.test(first.retryFix));
  assert.strictEqual(core.decideAfterRun({ ...base, attempt: 2 }).action, 'post');
});
