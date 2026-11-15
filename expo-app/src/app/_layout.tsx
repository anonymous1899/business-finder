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
                tabBarIcon: ({ color, size }) => (
                  <Ionicons name="search-outline" color={color} size={size} />
                ),
              }}
            />
            <Tabs.Screen
              name="leads"
              options={{
                title: "Leads",
                tabBarIcon: ({ color, size }) => (
                  <Ionicons name="bookmark-outline" color={color} size={size} />
                ),
              }}
            />
            <Tabs.Screen
              name="history"
              options={{
                title: "History",
                tabBarIcon: ({ color, size }) => (
                  <Ionicons name="time-outline" color={color} size={size} />
                ),
              }}
            />
            <Tabs.Screen
              name="account"
              options={{
                title: "Account",
                tabBarIcon: ({ color, size }) => (
                  <Ionicons name="person-outline" color={color} size={size} />
                ),
              }}
            />
          </Tabs>
        </Gate>
      </WorkspaceProvider>
    </SafeAreaProvider>
  );
}

