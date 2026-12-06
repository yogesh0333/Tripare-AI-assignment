import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View, useColorScheme } from 'react-native';
import { pinImages } from '../CachedImage';

export function OfflinePhotosAction({ label, getPhotos }: {
  label: string;
  getPhotos: () => Promise<string[]>;
}) {
  const [status, setStatus] = useState('');
  const [saving, setSaving] = useState(false);
  const controller = useRef<AbortController | null>(null);
  const dark = useColorScheme() === 'dark';
  useEffect(() => () => {
    controller.current?.abort();
    controller.current = null;
  }, []);

  const save = async () => {
    if (controller.current) {
      controller.current.abort();
      return;
    }
    const download = new AbortController();
    controller.current = download;
    setSaving(true);
    setStatus('Preparing photos…');
    try {
      const urls = await getPhotos();
      await pinImages(urls, download.signal, (done, total) => {
        if (total < 20 || done % 10 === 0 || done === total) setStatus(`Saving photos ${done}/${total}`);
      });
      if (!download.signal.aborted) setStatus('Images saved for offline use.');
    } catch (error) {
      if (!download.signal.aborted) setStatus(error instanceof Error ? error.message : 'Could not save photos.');
    } finally {
      if (controller.current === download) {
        controller.current = null;
        setSaving(false);
        if (download.signal.aborted) setStatus('Download canceled. Saved photos are kept.');
      }
    }
  };

  return (
    <View style={styles.container}>
      <Pressable accessibilityRole="button" onPress={() => void save()} style={styles.button}>
        <Text style={styles.label}>{saving ? 'Cancel download' : label}</Text>
      </Pressable>
      {!!status && <Text accessibilityLiveRegion="polite" style={dark && styles.darkStatus}>{status}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: 4, marginBottom: 8 },
  button: { alignSelf: 'flex-start', backgroundColor: '#b9caff', paddingHorizontal: 10, minHeight: 40, justifyContent: 'center', borderRadius: 8 },
  label: { color: '#17223b' },
  darkStatus: { color: '#f4f5f8' },
});
