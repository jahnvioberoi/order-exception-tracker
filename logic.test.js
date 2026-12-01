const test = require('node:test');
const assert = require('node:assert/strict');
const Logic = require('./logic.js');
const today = '2026-12-01';
const base = {
  id: 'X-001', item: 'Unit', owner: 'Ana', priority: 'P1',
  due: '2026-11-28', lastUpdate: '2026-11-30',
  reason: 'supplier', status: 'Open', delivered: false,
  createdAt: '2026-11-20', eta: '', history: []
};
const run = (changes) => Logic.assess({...base, ...changes}, today);

test('ISO dates: rejects invalid and nonexistent calendar days', () => {
  assert.equal(Logic.toDay('2026-02-30'), null);
  assert.equal(Logic.toDay('2026-13-01'), null);
  assert.equal(Logic.toDay('2026-1-01'), null);
  assert.equal(Logic.toDay(''), null);
  assert.notEqual(Logic.toDay('2024-02-29'), null);
});
test('date offsets work correctly across month boundaries', () => {
  assert.equal(Logic.dateOffset('2026-12-01', -1), '2026-11-30');
  assert.equal(Logic.daysBetween('2026-11-29', '2026-12-01'), 2);
});
test('future order is on track', () => assert.equal(run({due:'2026-12-05'}).risk,'On track'));
test('due today is not late', () => assert.equal(run({due:today}).daysLate,0));
test('delivered order is never late', () => assert.equal(run({delivered:true}).risk,'On track'));
test('resolved exception is not late', () => assert.equal(run({status:'Resolved'}).daysLate,0));
test('short P1 delay is medium', () => assert.equal(run({}).risk,'Medium'));
test('late P0 is high', () => assert.equal(run({priority:'P0'}).risk,'High'));
test('7 days late is still medium', () => assert.equal(run({due:'2026-11-24'}).risk,'Medium'));
test('8 days late is high', () => assert.equal(run({due:'2026-11-23'}).risk,'High'));
test('2 silent days does not escalate', () => assert.equal(run({priority:'P0',lastUpdate:'2026-11-29'}).escalate,false));
test('3 silent days escalates', () => assert.equal(run({priority:'P0',lastUpdate:'2026-11-28'}).escalate,true));
test('invalid due date is flagged as data issue, not on track', () => assert.equal(run({due:'2026-02-30'}).risk,'Data issue'));
test('invalid last update is flagged, does not silently suppress escalation', () => {
  assert.equal(run({priority:'P0',lastUpdate:'no-date'}).risk,'Data issue');
});
test('blocked item requests a plan rather than silently clearing', () => {
  assert.match(run({status:'Blocked'}).nextStep, /Unblock/);
});
test('summary counts active/late/resolved/blocked consistently', () => {
  const rows=[run({}),run({status:'Resolved'}),run({status:'Blocked'})];
  const s=Logic.summarise(rows,today);
  assert.deepEqual([s.total,s.active,s.resolved,s.late,s.blocked,s.topReason],[3,2,1,2,1,'supplier']);
});
test('editing requires a meaningful note (not timestamp-only)', () => {
  assert.throws(()=>Logic.editOrder(base,{status:'In progress',owner:'Ana',reason:'supplier',eta:'',note:''},today),/action taken/);
});
test('editing validates ETA and owner', () => {
  assert.throws(()=>Logic.editOrder(base,{status:'In progress',owner:'A',reason:'supplier',eta:'',note:'Called vendor'},today),/owner/);
  assert.throws(()=>Logic.editOrder(base,{status:'In progress',owner:'Ana',reason:'supplier',eta:'2026-02-30',note:'Called vendor'},today),/recovery ETA/);
});
test('saving an action creates history, advances lastUpdate, updates owner and ETA', () => {
  const updated=Logic.editOrder(base,{status:'In progress',owner:'Priya',reason:'customs',eta:'2026-12-04',note:'Requested clearance documents'},today);
  assert.equal(updated.lastUpdate,today);
  assert.equal(updated.history.length,1);
  assert.equal(updated.history[0].previousStatus,'Open');
  assert.equal(updated.history[0].status,'In progress');
  assert.equal(updated.owner,'Priya');
  assert.equal(updated.eta,'2026-12-04');
  assert.equal(base.history.length,0,'original object must remain unchanged');
});
test('resolution removes active risk and records the closure', () => {
  const updated=Logic.editOrder({...base,priority:'P0',lastUpdate:'2026-11-25'},{status:'Resolved',owner:'Ana',reason:'supplier',eta:'',note:'Supplier confirmed delivery'},today);
  assert.equal(Logic.assess(updated,today).risk,'On track');
  assert.equal(updated.resolvedAt,today);
  assert.equal(Logic.summarise([Logic.assess(updated,today)],today).active,0);
});
test('reopened exception re-enters worklist and clears closure date', () => {
  const closed={...base,status:'Resolved',resolvedAt:'2026-11-29'};
  const opened=Logic.editOrder(closed,{status:'Open',owner:'Ana',reason:'supplier',eta:'',note:'Issue returned after retest'},today);
  assert.equal(opened.resolvedAt,null);
  assert.equal(Logic.summarise([Logic.assess(opened,today)],today).active,1);
});
test('weekly activity distinguishes current and previous week', () => {
  const rows=[run({createdAt:'2026-11-29',history:[{date:'2026-12-01',previousStatus:'Open',status:'Resolved',action:'Fixed'}]}),run({createdAt:'2026-11-22',history:[{date:'2026-11-22',previousStatus:'Open',status:'In progress',action:'Called vendor'}]})];
  const a=Logic.summarise(rows,today).activity;
  assert.deepEqual([a.current.opened,a.previous.opened,a.current.resolved,a.previous.updates],[1,1,1,1]);
});
test('report is explicitly synthetic and contains escalation owners', () => {
  const report=Logic.report([run({priority:'P0',lastUpdate:'2026-11-25'})],today);
  assert.match(report,/owner: Ana/);
  assert.match(report,/synthetic data/);
});

test('invalid planned due date can be corrected with a documented action',()=>{
  const bad={...base,due:'invalid'};
  const good=Logic.editOrder(bad,{status:'Open',owner:'Ana',reason:'data',due:'2026-12-05',eta:'',note:'Corrected due date from source record'},today);
  assert.equal(Logic.assess(good,today).risk,'On track');
});


test('invalid AngularJS model values cannot silently clear ETA or retain due date', () => {
  const valid = {status:'In progress',owner:'Ana',reason:'supplier',due:'2026-11-28',eta:'2026-12-04',note:'Called supplier for update'};
  assert.throws(() => Logic.editOrder(base, {...valid, eta: undefined}, today), /recovery ETA/);
  assert.throws(() => Logic.editOrder(base, {...valid, due: undefined}, today), /planned due date/);
  assert.throws(() => Logic.editOrder(base, {...valid, eta: '12\/05\/2026'}, today), /recovery ETA/);
  assert.throws(() => Logic.editOrder(base, {...valid, due: '12\/05\/2026'}, today), /planned due date/);
});

test('blank ETA is an intentional, permitted change when explicitly supplied', () => {
  const changed = Logic.editOrder({...base, eta:'2026-12-04'}, {status:'In progress',owner:'Ana',reason:'supplier',due:base.due,eta:'',note:'Supplier cannot confirm a revised ETA'},today);
  assert.equal(changed.eta,'');
  assert.equal(changed.history[0].previousEta,'2026-12-04');
  assert.equal(changed.history[0].eta,'');
});

test('changing a late high priority due date leaves a clear audit trail', () => {
  const late = {...base, priority:'P0', due:'2026-11-25',history:[]};
  assert.equal(Logic.assess(late,today).risk,'High');
  const changed = Logic.editOrder(late, {status:'In progress',owner:'Ana',reason:'capacity',due:'2027-01-01',eta:'2027-01-03',note:'Confirmed revised supplier timeline'}, today);
  assert.equal(Logic.assess(changed,today).risk,'On track');
  assert.deepEqual({previousDue:changed.history[0].previousDue,due:changed.history[0].due,previousReason:changed.history[0].previousReason,reason:changed.history[0].reason}, {previousDue:'2026-11-25',due:'2027-01-01',previousReason:'supplier',reason:'capacity'});
});

test('executive report labels active records open orders, not open exceptions', () => {
  const r = Logic.report([run({due:'2026-12-05'}),run({due:'2026-11-25'})],today);
  assert.match(r,/Open orders: 2/);
  assert.doesNotMatch(r,/Open: /);
});
