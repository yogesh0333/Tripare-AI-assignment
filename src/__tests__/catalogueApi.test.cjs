/* global __dirname */
const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');

function apiWith(fetch) {
  const source = fs.readFileSync(path.join(__dirname, '../breeds/catalogueApi.ts'), 'utf8');
  const compiled = ts.transpileModule(source, {compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText;
  const context = {exports:{}, fetch, setTimeout: callback => { callback(); return 0; }, Promise, Map, Error};
  vm.runInNewContext(compiled, context);
  return context.exports;
}

test('catalogue merges pages, groups and retries transient failures', async () => {
  let attempts = 0;
  const {loadCatalogue} = apiWith(async url => {
    if (url.endsWith('/groups')) return {ok:true, json:async () => ({data:[{id:'g',attributes:{name:'Hound'}}]})};
    if (url.includes('number]=2')) {
      attempts++;
      if (attempts === 1) return {ok:false, status:503};
      return {ok:true, json:async () => ({data:[{id:'b',attributes:{name:'B'},relationships:{group:{data:{id:'g'}}}}]})};
    }
    return {ok:true, json:async () => ({data:[{id:'a',attributes:{name:'A'}}],meta:{pagination:{last:2}}})};
  });
  const breeds = await loadCatalogue();
  assert.equal(attempts, 2);
  assert.equal(breeds.length, 2);
  assert.equal(breeds[1].attributes.group, 'Hound');
});

test('failed page rejects after three attempts instead of publishing a partial list', async () => {
  let attempts = 0;
  const {loadCatalogue} = apiWith(async url => {
    if (url.endsWith('/groups')) return {ok:true, json:async () => ({data:[]})};
    if (url.includes('number]=2')) { attempts++; return {ok:false,status:503}; }
    return {ok:true,json:async () => ({data:[{id:'a',attributes:{name:'A'}}],meta:{pagination:{last:2}}})};
  });
  await assert.rejects(loadCatalogue(), /503/);
  assert.equal(attempts, 3);
});
