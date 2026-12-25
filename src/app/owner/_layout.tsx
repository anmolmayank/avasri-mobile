import { Tabs } from "expo-router";

import { AppTabs } from "@/components/navigation/app-tabs";
import { AppIcon } from "@/components/ui/app-icon";

export default function OwnerLayout() {
  return (
    <AppTabs>
      <Tabs.Screen
        name="index"
        options={{
          title: "Home",
          tabBarIcon: ({ color, size }) => (
            <AppIcon name="home" color={color} size={size} />
          ),
        }}
      />

      <Tabs.Screen
        name="tenants"
        options={{
          title: "Tenants",
          tabBarIcon: ({ color, size }) => (
            <AppIcon name="users" color={color} size={size} />
          ),
        }}
      />

      <Tabs.Screen
        name="maintenance"
        options={{
          title: "Maintenance",
          tabBarIcon: ({ color, size }) => (
            <AppIcon name="wrench" color={color} size={size} />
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

      <Tabs.Screen
        name="tenant/[tenantId]"
        options={{
          href: null,
          tabBarStyle: { display: "none" },
        }}
      />
    </AppTabs>
  );
}
