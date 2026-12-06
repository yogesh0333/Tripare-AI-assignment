function sizeBand(weight) {
  if (typeof weight !== "number" || !Number.isFinite(weight) || weight <= 0)
    return "Unknown";
  return weight < 10
    ? "Small"
    : weight < 25
      ? "Medium"
      : weight < 40
        ? "Large"
        : "Giant";
}
function normalize(records) {
  const byId = {};
  for (const record of records)
    if (record && typeof record.id === "string") byId[record.id] = record;
  return byId;
}
function encodeCache(records, savedAt) {
  const groups = {};
  for (const breed of records) {
    const id = breed.relationships?.group?.data?.id;
    if (id && breed.attributes.group) groups[id] = breed.attributes.group;
  }
  return { version: 2, breeds: normalize(records), groups, savedAt };
}
function decodeCache(cache) {
  if (!cache || typeof cache !== "object") throw new Error("Invalid cache");
  if (cache.version === 2 && cache.breeds && typeof cache.breeds === "object")
    return { data: Object.values(cache.breeds), savedAt: cache.savedAt };
  if (Array.isArray(cache.data))
    return { data: cache.data, savedAt: cache.savedAt };
  throw new Error("Invalid cache");
}
function selectEvictions(files, limit, protectedUri) {
  let total = files.reduce((sum, file) => sum + file.size, 0);
  const remove = [];
  for (const file of [...files].sort((a, b) => a.modified - b.modified)) {
    if (total <= limit) break;
    if (file.uri !== protectedUri) { total -= file.size; remove.push(file.uri); }
  }
  return remove;
}
function matchesBreed(breed, query, groups, filters) {
  const a = breed.attributes;
  const text = [a.name, ...(a.other_names ?? [])].join(' ').toLowerCase();
  const weight = a.male_weight?.max ?? a.female_weight?.max;
  const coat = typeof a.coat?.length === 'string' ? a.coat.length.toLowerCase() : '';
  const traits = a.traits && typeof a.traits === 'object' ? a.traits : {};
  return text.includes(query.toLowerCase()) && (!groups.length || groups.includes(a.group ?? 'Other')) &&
    (!filters.sizes.length || filters.sizes.includes(sizeBand(weight))) &&
    (!filters.coats.length || filters.coats.includes(coat)) &&
    (!filters.allergy.length || (typeof a.hypoallergenic === 'boolean' && filters.allergy.includes(a.hypoallergenic ? 'Yes' : 'No'))) &&
    (!filters.traits.length || filters.traits.some(trait => typeof traits[`good_with_${trait}`] === 'number' && traits[`good_with_${trait}`] >= 4));
}
function createReconnectMonitor(sync, skipInitialSync = false) {
  let wasOnline;
  return online => {
    if (online && !wasOnline && (wasOnline !== undefined || !skipInitialSync)) sync();
    wasOnline = online;
  };
}
module.exports = { sizeBand, normalize, encodeCache, decodeCache, selectEvictions, matchesBreed, createReconnectMonitor };
