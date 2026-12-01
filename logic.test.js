const test = require('node:test');
const assert = require('node:assert');
const { assess, summarise } = require('./logic.js');

const today = '2026-12-01';
const base = { priority: 'P1', due: '2026-11-28', lastUpdate: '2026-11-30', reason: 'supplier', delivered: false };
const run = (changes) => assess({ ...base, ...changes }, today);

test('future order is on track', () => assert.equal(run({ due: '2026-12-05' }).risk, 'On track'));
test('due today is not late', () => assert.equal(run({ due: today }).daysLate, 0));
test('delivered order is never late', () => assert.equal(run({ delivered: true }).risk, 'On track'));
test('short P1 delay is medium', () => assert.equal(run({}).risk, 'Medium'));
test('late P0 is high', () => assert.equal(run({ priority: 'P0' }).risk, 'High'));
test('7 days late is still medium', () => assert.equal(run({ due: '2026-11-24' }).risk, 'Medium'));
test('8 days late is high', () => assert.equal(run({ due: '2026-11-23' }).risk, 'High'));
test('2 silent days does not escalate', () => assert.equal(run({ priority: 'P0', lastUpdate: '2026-11-29' }).escalate, false));
test('3 silent days escalates', () => assert.equal(run({ priority: 'P0', lastUpdate: '2026-11-28' }).escalate, true));
test('summary counts late orders', () => {
  const s = summarise([run({}), run({ delivered: true })]);
  assert.deepStrictEqual([s.total, s.late, s.topReason], [2, 1, 'supplier']);
});
