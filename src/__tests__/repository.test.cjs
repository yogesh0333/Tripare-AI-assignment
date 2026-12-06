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
  const storage = {getItem:async key => store.get(key) ?? null, setItem:async (key,value) => {store.set(key,value);}, multiSet:async entries => { for (const [key, value] of entries) store.set(key, value); }};
  const requireModule = name => {
    if (name === '../domain') return domain;
    if (name === './types') return { photoPreview: photo => photo.thumb ?? photo.medium ?? photo.url };
    return storage;
  };
  const context = {exports:{}, fetch, Promise, Error, encodeURIComponent, require:requireModule};
  vm.runInNewContext(compiled, context);
  return context.exports.breedRepository;
}
test('detail refresh is persisted and can be read without network', async () => {
  const store = new Map();
  const repository = repositoryWith(store, async () => ({ok:true, json:async () => ({data:{id:'a',attributes:{name:'Akita'}}})}));
  assert.equal((await repository.refreshDetail('a')).attributes.name, 'Akita');
  assert.equal((await repository.readDetail('a')).attributes.name, 'Akita');
});

test('small list index keeps filters and thumbnails while full records remain available offline', async () => {
  const repository = repositoryWith(new Map(), async () => { throw new Error('offline'); });
  const record = {id:'a', attributes:{name:'Akita', traits:{good_with_dogs:4, shedding:5}, images:[{thumb:'thumb-1'}, {thumb:'thumb-2'}]}};
  await repository.saveCatalogue([record], 1000);
  const indexed = (await repository.readIndex()).data[0];
  assert.equal(indexed.attributes.image.url, 'thumb-1');
  assert.equal(indexed.attributes.traits.good_with_dogs, 4);
  assert.equal(indexed.attributes.images, undefined);
  assert.equal((await repository.readDetail('a')).attributes.images.length, 2);
  assert.deepEqual(Array.from(await repository.cataloguePhotoUris()), ['thumb-1','thumb-1','thumb-2']);
});
test('failed detail refresh preserves the cached record', async () => {
  const store = new Map([['tripare/detail/a', JSON.stringify({id:'a',attributes:{name:'Saved'}})]]);
  const repository = repositoryWith(store, async () => ({ok:false,status:503}));
  await assert.rejects(repository.refreshDetail('a'), /503/);
  assert.equal((await repository.readDetail('a')).attributes.name, 'Saved');
});
