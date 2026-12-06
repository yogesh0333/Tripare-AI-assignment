import NetInfo from "@react-native-community/netinfo";
import { useCallback, useEffect, useRef } from "react";
import { createReconnectMonitor } from "../domain";
import { useCatalogue } from "./CatalogueContext";
import { loadCatalogue } from "./catalogueApi";
import { breedRepository } from './repository';

const freshForMs = 60 * 60 * 1000;
export function useCatalogueSync() {
  const { state, dispatch } = useCatalogue();
  const syncing = useRef(false);
  const sync = useCallback(async () => {
    if (syncing.current) return;
    syncing.current = true;
    dispatch({ type: "syncing" });
    try {
      const data = await loadCatalogue(),
        savedAt = Date.now();
      const breeds = await breedRepository.saveCatalogue(data, savedAt);
      dispatch({ type: "loaded", breeds, synced: savedAt });
    } catch (error) {
      dispatch({
        type: "failed",
        error:
          error instanceof Error
            ? `${error.message}. Showing saved data.`
            : "Could not update. Showing saved data.",
      });
    } finally { syncing.current = false; }
  }, [dispatch]);
  useEffect(() => {
    let active = true,
      unsubscribe = () => {};
    void (async () => {
      let fresh = false;
      try {
        const cached = await breedRepository.readIndex();
        if (cached && active) {
          fresh = cached.data.length > 0 && Date.now() - cached.savedAt < freshForMs;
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
      const onConnectivity = createReconnectMonitor(() => void sync(), fresh);
      unsubscribe = NetInfo.addEventListener((network) => {
        if (network.isConnected === null) return;
        const connected = Boolean(network.isConnected) && network.isInternetReachable !== false;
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
