import { Directory, File, Paths } from "expo-file-system";
import { Image, ImageStyle } from "expo-image";
import React, { useEffect, useState } from "react";
import { StyleProp } from "react-native";
import { selectEvictions } from './domain';

const limit = 20 * 1024 * 1024;
const directory = new Directory(Paths.cache, "breed-images");
// The offline pack is separate from the evictable browsing cache.
const offlineDirectory = new Directory(Paths.document, "breed-offline-pack");
const offlineLimit = 512 * 1024 * 1024;
let queue: Promise<void> = Promise.resolve();
let offlineQueue: Promise<void> = Promise.resolve();
function filename(url: string) {
  let hash = 2166136261;
  let second = 5381;
  for (let i = 0; i < url.length; i++)
    { hash = Math.imul(hash ^ url.charCodeAt(i), 16777619); second = Math.imul(second, 33) ^ url.charCodeAt(i); }
  return `${(hash >>> 0).toString(16)}-${(second >>> 0).toString(16)}.img`;
}
/** Explicitly pin selected images; never silently evict other pinned images. */
export function pinImages(urls: string[], signal: AbortSignal, onProgress: (done: number, total: number) => void): Promise<void> {
  const job = offlineQueue.then(() => saveImages(urls, signal, onProgress));
  offlineQueue = job.catch(() => {});
  return job;
}

async function saveImages(urls: string[], signal: AbortSignal, onProgress: (done: number, total: number) => void) {
  if (signal.aborted) throw new Error('Download canceled.');
  offlineDirectory.create({idempotent:true, intermediates:true});
  const files = offlineDirectory.list().filter((file): file is File => file instanceof File);
  let used = files.reduce((sum, file) => sum + file.size, 0);
  const unique = [...new Set(urls.filter(Boolean))];
  if (!unique.length) throw new Error('No photos are available to download.');
  let failed = 0;
  let firstFailure: unknown;
  onProgress(0, unique.length);
  for (const [index, url] of unique.entries()) {
    if (signal.aborted) throw new Error('Download canceled.');
    const target = new File(offlineDirectory, filename(url));
    if (!target.exists) {
      const partial = new File(offlineDirectory, `${filename(url)}.partial`);
      if (partial.exists) { used -= partial.size; partial.delete(); }
      try {
        const browsingCopy = new File(directory, filename(url));
        if (browsingCopy.exists) await browsingCopy.copy(partial);
        const downloaded = partial.exists ? partial : await File.downloadFileAsync(url, partial, {signal});
        if (signal.aborted) throw new Error('Download canceled.');
        if (!downloaded.size) throw new Error('An image download was empty.');
        if (used + downloaded.size > offlineLimit) {
          downloaded.delete();
          throw new RangeError('Offline storage limit of 512 MiB reached.');
        }
        const size = downloaded.size;
        await downloaded.move(target);
        used += size;
      } catch (error) {
        if (partial.exists) partial.delete();
        if (signal.aborted || error instanceof RangeError) throw error;
        failed++;
        firstFailure ??= error;
      }
    }
    onProgress(index + 1, unique.length);
  }
  if (failed === 1 && unique.length === 1) throw firstFailure;
  if (failed) throw new Error(`Saved ${unique.length - failed} of ${unique.length} photos. Retry for the remaining photos.`);
}
function cachedFileUri(url: string) {
  const file = filename(url);
  const saved = new File(offlineDirectory, file);
  if (saved.exists) return saved.uri;
  const cached = new File(directory, file);
  return cached.exists ? cached.uri : undefined;
}

export function resolveCachedImage(url: string, signal: AbortSignal, fallbackCachedUri?: string): Promise<string> {
  let result = url;
  const job = queue.then(async () => {
    if (signal.aborted) return;
    const cached = cachedFileUri(url);
    if (cached) { result = cached; return; }
    directory.create({ idempotent: true, intermediates: true });
    const target = new File(directory, filename(url));
    const temporary = new File(directory, `${filename(url)}.partial`);
    if (temporary.exists) temporary.delete();
    let downloaded: File;
    try {
      downloaded = await File.downloadFileAsync(url, temporary, { signal });
      if (downloaded.size === 0 || downloaded.size > limit) {
        downloaded.delete();
        return;
      }
      await downloaded.move(target);
    } catch (error) {
      if (temporary.exists) temporary.delete();
      throw error;
    }
    const files = directory.list().filter((file): file is File => file instanceof File);
    const evictions = new Set(selectEvictions(files.map(file => ({uri:file.uri, size:file.size, modified:file.modificationTime ?? 0})), limit, downloaded.uri));
    for (const file of files) if (evictions.has(file.uri)) file.delete();
    result = downloaded.uri;
  });
  const completed = job.catch(() => {});
  queue = completed;
  return completed.then(() => {
    if (result !== url || signal.aborted || !fallbackCachedUri || fallbackCachedUri === url) return result;
    try { return cachedFileUri(fallbackCachedUri) ?? url; }
    catch { return url; }
  });
}
export function CachedImage({
  uri,
  style,
  thumbnail = false,
  fallbackCachedUri,
}: {
  uri?: string;
  style: StyleProp<ImageStyle>;
  thumbnail?: boolean;
  fallbackCachedUri?: string;
}) {
  const [source, setSource] = useState<{ url: string; local: string }>();
  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    if (uri)
      void resolveCachedImage(uri, controller.signal, fallbackCachedUri).then((value) => {
        if (active) setSource({ url: uri, local: value });
      });
    return () => {
      active = false;
      controller.abort();
    };
  }, [uri, fallbackCachedUri]);
  return (
    <Image
      source={source?.url === uri ? source?.local : undefined}
      style={style}
      cachePolicy="none"
      contentFit="cover"
      decodeFormat={thumbnail ? "rgb" : "argb"}
      enforceEarlyResizing={thumbnail}
    />
  );
}
