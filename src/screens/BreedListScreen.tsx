import { router } from "expo-router";
import { emptyFilters, FilterControls } from "../Filters";
import { CachedImage } from "../CachedImage";
import { sizeBand, matchesBreed } from "../domain";
import { useCatalogueSync } from "../breeds/useCatalogueSync";
import { breedRepository } from '../breeds/repository';
import { OfflinePhotosAction } from '../breeds/OfflinePhotosAction';
import { CatalogueBreed as Breed } from "../breeds/CatalogueContext";
import React, { memo, useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  useColorScheme,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const image = (b: Breed) =>
  b.attributes.images?.[0]?.thumb ??
  b.attributes.image?.url ??
  b.attributes.images?.[0]?.url;
const age = (value?: number) =>
  value ? `${Math.round((Date.now() - value) / 60000)} min ago` : "never";
const band = (b: Breed) =>
  sizeBand(b.attributes.male_weight?.max ?? b.attributes.female_weight?.max);

const BreedRow = memo(function BreedRow({
  breed,
  showGroup,
}: {
  breed: Breed;
  showGroup: boolean;
}) {
  const dark = useColorScheme() === 'dark';
  const thumbnail = image(breed);
  return (
    <View>
      {showGroup && (
        <Text style={[s.section, dark && {color:'#f4f5f8'}]}>{breed.attributes.group ?? "Other"}</Text>
      )}
      <Pressable
        style={[s.card, dark && {backgroundColor:'#253044'}]}
        onPress={() =>
          router.push({ pathname: "/breed/[id]", params: { id: breed.id } })
        }
      >
        {thumbnail ? (
          <CachedImage style={s.thumb} uri={thumbnail} thumbnail />
        ) : (
          <View style={s.thumb} />
        )}
        <View style={s.body}>
          <Text style={[s.name, dark && {color:'#f4f5f8'}]}>{breed.attributes.name}</Text>
          <Text style={[s.muted, dark && {color:'#bdc7d7'}]}>
            {breed.attributes.group ?? "Unclassified"} · {band(breed)}
          </Text>
          <Text numberOfLines={2} style={[s.description, dark && {color:'#d5dbe5'}]}>
            {breed.attributes.description ?? "No description available."}
          </Text>
        </View>
      </Pressable>
    </View>
  );
});

export default function App() {
  const dark = useColorScheme() === 'dark';
  const [filters, setFilters] = useState(emptyFilters);
  const [selectedGroups, setSelectedGroups] = useState<string[]>([]);
  const [search, setSearch] = useState("");
  const { breeds, synced, loading, refreshing, online, error, sync } =
    useCatalogueSync();
  const [query, setQuery] = useState("");
  const groups = useMemo(
    () => [
      "All",
      ...Array.from(
        new Set(breeds.map((b) => b.attributes.group ?? "Other")),
      ).sort(),
    ],
    [breeds],
  );
  useEffect(() => {
    const timer = setTimeout(() => setQuery(search), 250);
    return () => clearTimeout(timer);
  }, [search]);
  const visible = useMemo(
    () =>
      breeds
        .filter((b) => matchesBreed(b, query, selectedGroups, filters))
        .sort(
          (a, b) =>
            (a.attributes.group ?? "Other").localeCompare(
              b.attributes.group ?? "Other",
            ) || a.attributes.name.localeCompare(b.attributes.name),
        ),
    [breeds, selectedGroups, query, filters],
  );
  const renderBreed = useCallback(
    ({ item, index }: { item: Breed; index: number }) => (
      <BreedRow
        breed={item}
        showGroup={
          index === 0 ||
          visible[index - 1].attributes.group !== item.attributes.group
        }
      />
    ),
    [visible],
  );
  if (loading)
    return (
      <SafeAreaView style={[s.center, dark && {backgroundColor:'#121a28'}]}>
        <ActivityIndicator size="large" />
        <Text style={dark && {color:'#f4f5f8'}}>Loading offline library…</Text>
      </SafeAreaView>
    );
  return (
    <SafeAreaView style={[s.page, dark && {backgroundColor:'#121a28'}]}>
      <View style={s.header}>
        <View>
          <Text style={[s.title, dark && {color:'#f4f5f8'}]}>Dog Explorer</Text>
          <Text style={[s.muted, dark && {color:'#bdc7d7'}]}>
            {online
              ? `Last synced ${age(synced)}`
              : "Offline — saved breeds available"}
          </Text>
        </View>
        <Pressable onPress={() => void sync()} style={s.sync}>
          <Text style={{color:'#17223b'}}>Sync</Text>
        </Pressable>
      </View>
      {!online && <Text style={[s.muted, dark && {color:'#bdc7d7'}]}>Images not already cached may be unavailable offline.</Text>}
      {error && <Text style={s.banner}>{error}</Text>}
      <TextInput
        style={[s.search, dark && {backgroundColor:'#253044', color:'#f4f5f8', borderColor:'#485369'}]}
        placeholderTextColor={dark ? '#bdc7d7' : '#667085'}
        accessibilityLabel="Search breeds"
        placeholder="Search breeds or other names"
        value={search}
        onChangeText={setSearch}
      />
      <ScrollView
        horizontal
        style={{ flexGrow: 0, flexShrink: 0, height: 52 }}
        contentContainerStyle={s.chips}
        showsHorizontalScrollIndicator={false}
      >
        {groups.map((g) => (
          <Pressable
            key={g}
            style={[
              s.chip,
              dark && {backgroundColor:'#303a4d'},
              (g === "All"
                ? !selectedGroups.length
                : selectedGroups.includes(g)) && s.active,
            ]}
            onPress={() =>
              setSelectedGroups(
                g === "All"
                  ? []
                  : selectedGroups.includes(g)
                    ? selectedGroups.filter((x) => x !== g)
                    : [...selectedGroups, g],
              )
            }
          >
            <Text
              style={[
                dark && {color:'#f4f5f8'},
                (g === "All"
                  ? !selectedGroups.length
                  : selectedGroups.includes(g)) && s.activeText,
              ]}
            >
              {g}
            </Text>
          </Pressable>
        ))}
      </ScrollView>
      <FilterControls value={filters} onChange={setFilters} />
      {!!breeds.length && <OfflinePhotosAction label="Save all breed photos offline" getPhotos={() => breedRepository.cataloguePhotoUris()} />}
      <FlatList
        data={visible}
        keyExtractor={(b) => b.id}
        initialNumToRender={4}
        maxToRenderPerBatch={4}
        windowSize={3}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => void sync()}
          />
        }
        ListEmptyComponent={
          <Text style={[s.empty, dark && {color:'#bdc7d7'}]}>No breeds match these filters.</Text>
        }
        renderItem={renderBreed}
      />
    </SafeAreaView>
  );
}
const s = StyleSheet.create({
  page: { flex: 1, backgroundColor: "#f7f7fb", paddingHorizontal: 16 },
  center: { flex: 1, alignItems: "center", justifyContent: "center", gap: 12 },
  header: {
    marginTop: 12,
    paddingVertical: 14,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  title: { fontSize: 26, fontWeight: "800", color: "#17223b" },
  muted: { color: "#667085", fontSize: 13 },
  sync: {
    backgroundColor: "#d9eaff",
    paddingHorizontal: 15,
    paddingVertical: 9,
    borderRadius: 18,
  },
  banner: {
    backgroundColor: "#fff1df",
    padding: 10,
    borderRadius: 8,
    color: "#8a3b00",
  },
  search: {
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#e2e5ec",
    padding: 12,
    borderRadius: 10,
  },
  chips: { gap: 8, paddingVertical: 12 },
  chip: {
    paddingVertical: 7,
    paddingHorizontal: 11,
    backgroundColor: "#e9ebf0",
    borderRadius: 18,
  },
  active: { backgroundColor: "#315bd7" },
  activeText: { color: "#fff", fontWeight: "700" },
  card: {
    backgroundColor: "#fff",
    borderRadius: 12,
    marginBottom: 10,
    flexDirection: "row",
    minHeight: 100,
  },
  thumb: { width: 94, height: 100, borderTopLeftRadius: 12, borderBottomLeftRadius: 12, backgroundColor: "#dce3ef" },
  body: { flex: 1, padding: 10, gap: 3 },
  name: { fontSize: 16, fontWeight: "700", color: "#17223b" },
  description: { color: "#445168", lineHeight: 20 },
  empty: { textAlign: "center", padding: 30, color: "#667085" },
  section: { fontSize: 18, fontWeight: "800", marginTop: 12, color: "#17223b" },
});
