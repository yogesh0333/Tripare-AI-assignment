/* global __dirname */
const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');
const domain = require('../domain');

function repositoryWith(store, fetch) {
  const source = fs.readFileSync(path.join(__dirname, '../breeds/repository.ts'), 'utf8');
  const compiled = ts.transpileModule(source, {compilerOptions:{module:ts.ModuleKind.CommonJS, esModuleInterop:true}}).outputText;
  const storage = {getItem:async key => store.get(key) ?? null, setItem:async (key,value) => {store.set(key,value);}};
  const context = {exports:{}, fetch, Promise, Error, encodeURIComponent, require: name => name === '../domain' ? domain : storage};
  vm.runInNewContext(compiled, context);
  return context.exports.breedRepository;
}
test('detail refresh is persisted and can be read without network', async () => {
  const store = new Map();
  const repository = repositoryWith(store, async () => ({ok:true, json:async () => ({data:{id:'a',attributes:{name:'Akita'}}})}));
  assert.equal((await repository.refreshDetail('a')).attributes.name, 'Akita');
  assert.equal((await repository.readDetail('a')).attributes.name, 'Akita');
});
test('failed detail refresh preserves the cached record', async () => {
  const store = new Map([['tripare/detail/a', JSON.stringify({id:'a',attributes:{name:'Saved'}})]]);
  const repository = repositoryWith(store, async () => ({ok:false,status:503}));
  await assert.rejects(repository.refreshDetail('a'), /503/);
  assert.equal((await repository.readDetail('a')).attributes.name, 'Saved');
});
