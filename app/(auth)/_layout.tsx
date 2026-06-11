import { Stack } from "expo-router";

export default function AuthLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="sign-in" options={{ gestureEnabled: true }} />
      <Stack.Screen name="sign-up" options={{ gestureEnabled: true }} />
      <Stack.Screen
        name="set-google-password"
        options={{ headerShown: false }}
      />
    </Stack>
  );
}
