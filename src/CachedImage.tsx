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
function filename(url: string) {
  let hash = 2166136261;
  let second = 5381;
  for (let i = 0; i < url.length; i++)
    { hash = Math.imul(hash ^ url.charCodeAt(i), 16777619); second = Math.imul(second, 33) ^ url.charCodeAt(i); }
  return `${(hash >>> 0).toString(16)}-${(second >>> 0).toString(16)}.img`;
}
/** Explicitly pin selected images; never silently evict other pinned images. */
export async function pinImages(urls: string[], signal: AbortSignal, onProgress: (done: number, total: number) => void): Promise<void> {
  offlineDirectory.create({idempotent:true, intermediates:true});
  const files = offlineDirectory.list().filter((file): file is File => file instanceof File);
  let used = files.reduce((sum, file) => sum + file.size, 0);
  const unique = [...new Set(urls.filter(Boolean))];
  if (!unique.length) throw new Error('This breed has no images to download.');
  onProgress(0, unique.length);
  for (const [index, url] of unique.entries()) {
    if (signal.aborted) throw new Error('Download canceled.');
    const target = new File(offlineDirectory, filename(url));
    if (!target.exists) {
      const partial = new File(offlineDirectory, `${filename(url)}.partial`);
      if (partial.exists) { used -= partial.size; partial.delete(); }
      try {
        const downloaded = await File.downloadFileAsync(url, partial, {signal});
        if (signal.aborted) throw new Error('Download canceled.');
        if (!downloaded.size) throw new Error('An image download was empty.');
        if (used + downloaded.size > offlineLimit) throw new Error('Offline storage limit of 512 MiB reached.');
        used += downloaded.size;
        downloaded.move(target);
      } catch (error) { if (partial.exists) partial.delete(); throw error; }
    }
    onProgress(index + 1, unique.length);
  }
}
export function resolveCachedImage(url: string, signal: AbortSignal): Promise<string> {
  let result = url;
  const job = queue.then(async () => {
    if (signal.aborted) return;
    const offline = new File(offlineDirectory, filename(url));
    if (offline.exists) { result = offline.uri; return; }
    directory.create({ idempotent: true, intermediates: true });
    const target = new File(directory, filename(url));
    if (target.exists) {
      result = target.uri;
      return;
    }
    const temporary = new File(directory, `${filename(url)}.partial`);
    if (temporary.exists) temporary.delete();
    let downloaded: File;
    try {
      downloaded = await File.downloadFileAsync(url, temporary, { signal });
      if (downloaded.size === 0 || downloaded.size > limit) {
        downloaded.delete();
        return;
      }
      downloaded.move(target);
    } catch (error) {
      if (temporary.exists) temporary.delete();
      throw error;
    }
    const files = directory.list().filter((file): file is File => file instanceof File);
    const evictions = new Set(selectEvictions(files.map(file => ({uri:file.uri, size:file.size, modified:file.modificationTime ?? 0})), limit, downloaded.uri));
    for (const file of files) if (evictions.has(file.uri)) file.delete();
    result = downloaded.uri;
  });
  queue = job.catch(() => {});
  return job.then(() => result).catch(() => url);
}
export function CachedImage({
  uri,
  style,
  thumbnail = false,
}: {
  uri?: string;
  style: StyleProp<ImageStyle>;
  thumbnail?: boolean;
}) {
  const [source, setSource] = useState<{ url: string; local: string }>();
  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    if (uri)
      void resolveCachedImage(uri, controller.signal).then((value) => {
        if (active) setSource({ url: uri, local: value });
      });
    return () => {
      active = false;
      controller.abort();
    };
  }, [uri]);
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
