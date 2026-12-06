import { Stack } from "expo-router";
import { ErrorBoundary } from "../ErrorBoundary";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { CatalogueProvider } from '../breeds/CatalogueContext';
export default function Layout() {
  return (
    <SafeAreaProvider>
      <CatalogueProvider><ErrorBoundary>
        <Stack screenOptions={{ headerShown: false }} />
      </ErrorBoundary></CatalogueProvider>
    </SafeAreaProvider>
  );
}
