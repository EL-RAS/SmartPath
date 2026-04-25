import React from 'react';
import { Tabs } from 'expo-router';
import { Platform } from 'react-native';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useTheme, useTranslation } from '../../services/i18n';

export default function TabLayout() {
	const { colors } = useTheme();
	const { t } = useTranslation();

	const tabIcon = (name: string) =>
		// eslint-disable-next-line react/display-name
		({ color, size }: { color: string; size: number }) => (
			<MaterialCommunityIcons name={name as any} color={color} size={size} />
		);

	return (
		<Tabs
			screenOptions={{
				headerShown: false,
				tabBarActiveTintColor: colors.primary,
				tabBarInactiveTintColor: colors.textMuted,
				tabBarStyle: {
					backgroundColor: colors.surface,
					borderTopColor: colors.border,
					borderTopWidth: 1,
					height: Platform.OS === 'ios' ? 80 : 62,
					paddingBottom: Platform.OS === 'ios' ? 20 : 8,
				},
				tabBarLabelStyle: { fontSize: 11 },
			}}
		>
			<Tabs.Screen
				name="index"
				options={{ tabBarLabel: t('map.title'), tabBarIcon: tabIcon('map') }}
			/>
			<Tabs.Screen
				name="route-compare"
				options={{ tabBarLabel: t('routeCompare.title'), tabBarIcon: tabIcon('routes') }}
			/>
			<Tabs.Screen
				name="departure"
				options={{
					tabBarLabel: t('departure.title'),
					tabBarIcon: tabIcon('clock-fast'),
					tabBarBadge: '!',
				}}
			/>
			<Tabs.Screen
				name="report"
				options={{ tabBarLabel: t('report.title'), tabBarIcon: tabIcon('alert-circle') }}
			/>
			<Tabs.Screen
				name="parking"
				options={{ tabBarLabel: t('parking.title'), tabBarIcon: tabIcon('parking') }}
			/>
			<Tabs.Screen
				name="points"
				options={{ tabBarLabel: t('points.title'), tabBarIcon: tabIcon('star-circle') }}
			/>
			<Tabs.Screen
				name="settings"
				options={{ tabBarLabel: t('settings.title'), tabBarIcon: tabIcon('cog') }}
			/>
		</Tabs>
	);
}