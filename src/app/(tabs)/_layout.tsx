// The tab layout: the bar of five buttons along the bottom of the screen.
// It also holds screens that open from a tab, such as Trip memories, so the tab bar stays visible.
// The "(tabs)" folder name is in brackets so it doesn't appear in web addresses
// (the Map tab lives at /map, not /tabs/map).
import { Ionicons } from '@expo/vector-icons';
import { router, Tabs } from 'expo-router';
import type { ComponentProps } from 'react';
import { type ColorValue, Pressable } from 'react-native';

import { Colors, Spacing } from '@/constants/theme';

// Draws a tab's icon in the colour the tab bar asks for (green when selected).
function tabIcon(name: ComponentProps<typeof Ionicons>['name']) {
  return function TabIcon({ color, size }: { color: ColorValue; size: number }) {
    return <Ionicons name={name} size={size} color={color as string} />;
  };
}

export default function TabLayout() {
  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: Colors.primary,
        tabBarInactiveTintColor: Colors.textMuted,
        tabBarStyle: { backgroundColor: Colors.card, borderTopColor: Colors.border },
        headerStyle: { backgroundColor: Colors.card },
        headerTitleStyle: { color: Colors.text },
        // A small house button in the top-left corner that goes back to the home screen.
        headerLeft: () => (
          <Pressable
            accessibilityLabel="Back to home"
            onPress={() => router.navigate('/')}
            style={{ paddingHorizontal: Spacing.md }}>
            <Ionicons name="home-outline" size={22} color={Colors.primary} />
          </Pressable>
        ),
      }}>
      <Tabs.Screen
        name="map"
        options={{
          title: 'Map',
          tabBarIcon: tabIcon('map-outline'),
        }}
      />
      <Tabs.Screen
        name="sightings"
        options={{
          title: 'Sightings',
          tabBarIcon: tabIcon('binoculars-outline'),
        }}
      />
      <Tabs.Screen
        name="plan"
        options={{
          title: 'Plan a drive',
          tabBarIcon: tabIcon('navigate-outline'),
        }}
      />
      <Tabs.Screen
        name="create"
        options={{
          title: 'Create',
          tabBarIcon: tabIcon('extension-puzzle-outline'),
        }}
      />
      <Tabs.Screen
        name="birds"
        options={{
          title: 'Birds',
          tabBarIcon: tabIcon('leaf-outline'),
        }}
      />
      {/* Trip memories opens from the Create tab. "href: null" keeps it out of the tab bar,
          and the back arrow in the top-left corner returns to Create. */}
      <Tabs.Screen
        name="memories"
        options={{
          title: 'Trip memories',
          href: null,
          headerLeft: () => (
            <Pressable
              accessibilityLabel="Back to Create"
              onPress={() => router.navigate('/create')}
              style={{ paddingHorizontal: Spacing.md }}>
              <Ionicons name="chevron-back" size={24} color={Colors.primary} />
            </Pressable>
          ),
        }}
      />
    </Tabs>
  );
}
