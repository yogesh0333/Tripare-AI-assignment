import { CachedImage, pinImages } from "../../CachedImage";
import { Range } from "../../breeds/types";
import { useBreedDetail } from "../../breeds/useBreedDetail";
import { router, useLocalSearchParams } from "expo-router";
import React, { useEffect, useRef, useState } from "react";
import {
  Linking,
  FlatList,
  Pressable,
  ScrollView,
  StyleSheet,
  Text as NativeText,
  View,
  useColorScheme,
  useWindowDimensions,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

function Text(props: React.ComponentProps<typeof NativeText>) {
  const dark = useColorScheme() === 'dark';
  return <NativeText {...props} style={[dark && {color:'#f4f5f8'}, props.style]}/>;
}

const range = (r?: Range, unit = "") =>
  r ? `${r.min ?? "—"}–${r.max ?? "—"} ${unit}` : "Unknown";
export default function Details() {
  const dark = useColorScheme() === 'dark';
  const { id } = useLocalSearchParams<{ id: string }>();
  const breed = useBreedDetail(id);
  const [tab, setTab] = useState<"Overview" | "Traits" | "Gallery">("Overview");
  const [downloadStatus, setDownloadStatus] = useState('');
  const [downloading, setDownloading] = useState(false);
  const download = useRef<AbortController | null>(null);
  useEffect(() => () => download.current?.abort(), []);
  const {width} = useWindowDimensions();
  const photoWidth = width - 40;
  const a = breed?.attributes;
  const saveForOffline = async () => {
    if (!a || downloading) return;
    const controller = new AbortController();
    download.current = controller;
    setDownloading(true);
    const urls = (a.images ?? []).flatMap(photo => [photo.thumb ?? photo.url, photo.medium ?? photo.url].filter((url): url is string => Boolean(url)));
    try {
      await pinImages(urls, controller.signal, (done,total) => setDownloadStatus(`Saving images ${done}/${total}`));
      setDownloadStatus('Images saved for offline use.');
    } catch (error) { if (!controller.signal.aborted) setDownloadStatus(error instanceof Error ? error.message : 'Could not save images.'); }
    finally { if (!controller.signal.aborted) setDownloading(false); }
  };
  return (
    <SafeAreaView style={[s.page, dark && {backgroundColor:'#121a28'}]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Back to breeds"
        style={s.backButton}
        onPress={() => {
          if (router.canGoBack()) router.back();
          else router.replace("/");
        }}
      >
        <Text style={s.link}>‹ Breeds</Text>
      </Pressable>
      <Text style={[s.title, dark && {color:'#f4f5f8'}]}>{a?.name ?? "Breed details"}</Text>
      <View style={s.tabs}>
        {(["Overview", "Traits", "Gallery"] as const).map((t) => (
          <Pressable
            key={t}
            onPress={() => setTab(t)}
            style={[s.tab, dark && {backgroundColor:'#303a4d'}, tab === t && s.active]}
          >
            <Text style={tab === t ? {color:'#17223b'} : undefined}>{t}</Text>
          </Pressable>
        ))}
      </View>
      {!a ? (
        <Text>Loading saved details…</Text>
      ) : tab === "Gallery" ? (
        <View style={{flex:1}}>
        <Pressable accessibilityRole="button" disabled={downloading} onPress={() => void saveForOffline()} style={s.offlineButton}>
          <Text style={{color:'#17223b'}}>{downloading ? 'Saving…' : 'Save this breed’s images offline'}</Text>
        </Pressable>
        {!!downloadStatus && <Text accessibilityLiveRegion="polite">{downloadStatus}</Text>}
        <FlatList
          horizontal
          pagingEnabled
          data={a.images ?? []}
          initialNumToRender={1}
          maxToRenderPerBatch={1}
          windowSize={3}
          keyExtractor={(photo, index) => photo.url ?? String(index)}
          getItemLayout={(_, index) => ({length:photoWidth, offset:photoWidth * index, index})}
          renderItem={({item: photo}) => (
            <View style={{width:photoWidth}}>
              <CachedImage uri={photo.medium ?? photo.url} style={[s.image, {width:photoWidth}]}/>
              <Text>{photo.attribution?.author ?? "Unknown author"} · {photo.attribution?.license ?? "Unknown license"}</Text>
              <Text onPress={() => { if (photo.attribution?.source_url) void Linking.openURL(photo.attribution.source_url); }} style={s.link}>{photo.attribution?.source ?? "Source"}</Text>
            </View>
          )}
        />
        </View>
      ) : (
        <ScrollView contentContainerStyle={s.content}>
          {tab === "Overview" ? (
            <>
              <Text>{a.description || "No description available."}</Text>
              <Text>Life span: {range(a.life, "years")}</Text>
              <Text>Male weight: {range(a.male_weight, "kg")}</Text>
              <Text>Female weight: {range(a.female_weight, "kg")}</Text>
              <Text>Male height: {range(a.male_height, "cm")}</Text>
              <Text>Female height: {range(a.female_height, "cm")}</Text>
              <Text>
                Origin:{" "}
                {[a.origin?.country, a.origin?.region, a.origin?.era]
                  .filter(Boolean)
                  .join(", ") || "Unknown"}
              </Text>
              <Text>
                Other names: {a.other_names?.join(", ") || "None listed"}
              </Text>
              <Text>
                Recognized by: {a.recognized_by?.join(", ") || "Unknown"}
              </Text>
            </>
          ) : tab === "Traits" ? (
            <>
              {Object.entries(a.traits ?? {})
                .filter(
                  (entry): entry is [string, number] =>
                    typeof entry[1] === "number",
                )
                .map(([name, value]) => (
                  <View key={name}>
                    <Text>
                      {name.replaceAll("_", " ")}: {value}
                      {name === "exercise_minutes" ? " min" : "/5"}
                    </Text>
                    <View style={s.meter}>
                      <View
                        style={[
                          s.fill,
                          {
                            width: `${Math.max(0, Math.min(100, (value / (name === "exercise_minutes" ? 120 : 5)) * 100))}%`,
                          },
                        ]}
                      />
                    </View>
                  </View>
                ))}
              <Text>
                Temperament:{" "}
                {Array.isArray(a.traits?.temperament)
                  ? a.traits.temperament.join(", ")
                  : "Unknown"}
              </Text>
            </>
          ) : null}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}
const s = StyleSheet.create({
  page: {
    flex: 1,
    paddingHorizontal: 20,
    paddingBottom: 20,
    backgroundColor: "#f7f7fb",
  },
  backButton: {
    marginTop: 20,
    minHeight: 48,
    justifyContent: "center",
    alignSelf: "flex-start",
    paddingRight: 24,
  },
  link: { color: "#315bd7", paddingVertical: 8 },
  title: { fontSize: 26, fontWeight: "800", color: "#17223b" },
  tabs: { flexDirection: "row", gap: 8, marginVertical: 16 },
  offlineButton: {alignSelf:'flex-start', backgroundColor:'#b9caff', padding:10, borderRadius:8, marginBottom:10},
  tab: { padding: 10, backgroundColor: "#e9ebf0", borderRadius: 8 },
  active: { backgroundColor: "#b9caff" },
  content: { gap: 14, paddingBottom: 40 },
  meter: {
    height: 8,
    backgroundColor: "#dce3ef",
    borderRadius: 4,
    marginTop: 5,
  },
  fill: { height: 8, backgroundColor: "#315bd7", borderRadius: 4 },
  image: { height: 300, backgroundColor: "#dce3ef" },
});
