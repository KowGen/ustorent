import { useState } from "react";
import { Stack } from "expo-router";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { SafeAreaProvider } from "react-native-safe-area-context";

export default function MobileRootLayout() {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            // Офлайн-устойчивость на стройплощадке: отдаём кеш даже при потере 3G-сети
            networkMode: "offlineFirst",
            staleTime: 2 * 60 * 1000,
            gcTime: 30 * 60 * 1000,
            retry: 2,
          },
          mutations: {
            networkMode: "online",
          },
        },
      })
  );

  return (
    <SafeAreaProvider>
      <QueryClientProvider client={queryClient}>
        <Stack
          screenOptions={{
            headerStyle: { backgroundColor: "#0f172a" },
            headerTintColor: "#ffffff",
            headerTitleStyle: { fontWeight: "700" },
          }}
        >
          <Stack.Screen
            name="index"
            options={{ title: "UstoRent · Кыргызстан (KGS)" }}
          />
          <Stack.Screen
            name="listings/[slug]"
            options={{ title: "Карточка и Безопасная сделка" }}
          />
        </Stack>
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}
