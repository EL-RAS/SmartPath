// ============================================================
// SmartPath — components/SmartPointsBadge.tsx
// Animated badge showing points earned/total
// Used in header, points screen, route cards
// ============================================================

import React, { useEffect, useRef } from 'react';
import { Animated, Text, StyleSheet } from 'react-native';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useUserStore } from '../services/store';
import { useTranslation } from '../services/i18n';

interface Props {
	points: number;
	animate?: boolean;
	size?: 'sm' | 'md' | 'lg';
	variant?: 'pill' | 'card';
}

export const SmartPointsBadge: React.FC<Props> = ({
	points, animate = false, size = 'md', variant = 'pill',
}) => {
	const scale = useRef(new Animated.Value(1)).current;
	const { t } = useTranslation();
	const { profile, guestPoints } = useUserStore();
	const totalPoints = profile?.smartPoints ?? guestPoints

	useEffect(() => {
		if (!animate || points === 0) return;
		Animated.sequence([
			Animated.spring(scale, { toValue: 1.25, useNativeDriver: true, speed: 30 }),
			Animated.spring(scale, { toValue: 1, useNativeDriver: true, speed: 20 }),
		]).start();
	}, [points]);

	const textSizes = { sm: 11, md: 14, lg: 20 };
	const iconSizes = { sm: 12, md: 14, lg: 20 };
	const paddings = { sm: [4, 8], md: [6, 12], lg: [10, 18] };

	if (variant === 'card') {
		return (
			<Animated.View style={[styles.card, { transform: [{ scale }] }]}>
				<MaterialCommunityIcons name="star-circle" size={32} color="#F9A825" />
				<Text style={styles.cardNum}>{totalPoints}</Text>
				<Text style={styles.cardSub}>{profile?.displayName ?? t('settings.app_name')}</Text>
			</Animated.View>
		);
	}

	{/* Profile mini-card */ }
	{ }

	return (
		<Animated.View style={[
			styles.pill,
			{
				paddingVertical: paddings[size][0],
				paddingHorizontal: paddings[size][1],
				transform: [{ scale }],
			},
		]}>
			<MaterialCommunityIcons name="star" size={iconSizes[size]} color="#F9A825" />
			<Text style={[styles.pillText, { fontSize: textSizes[size] }]}>
				{points.toLocaleString('ar-EG')}
			</Text>
		</Animated.View>
	);
};

const styles = StyleSheet.create({
	pill: {
		flexDirection: 'row',
		alignItems: 'center',
		gap: 5,
		backgroundColor: '#FFF8E1',
		borderRadius: 20,
		borderWidth: 1,
		borderColor: '#FFE082',
	},
	pillText: { fontWeight: '700', color: '#E65100' },
	card: {
		alignItems: 'center',
		justifyContent: 'center',
		gap: 4,
		backgroundColor: '#FFF8E1',
		borderRadius: 20,
		padding: 24,
		borderWidth: 1,
		borderColor: '#FFE082',
	},
	cardNum: { fontSize: 40, fontWeight: '800', color: '#E65100' },
	cardSub: { fontSize: 13, color: '#F57F17', fontWeight: '600' },
});
