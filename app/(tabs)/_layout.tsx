import { Stack } from "expo-router";
import React from "react";

export default function TabLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="index" options={{ gestureEnabled: true }} />
      <Stack.Screen name="dashboard" options={{ gestureEnabled: false }} />
      <Stack.Screen name="label" options={{ gestureEnabled: false }} />
      <Stack.Screen name="portefeuille" options={{ gestureEnabled: false }} />
      <Stack.Screen name="transaction" options={{ gestureEnabled: false }} />
      <Stack.Screen name="calendar" options={{ gestureEnabled: false }} />
      <Stack.Screen name="objectif" options={{ gestureEnabled: false }} />
      <Stack.Screen name="configuration" options={{ gestureEnabled: false }} />
      <Stack.Screen name="empreinte" options={{ gestureEnabled: false }} />
      <Stack.Screen name="compte" options={{ gestureEnabled: false }} />
      <Stack.Screen name="aide" options={{ gestureEnabled: false }} />
    </Stack>
  );
}
