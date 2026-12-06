/* global __dirname */
const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');
const domain = require('../domain');

function createCache(fileSize = 1024) {
  const files = new Map();
  let downloads = 0;
  let network = true;
  class Directory {
    constructor(root, name) { this.uri = `${root}/${name}`; }
    create() {}
    list() { return [...files.keys()].filter(uri => uri.startsWith(`${this.uri}/`)).map(uri => new File(null, uri)); }
  }
  class File {
    constructor(dir, name) { this.uri = dir ? `${dir.uri}/${name}` : name; }
    get exists() { return files.has(this.uri); }
    get size() { return files.get(this.uri)?.size ?? 0; }
    get modificationTime() { return files.get(this.uri)?.time ?? 0; }
    delete() { files.delete(this.uri); }
    async copy(target) { await Promise.resolve(); files.set(target.uri, { ...files.get(this.uri) }); }
    async move(target) { await Promise.resolve(); const data = files.get(this.uri); files.delete(this.uri); files.set(target.uri, data); this.uri = target.uri; }
    static async downloadFileAsync(url, target, options) { downloads++; if (!network || options.signal.aborted) throw new Error('offline'); files.set(target.uri, {size:fileSize,time:downloads}); return target; }
  }
  const source = fs.readFileSync(path.join(__dirname, '../CachedImage.tsx'), 'utf8');
  const compiled = ts.transpileModule(source, {compilerOptions:{module:ts.ModuleKind.CommonJS, jsx:ts.JsxEmit.ReactJSX, esModuleInterop:true}}).outputText;
  const context = {exports:{}, Promise, AbortController, require: name => {
    if (name === 'expo-file-system') return {Directory,File,Paths:{cache:'cache',document:'document'}};
    if (name === '../domain' || name === './domain') return domain;
    if (name === 'expo-image') return {Image:()=>null};
    if (name === 'react/jsx-runtime') return {jsx:()=>null};
    if (name === 'react') return {};
    throw new Error(`Unexpected module ${name}`);
  }};
  vm.runInNewContext(compiled, context);
  return {resolve:context.exports.resolveCachedImage, pin:context.exports.pinImages, disconnect:()=>{network=false;}, count:()=>downloads};
}

test('downloaded image is served from the filesystem while offline', async () => {
  const cache = createCache();
  const controller = new AbortController();
  const online = await cache.resolve('https://example.com/a.webp', controller.signal);
  cache.disconnect();
  const offline = await cache.resolve('https://example.com/a.webp', controller.signal);
  assert.equal(offline, online);
  assert.match(offline, /^cache\/breed-images\//);
  assert.equal(cache.count(), 1);
});

test('gallery preview falls back to a previously cached medium image while offline', async () => {
  const cache = createCache();
  const signal = new AbortController().signal;
  const medium = 'https://example.com/medium.webp';
  const local = await cache.resolve(medium, signal);
  cache.disconnect();
  assert.equal(await cache.resolve('https://example.com/thumb.webp', signal, medium), local);
});
test('aborted image request does not start a download', async () => {
  const cache = createCache();
  const controller = new AbortController();
  controller.abort();
  await cache.resolve('https://example.com/a.webp', controller.signal);
  assert.equal(cache.count(), 0);
});
test('cache evicts the oldest downloaded image when the byte limit is exceeded', async () => {
  const cache = createCache(11 * 1024 * 1024);
  const signal = new AbortController().signal;
  await cache.resolve('https://example.com/a.webp', signal);
  const latest = await cache.resolve('https://example.com/b.webp', signal);
  cache.disconnect();
  assert.equal(await cache.resolve('https://example.com/b.webp', signal), latest);
  assert.equal(await cache.resolve('https://example.com/a.webp', signal), 'https://example.com/a.webp');
});
test('explicitly saved images remain available offline and duplicate URLs download once', async () => {
  const cache = createCache();
  const signal = new AbortController().signal;
  const progress = [];
  await cache.pin(['https://example.com/a.webp', 'https://example.com/b.webp', 'https://example.com/a.webp'], signal, (done, total) => progress.push(`${done}/${total}`));
  cache.disconnect();
  assert.match(await cache.resolve('https://example.com/b.webp', signal), /^document\/breed-offline-pack\//);
  assert.deepEqual(progress, ['0/2', '1/2', '2/2']);
  assert.equal(cache.count(), 2);
});

test('saving an already viewed preview promotes the file without another download', async () => {
  const cache = createCache();
  const signal = new AbortController().signal;
  const uri = 'https://example.com/seen.webp';
  await cache.resolve(uri, signal);
  cache.disconnect();
  await cache.pin([uri], signal, () => {});
  assert.match(await cache.resolve(uri, signal), /^document\/breed-offline-pack\//);
  assert.equal(cache.count(), 1);
});
test('offline save reports network errors without claiming an image was saved', async () => {
  const cache = createCache();
  cache.disconnect();
  const signal = new AbortController().signal;
  await assert.rejects(cache.pin(['https://example.com/a.webp'], signal, () => {}), /offline/);
  assert.equal(await cache.resolve('https://example.com/a.webp', signal), 'https://example.com/a.webp');
});
test('offline save enforces its storage limit without retaining a partial file', async () => {
  const cache = createCache(513 * 1024 * 1024);
  const signal = new AbortController().signal;
  await assert.rejects(cache.pin(['https://example.com/a.webp'], signal, () => {}), /512 MiB/);
  cache.disconnect();
  assert.equal(await cache.resolve('https://example.com/a.webp', signal), 'https://example.com/a.webp');
});
test('cancelled offline save starts no downloads', async () => {
  const cache = createCache();
  const controller = new AbortController();
  controller.abort();
  await assert.rejects(cache.pin(['https://example.com/a.webp'], controller.signal, () => {}), /canceled/);
  assert.equal(cache.count(), 0);
});
