import React from "react";
import { Tabs } from "expo-router";
import { StatusBar } from "expo-status-bar";
import Ionicons from "@expo/vector-icons/Ionicons";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { WorkspaceProvider } from "../components/workspace";
import { Gate } from "../components/auth";
import { colors } from "../components/ui";
export default function Layout() {
  return (
    <SafeAreaProvider>
      <WorkspaceProvider>
        <StatusBar style="dark" />
        <Gate>
          <Tabs
            screenOptions={{
              headerTitle: "Business Finder",
              headerStyle: { backgroundColor: colors.bg },
              headerTintColor: colors.ink,
              headerShadowVisible: false,
              tabBarActiveTintColor: colors.accent,
              tabBarInactiveTintColor: colors.muted,
              tabBarStyle: {
                backgroundColor: "#fff",
                borderTopColor: colors.border,
              },
              sceneStyle: { backgroundColor: colors.bg },
            }}
          >
            <Tabs.Screen
              name="index"
              options={{
                title: "Discover",
                tabBarIcon: ({ focused, size }) => (
                  <Ionicons
                    name="search-outline"
                    color={focused ? colors.accent : colors.muted}
                    size={size}
                  />
                ),
              }}
            />
            <Tabs.Screen
              name="leads"
              options={{
                title: "Leads",
                tabBarIcon: ({ focused, size }) => (
                  <Ionicons
                    name="bookmark-outline"
                    color={focused ? colors.accent : colors.muted}
                    size={size}
                  />
                ),
              }}
            />
            <Tabs.Screen
              name="history"
              options={{
                title: "History",
                tabBarIcon: ({ focused, size }) => (
                  <Ionicons
                    name="time-outline"
                    color={focused ? colors.accent : colors.muted}
                    size={size}
                  />
                ),
              }}
            />
            <Tabs.Screen
              name="account"
              options={{
                title: "Account",
                tabBarIcon: ({ focused, size }) => (
                  <Ionicons
                    name="person-outline"
                    color={focused ? colors.accent : colors.muted}
                    size={size}
                  />
                ),
              }}
            />
          </Tabs>
        </Gate>
      </WorkspaceProvider>
    </SafeAreaProvider>
  );
}
