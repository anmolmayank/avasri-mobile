import { Tabs } from "expo-router";

import { AppTabs } from "@/components/navigation/app-tabs";
import { AppIcon } from "@/components/ui/app-icon";

export default function TenantLayout() {
  return (
    <AppTabs>
      <Tabs.Screen
        name="index"
        options={{
          title: "Overview",
          tabBarIcon: ({ color, size }) => (
            <AppIcon name="home" color={color} size={size} />
          ),
        }}
      />

      <Tabs.Screen
        name="my-home"
        options={{
          title: "Property Details",
          tabBarIcon: ({ color, size }) => (
            <AppIcon name="house" color={color} size={size} />
          ),
        }}
      />

      <Tabs.Screen
        name="requests"
        options={{
          title: "Requests",
          tabBarIcon: ({ color, size }) => (
            <AppIcon name="clipboard-list" color={color} size={size} />
          ),
        }}
      />

      <Tabs.Screen
        name="profile"
        options={{
          title: "Profile",
          tabBarIcon: ({ color, size }) => (
            <AppIcon name="user-round" color={color} size={size} />
          ),
        }}
      />
    </AppTabs>
  );
}
