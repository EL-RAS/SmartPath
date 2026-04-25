// ============================================================
// SmartPath — components/RouteCard.tsx
// Shows one transport option with all comparison metrics
// Used in route-compare screen
// ============================================================

import React from 'react';
import {
	View, Text, TouchableOpacity,
} from 'react-native';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { RouteOption } from '../constants/types';
import { TRANSPORT_MODES } from '../constants';
import { CongestionBadge } from './CongestionBadge';
import { useTheme, useTranslation } from '../services/i18n';

interface Props {
	route: RouteOption;
	isSelected: boolean;
	onSelect: () => void;
	showEco?: boolean;
}

const ScoreBar = ({
	value, color, label,
}: { value: number; color: string; label: string }) => (
	<View style={{ marginBottom: 6 }}>
		<View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 3 }}>
			<Text style={{ fontSize: 11, color: '#888' }}>{label}</Text>
			<Text style={{ fontSize: 11, fontWeight: '600', color }}>{value}/5</Text>
		</View>
		<View style={{ height: 4, backgroundColor: '#eee', borderRadius: 2 }}>
			<View style={{
				height: 4, borderRadius: 2,
				backgroundColor: color,
				width: `${(value / 5) * 100}%`,
			}} />
		</View>
	</View>
);

export const RouteCard: React.FC<Props> = ({
	route, isSelected, onSelect, showEco = true,
}) => {
	const { colors } = useTheme();
	const { t, isRTL } = useTranslation();
	const mode = TRANSPORT_MODES[route.mode];

	const parkingColors = { NONE: '#4CAF50', LOW: '#FF9800', HIGH: '#F44336' };

	// Mapping parking hassle to translation keys
	const getParkingLabel = (hassle: string) => {
		if (hassle === 'HIGH') return t('routeCompare.parking_hard');
		if (hassle === 'LOW') return t('routeCompare.parking_easy');
		return t('routeCompare.no_parking');
	};

	return (
		<TouchableOpacity
			onPress={onSelect}
			activeOpacity={0.82}
			style={[
				styles.card(colors),
				isSelected && { borderColor: mode.color, borderWidth: 2 },
				route.isRecommended && { borderColor: colors.primary, borderWidth: 2 },
			]}
		>
			{/* ── Header row ── */}
			<View style={styles.headerRow(isRTL)}>
				<View style={[styles.iconWrap, { backgroundColor: mode.color + '18' }]}>
					<MaterialCommunityIcons name={mode.icon as any} size={24} color={mode.color} />
				</View>
				<View style={{ flex: 1, marginHorizontal: 10 }}>
					<Text style={styles.modeName(colors, isRTL)}>
						{isRTL ? mode.nameAr : mode.nameEn}
					</Text>
					{route.isRecommended && (
						<Text style={[styles.recPill, { color: colors.primary, textAlign: isRTL ? 'right' : 'left' }]}>
							★ {t('routeCompare.recommended')}
						</Text>
					)}
				</View>
				<View style={styles.scoreCircle(mode.color)}>
					<Text style={styles.scoreNum}>{route.smartScore}</Text>
					<Text style={styles.scoreSub}>{t('points.points_unit')}</Text>
				</View>
			</View>

			{/* ── Key metrics row ── */}
			<View style={styles.metricsRow(isRTL)}>
				<MetricChip
					icon="clock-outline"
					value={`${route.durationMin} ${t('common.minutes')}`}
					color={colors.info}
					isRTL={isRTL}
				/>
				<MetricChip
					icon="currency-usd"
					value={route.costJOD === 0 ? t('common.free') : `${route.costJOD.toFixed(3)} ${t('common.jod')}`}
					color={colors.success}
					isRTL={isRTL}
				/>
				{route.waitingTimeMin > 0 && (
					<MetricChip
						icon="timer-sand"
						value={`+${route.waitingTimeMin} ${t('common.minutes')}`}
						color={colors.warning}
						isRTL={isRTL}
					/>
				)}
			</View>

			{/* ── Congestion + Parking ── */}
			<View style={styles.badgeRow(isRTL)}>
				<CongestionBadge level={route.congestionExposure} />
				{route.mode === 'PRIVATE_CAR' && (
					<View style={[styles.parkingBadge, { backgroundColor: parkingColors[route.parkingHassle] + '22', flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
						<MaterialCommunityIcons
							name="parking"
							size={12}
							color={parkingColors[route.parkingHassle]}
						/>
						<Text style={[styles.parkingText, { color: parkingColors[route.parkingHassle] }]}>
							{getParkingLabel(route.parkingHassle)}
						</Text>
					</View>
				)}
				{showEco && (
					<View style={[styles.ecoBadge, { flexDirection: isRTL ? 'row-reverse' : 'row' }]}>
						<MaterialCommunityIcons name="leaf" size={12} color="#2E7D32" />
						<Text style={styles.ecoText}>{route.co2Kg.toFixed(2)} {t('common.km').replace('كم', 'كغم')} CO₂</Text>
					</View>
				)}
			</View>

			{/* ── Score bars (expanded when selected) ── */}
			{isSelected && (
				<View style={{ marginTop: 14, paddingTop: 14, borderTopWidth: 1, borderTopColor: colors.border }}>
					<ScoreBar value={mode.comfortScore} color="#7B1FA2" label={t('routeCompare.comfort')} />
					<ScoreBar value={mode.reliabilityScore} color="#1565C0" label={t('common.reliability')} />
				</View>
			)}
		</TouchableOpacity>
	);
};

const MetricChip = ({
	icon, value, color, isRTL
}: { icon: string; value: string; color: string; isRTL: boolean }) => (
	<View style={{ flexDirection: isRTL ? 'row-reverse' : 'row', alignItems: 'center', gap: 4 }}>
		<MaterialCommunityIcons name={icon as any} size={14} color={color} />
		<Text style={{ fontSize: 13, color, fontWeight: '600' }}>{value}</Text>
	</View>
);

const styles = {
	card: (c: any) => ({
		backgroundColor: c.surface,
		borderRadius: 16,
		padding: 16,
		marginBottom: 12,
		elevation: 3,
		shadowColor: c.shadow,
		shadowOffset: { width: 0, height: 2 },
		shadowOpacity: 1,
		shadowRadius: 6,
		borderWidth: 1,
		borderColor: c.border,
	} as any),
	headerRow: (rtl: boolean) => ({
		flexDirection: rtl ? 'row-reverse' : 'row',
		alignItems: 'center',
		marginBottom: 12,
	} as any),
	iconWrap: {
		width: 46, height: 46, borderRadius: 12,
		justifyContent: 'center', alignItems: 'center',
	} as any,
	modeName: (c: any, rtl: boolean) => ({
		fontSize: 15,
		fontWeight: '700' as const,
		color: c.text,
		textAlign: rtl ? 'right' : 'left',
	} as any),
	recPill: {
		fontSize: 11, fontWeight: '600' as const, marginTop: 2,
	},
	scoreCircle: (color: string) => ({
		width: 46, height: 46, borderRadius: 23,
		backgroundColor: color + '18',
		justifyContent: 'center',
		alignItems: 'center',
	} as any),
	scoreNum: { fontSize: 16, fontWeight: '800' as const, color: '#1A1A2E' },
	scoreSub: { fontSize: 9, color: '#9AA5B4', marginTop: -2 },
	metricsRow: (rtl: boolean) => ({
		flexDirection: rtl ? 'row-reverse' : 'row',
		gap: 16,
		marginBottom: 10,
	} as any),
	badgeRow: (rtl: boolean) => ({
		flexDirection: rtl ? 'row-reverse' : 'row',
		gap: 8,
		flexWrap: 'wrap' as const,
	} as any),
	parkingBadge: {
		flexDirection: 'row' as const,
		alignItems: 'center' as const,
		gap: 4,
		paddingHorizontal: 8,
		paddingVertical: 4,
		borderRadius: 20,
	},
	parkingText: { fontSize: 11, fontWeight: '600' as const },
	ecoBadge: {
		flexDirection: 'row' as const,
		alignItems: 'center' as const,
		gap: 4,
		backgroundColor: '#E8F5E9',
		paddingHorizontal: 8,
		paddingVertical: 4,
		borderRadius: 20,
	},
	ecoText: { fontSize: 11, fontWeight: '600' as const, color: '#2E7D32' },
};
