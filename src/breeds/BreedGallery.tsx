import { FlatList, Linking, StyleSheet, Text, View, useColorScheme } from 'react-native';
import { CachedImage } from '../CachedImage';
import type { Photo } from './types';

const emptyPhotos: Photo[] = [];

export function photoPreview(photo: Photo) {
  return photo.thumb ?? photo.medium ?? photo.url;
}

export function BreedGallery({ photos = emptyPhotos }: { photos?: Photo[] }) {
  const dark = useColorScheme() === 'dark';
  const textColor = dark ? '#f4f5f8' : '#17223b';
  const sourceColor = dark ? '#b9caff' : '#315bd7';

  return (
    <FlatList
      style={styles.list}
      contentContainerStyle={styles.content}
      data={photos}
      initialNumToRender={3}
      maxToRenderPerBatch={3}
      windowSize={3}
      keyExtractor={(photo, index) => photo.id ?? `${photoPreview(photo)}-${index}`}
      ListEmptyComponent={<Text style={{ color: textColor }}>No photos available.</Text>}
      renderItem={({ item: photo }) => {
        const source = photo.attribution?.source_url;
        return (
          <View style={styles.row}>
            <CachedImage
              uri={photoPreview(photo)}
              fallbackCachedUri={photo.medium ?? photo.url}
              style={styles.preview}
              thumbnail
            />
            <View style={styles.credit}>
              <Text style={{ color: textColor }}>{photo.attribution?.author ?? 'Unknown author'}</Text>
              <Text style={{ color: textColor }}>{photo.attribution?.license ?? 'Unknown license'}</Text>
              {source && (
                <Text accessibilityRole="link" style={[styles.source, { color: sourceColor }]} onPress={() => void Linking.openURL(source).catch(() => {})}>
                  {photo.attribution?.source ?? 'Source'}
                </Text>
              )}
            </View>
          </View>
        );
      }}
    />
  );
}

const styles = StyleSheet.create({
  list: { flex: 1 },
  content: { gap: 12, paddingBottom: 12 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  preview: { width: 144, height: 144, borderRadius: 10, backgroundColor: '#dce3ef' },
  credit: { flex: 1, gap: 4 },
  source: { paddingVertical: 8 },
});
