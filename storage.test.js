const test = require('node:test');
const assert = require('node:assert/strict');
const Store = require('./storage.js');
function memoryStorage() {
  const data = new Map();
  return {
    getItem: key => data.has(key) ? data.get(key) : null,
    setItem: (key,value) => data.set(key, value),
    removeItem: key => data.delete(key)
  };
}
const sample = [{id:'X1',item:'A',due:'2026-12-01',lastUpdate:'2026-11-30',history:[]}];
test('saves and reloads in versioned local storage',()=>{
  const storage=memoryStorage();
  assert.equal(Store.save(storage,sample),true);
  assert.deepEqual(Store.load(storage,()=>[]),sample);
});
test('loads sample data when storage is empty',()=>{
  const storage=memoryStorage();
  assert.deepEqual(Store.load(storage,()=>sample),sample);
});
test('corrupt payload returns safe fallback',()=>{
  const storage=memoryStorage();
  storage.setItem(Store.KEY,'{garbled');
  assert.deepEqual(Store.load(storage,()=>sample),sample);
});
test('unexpected data format returns safe fallback',()=>{
  const storage=memoryStorage();
  storage.setItem(Store.KEY,JSON.stringify({version:1,orders:[]}));
  assert.deepEqual(Store.load(storage,()=>sample),sample);
});
test('reset clears saved state',()=>{
  const storage=memoryStorage();
  Store.save(storage,sample);
  assert.equal(Store.reset(storage),true);
  assert.deepEqual(Store.load(storage,()=>[]),[]);
});
test('storage errors do not crash demo',()=>{
  const broken={getItem:()=>{throw Error('denied')},setItem:()=>{throw Error('denied')},removeItem:()=>{throw Error('denied')}};
  assert.deepEqual(Store.load(broken,()=>sample),sample);
  assert.equal(Store.save(broken,sample),false);
  assert.equal(Store.reset(broken),false);
});
