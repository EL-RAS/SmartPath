// ============================================================
// SmartPath — app/departure.tsx
// THE WINNING FEATURE: Departure time optimizer
// UI: time picker → tap → get suggestions ranked by traffic
//     off-peak suggestions earn SmartPoints
// ============================================================

import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import React, { useCallback, useState } from 'react';
import {
    ActivityIndicator,
    SafeAreaView,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';
import { useTheme, useTranslation } from '../../services/i18n';
// import { useTranslation }     from '../services/i18n';
import { COLORS } from '../../constants';
import { CongestionLevel, DepartureSuggestion } from '../../constants/types';
import { predictDeparture } from '../../services/logic/departureService';
import { useDepartureStore, useUserStore } from '../../services/store';

const CONGESTION_ICONS: Record<CongestionLevel, { icon: string; color: string }> = {
	FREE: { icon: 'check-circle', color: COLORS.FREE },
	MODERATE: { icon: 'alert-circle', color: COLORS.MODERATE },
	HEAVY: { icon: 'close-circle', color: COLORS.HEAVY },
	BLOCKED: { icon: 'cancel', color: COLORS.BLOCKED },
};

export default function DepartureScreen() {
	const { colors } = useTheme();
	const { t, isRTL } = useTranslation();
	const {
		prediction, isLoading,
		setDesiredArrival, setPrediction, setLoading,
	} = useDepartureStore();
	const { addPoints } = useUserStore();
	const [accepted, setAccepted] = useState<string | null>(null);
	const [hour, setHour] = useState(8);
	const [minute, setMinute] = useState(30);

	const handlePredict = useCallback(async () => {
		const timeStr = `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
		setDesiredArrival(timeStr);
		setLoading(true);
		try {
			// Use zones Z1, Z2, Z5 as default route zones (Amman center)
			const result = await predictDeparture(timeStr, 25, ['Z1', 'Z2', 'Z5']);
			setPrediction(result);
		} finally {
			setLoading(false);
		}
	}, [hour, minute]);

	const handleAccept = useCallback((sug: DepartureSuggestion) => {
		setAccepted(sug.departureTime);
		addPoints(sug.smartPoints);
	}, [addPoints]);

	const s = styles(colors, isRTL);

	return (
		<SafeAreaView style={s.container}>
			<ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>

				{/* Header */}
				<View style={s.header}>
					<MaterialCommunityIcons name="clock-fast" size={28} color={colors.primary} />
					<Text style={s.title}>{t('departure.title')}</Text>
				</View>

				{/* Time picker */}
				<View style={s.pickerCard}>
					<Text style={s.pickerLabel}>{t('departure.desired_arrival')}</Text>
					<View style={s.pickerRow}>
						{/* Hours */}
						<View style={s.wheelGroup}>
							<TouchableOpacity onPress={() => setHour(h => Math.min(23, h + 1))}>
								<MaterialCommunityIcons name="chevron-up" size={24} color={colors.primary} />
							</TouchableOpacity>
							<Text style={s.wheelValue}>{String(hour).padStart(2, '0')}</Text>
							<TouchableOpacity onPress={() => setHour(h => Math.max(0, h - 1))}>
								<MaterialCommunityIcons name="chevron-down" size={24} color={colors.primary} />
							</TouchableOpacity>
						</View>
						<Text style={s.colon}>:</Text>
						{/* Minutes */}
						<View style={s.wheelGroup}>
							<TouchableOpacity onPress={() => setMinute(m => m >= 50 ? 0 : m + 10)}>
								<MaterialCommunityIcons name="chevron-up" size={24} color={colors.primary} />
							</TouchableOpacity>
							<Text style={s.wheelValue}>{String(minute).padStart(2, '0')}</Text>
							<TouchableOpacity onPress={() => setMinute(m => m <= 0 ? 50 : m - 10)}>
								<MaterialCommunityIcons name="chevron-down" size={24} color={colors.primary} />
							</TouchableOpacity>
						</View>
					</View>
					<TouchableOpacity style={s.predictBtn} onPress={handlePredict} disabled={isLoading}>
						{isLoading
							? <ActivityIndicator color="#fff" />
							: <Text style={s.predictBtnText}>{t('departure.best_window')}</Text>
						}
					</TouchableOpacity>
				</View>

				{/* Peak warning */}
				{prediction?.peakWarning && (
					<View style={s.warningBanner}>
						<MaterialCommunityIcons name="alert" size={18} color="#FF8F00" />
						<Text style={s.warningText}>{prediction.peakWarning}</Text>
					</View>
				)}

				{/* Best suggestion highlighted */}
				{prediction?.bestSuggestion && (
					<View style={[s.bestCard, { borderColor: colors.primary }]}>
						<Text style={s.bestLabel}>{t('departure.best_window')}</Text>
						<Text style={s.bestTime}>{prediction.bestSuggestion.departureTime}</Text>
						<Text style={s.bestSub}>
							{isRTL
								? prediction.bestSuggestion.labelAr
								: prediction.bestSuggestion.labelEn}
						</Text>
						{prediction.bestSuggestion.smartPoints > 0 && (
							<View style={s.pointsBadge}>
								<MaterialCommunityIcons name="star" size={14} color="#F9A825" />
								<Text style={s.pointsText}>
									{t('departure.earn_points', { points: prediction.bestSuggestion.smartPoints })}
								</Text>
							</View>
						)}
						<TouchableOpacity
							style={[
								s.acceptBtn,
								accepted === prediction.bestSuggestion.departureTime && s.acceptedBtn,
							]}
							onPress={() => handleAccept(prediction.bestSuggestion)}
							disabled={!!accepted}
						>
							<Text style={s.acceptBtnText}>
								{accepted === prediction.bestSuggestion.departureTime
									? t('departure.committed')
									: t('common.confirm')}
							</Text>
						</TouchableOpacity>
					</View>
				)}

				{/* All suggestions timeline */}
				{prediction?.suggestions.map((sug, idx) => {
					const { icon, color } = CONGESTION_ICONS[sug.trafficLevel];
					const isAccepted = accepted === sug.departureTime;
					return (
						<TouchableOpacity
							key={idx}
							style={[s.suggCard, sug.isOptimal && s.optimalCard, isAccepted && s.acceptedCard]}
							onPress={() => !accepted && handleAccept(sug)}
							activeOpacity={0.75}
						>
							<View style={s.suggLeft}>
								<MaterialCommunityIcons name={icon as any} size={22} color={color} />
							</View>
							<View style={s.suggMid}>
								<Text style={s.suggTime}>{sug.departureTime}</Text>
								<Text style={s.suggLabel} numberOfLines={1}>
									{isRTL ? sug.labelAr : sug.labelEn}
								</Text>
								{sug.extraMinutes > 0 && (
									<Text style={s.extraMin}>+{sug.extraMinutes} {t('common.minutes')}</Text>
								)}
							</View>
							{sug.smartPoints > 0 && (
								<View style={s.ptsPill}>
									<MaterialCommunityIcons name="star" size={12} color="#F9A825" />
									<Text style={s.ptsPillText}>{sug.smartPoints}</Text>
								</View>
							)}
							{isAccepted && (
								<MaterialCommunityIcons name="check-bold" size={18} color={colors.success} />
							)}
						</TouchableOpacity>
					);
				})}

			</ScrollView>
		</SafeAreaView>
	);
}

const styles = (c: ReturnType<typeof useTheme>['colors'], isRTL: boolean) =>
	StyleSheet.create({
		container: { flex: 1, backgroundColor: c.background },
		scroll: { padding: 16, paddingBottom: 40 },
		header: {
			flexDirection: isRTL ? 'row-reverse' : 'row',
			alignItems: 'center', gap: 10, marginBottom: 20, marginTop: 8,
		},
		title: { fontSize: 22, fontWeight: '700', color: c.text },
		pickerCard: {
			backgroundColor: c.surface, borderRadius: 16,
			padding: 20, marginBottom: 16,
			elevation: 2,
		},
		pickerLabel: { fontSize: 13, color: c.textSecondary, marginBottom: 12, textAlign: isRTL ? 'right' : 'left' },
		pickerRow: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 12, marginBottom: 20 },
		wheelGroup: { alignItems: 'center', gap: 4 },
		wheelValue: { fontSize: 40, fontWeight: '700', color: c.primary, minWidth: 60, textAlign: 'center' },
		colon: { fontSize: 36, fontWeight: '700', color: c.textSecondary, marginBottom: 4 },
		predictBtn: {
			backgroundColor: c.primary, borderRadius: 12,
			paddingVertical: 14, alignItems: 'center',
		},
		predictBtnText: { color: '#fff', fontSize: 16, fontWeight: '700' },
		warningBanner: {
			flexDirection: isRTL ? 'row-reverse' : 'row',
			backgroundColor: '#FFF8E1', borderRadius: 10,
			padding: 12, gap: 8, marginBottom: 12, alignItems: 'center',
		},
		warningText: { color: '#E65100', fontSize: 13, flex: 1, textAlign: isRTL ? 'right' : 'left' },
		bestCard: {
			backgroundColor: c.surface, borderRadius: 16, padding: 20,
			borderWidth: 2, marginBottom: 16,
		},
		bestLabel: { fontSize: 12, color: c.textMuted, marginBottom: 4, textAlign: isRTL ? 'right' : 'left' },
		bestTime: { fontSize: 42, fontWeight: '800', color: c.primary, textAlign: isRTL ? 'right' : 'left' },
		bestSub: { fontSize: 14, color: c.textSecondary, marginTop: 4, textAlign: isRTL ? 'right' : 'left' },
		pointsBadge: {
			flexDirection: isRTL ? 'row-reverse' : 'row',
			alignItems: 'center', gap: 4, marginTop: 8,
		},
		pointsText: { fontSize: 13, color: '#F57F17', fontWeight: '600' },
		acceptBtn: {
			backgroundColor: c.primary, borderRadius: 10,
			paddingVertical: 12, alignItems: 'center', marginTop: 14,
		},
		acceptedBtn: { backgroundColor: c.success },
		acceptBtnText: { color: '#fff', fontWeight: '700' },
		suggCard: {
			backgroundColor: c.surface, borderRadius: 12,
			padding: 14, marginBottom: 8,
			flexDirection: isRTL ? 'row-reverse' : 'row',
			alignItems: 'center', gap: 12,
		},
		optimalCard: { borderWidth: 1.5, borderColor: c.primary },
		acceptedCard: { borderWidth: 1.5, borderColor: c.success },
		suggLeft: { width: 28, alignItems: 'center' },
		suggMid: { flex: 1 },
		suggTime: { fontSize: 18, fontWeight: '700', color: c.text, textAlign: isRTL ? 'right' : 'left' },
		suggLabel: { fontSize: 12, color: c.textSecondary, marginTop: 2, textAlign: isRTL ? 'right' : 'left' },
		extraMin: { fontSize: 11, color: COLORS.HEAVY, marginTop: 2 },
		ptsPill: {
			flexDirection: 'row', alignItems: 'center', gap: 3,
			backgroundColor: '#FFF8E1', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 12,
		},
		ptsPillText: { fontSize: 12, color: '#F57F17', fontWeight: '700' },
	});
