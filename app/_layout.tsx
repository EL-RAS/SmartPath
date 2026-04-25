// ============================================================
// SmartPath — app/_layout.tsx  (Expo Router root layout)
// Sets up: RTL, theme, i18n, tab navigator
// ============================================================

import React, { useEffect } from 'react';
import { Stack } from 'expo-router';
import { I18nManager } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useSettingsStore } from '../services/store';
import { useTheme } from '../services/i18n';

export default function RootLayout() {
	const language = useSettingsStore((s) => s.preferences.language);
	const { isDark } = useTheme();

	// Apply RTL when language is Arabic
	useEffect(() => {
		const shouldBeRTL = language === 'ar';
		if (I18nManager.isRTL !== shouldBeRTL) {
			I18nManager.allowRTL(shouldBeRTL);
			I18nManager.forceRTL(shouldBeRTL);
			// In production: restart the app via expo-updates
		}
	}, [language]);

	return (
		<>
			<StatusBar style={isDark ? 'light' : 'dark'} />
			<Stack screenOptions={{ headerShown: false }}>
				<Stack.Screen name="(tabs)" />
			</Stack>
		</>
	);
}