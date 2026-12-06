import AsyncStorage from "@react-native-async-storage/async-storage";
import NetInfo from "@react-native-community/netinfo";
import { useCallback, useEffect } from "react";
import { createReconnectMonitor, decodeCache, encodeCache } from "../domain";
import { CatalogueBreed, useCatalogue } from "./CatalogueContext";
import { loadCatalogue } from "./catalogueApi";
const CACHE = "tripare/breeds/v1";
export function useCatalogueSync() {
  const { state, dispatch } = useCatalogue();
  const sync = useCallback(async () => {
    dispatch({ type: "syncing" });
    try {
      const data = await loadCatalogue(),
        savedAt = Date.now();
      await AsyncStorage.setItem(
        CACHE,
        JSON.stringify(encodeCache(data, savedAt)),
      );
      dispatch({ type: "loaded", breeds: data, synced: savedAt });
    } catch (error) {
      dispatch({
        type: "failed",
        error:
          error instanceof Error
            ? `${error.message}. Showing saved data.`
            : "Could not update. Showing saved data.",
      });
    }
  }, [dispatch]);
  useEffect(() => {
    let active = true,
      unsubscribe = () => {};
    void (async () => {
      try {
        const raw = await AsyncStorage.getItem(CACHE);
        if (raw && active) {
          const cached = decodeCache<CatalogueBreed>(JSON.parse(raw));
          dispatch({
            type: "loaded",
            breeds: cached.data,
            synced: cached.savedAt,
          });
        }
      } catch {
        if (active)
          dispatch({ type: "failed", error: "Could not read saved breeds." });
      } finally {
        if (active) dispatch({ type: "ready" });
      }
      if (!active) return;
      const onConnectivity = createReconnectMonitor(() => void sync());
      unsubscribe = NetInfo.addEventListener((network) => {
        const connected = Boolean(network.isConnected);
        dispatch({ type: "online", online: connected });
        onConnectivity(connected);
      });
    })();
    return () => {
      active = false;
      unsubscribe();
    };
  }, [sync, dispatch]);
  return { ...state, sync };
}
