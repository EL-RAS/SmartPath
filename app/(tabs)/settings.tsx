// ============================================================
// SmartPath — app/settings.tsx  (standalone file)
// ============================================================

import React from 'react';
import {
	View, Text, StyleSheet, ScrollView, Switch,
	TouchableOpacity, SafeAreaView,
} from 'react-native';
import { useTheme, useTranslation } from '../../services/i18n';
import { useSettingsStore } from '../../services/store';
import { AppLanguage, AppTheme, TravelProfile } from '../../constants/types';

export default function SettingsScreen() {
	const { colors } = useTheme();
	const { t, isRTL } = useTranslation();
	const { preferences, setLanguage, setTheme, updatePreference } = useSettingsStore();
	const s = styles(colors, isRTL);

	// ─── Reusable components ────────────────────────────────────
	const SectionTitle = ({ label }: { label: string }) => (
		<Text style={s.sectionTitle}>{label}</Text>
	);

	const OptionRow = ({
		label, value, options, onSelect,
	}: {
		label: string;
		value: string;
		options: Array<{ value: string; label: string }>;
		onSelect: (v: any) => void;
	}) => (
		<View style={s.row}>
			<Text style={s.rowLabel}>{label}</Text>
			<View style={s.pillGroup}>
				{options.map((opt) => (
					<TouchableOpacity
						key={opt.value}
						style={[s.pill, value === opt.value && s.pillActive]}
						onPress={() => onSelect(opt.value)}
					>
						<Text style={[s.pillText, value === opt.value && s.pillTextActive]}>
							{opt.label}
						</Text>
					</TouchableOpacity>
				))}
			</View>
		</View>
	);

	const ToggleRow = ({
		label, sublabel, badge, value, onChange,
	}: {
		label: string;
		sublabel?: string;
		badge?: string;   // small info tag e.g. "(mock)"
		value: boolean;
		onChange: (v: boolean) => void;
	}) => (
		<View style={s.row}>
			<View style={{ flex: 1, marginEnd: 12 }}>
				<View style={{ flexDirection: isRTL ? 'row-reverse' : 'row', alignItems: 'center', gap: 6 }}>
					<Text style={s.rowLabel}>{label}</Text>
					{badge && (
						<View style={s.badge}>
							<Text style={s.badgeText}>{badge}</Text>
						</View>
					)}
				</View>
				{sublabel && <Text style={s.rowSub}>{sublabel}</Text>}
			</View>
			<Switch
				value={value}
				onValueChange={onChange}
				trackColor={{ false: colors.border, true: colors.primary }}
				thumbColor={value ? '#fff' : colors.textMuted}
			/>
		</View>
	);

	return (
		<SafeAreaView style={s.container}>
			<ScrollView contentContainerStyle={s.scroll} showsVerticalScrollIndicator={false}>

				<Text style={s.title}>{t('settings.title')}</Text>

				{/* ── Language & Appearance ── */}
				<SectionTitle label={t('settings.appearance_section')} />

				{/* Language options keep their native script regardless of current language */}
				<OptionRow
					label={t('settings.language')}
					value={preferences.language}
					options={[
						{ value: 'ar', label: 'العربية' },
						{ value: 'en', label: 'English' },
					]}
					onSelect={(v: AppLanguage) => setLanguage(v)}
				/>

				<OptionRow
					label={t('settings.theme')}
					value={preferences.theme}
					options={[
						{ value: 'light', label: t('settings.light') },
						{ value: 'dark', label: t('settings.dark') },
						{ value: 'system', label: t('settings.system') },
					]}
					onSelect={(v: AppTheme) => setTheme(v)}
				/>

				{/* ── Travel Profile ── */}
				<SectionTitle label={t('settings.travel_section')} />

				{/* FIX #2: travel profile options now use t() keys */}
				<OptionRow
					label={t('settings.travel_profile')}
					value={preferences.travelProfile}
					options={[
						{ value: 'SOLO', label: t('settings.solo') },
						{ value: 'FAMILY', label: t('settings.family') },
						{ value: 'GROUP', label: t('settings.group') },
					]}
					onSelect={(v: TravelProfile) => updatePreference('travelProfile', v)}
				/>

				<OptionRow
					label={t('settings.prioritize')}
					value={preferences.prioritize}
					options={[
						{ value: 'TIME', label: t('settings.time') },
						{ value: 'COST', label: t('settings.cost') },
						{ value: 'COMFORT', label: t('settings.comfort') },
						{ value: 'ECO', label: t('settings.eco') },
					]}
					onSelect={(v: any) => updatePreference('prioritize', v)}
				/>

				{/* ── Privacy & Notifications ── */}
				<SectionTitle label={t('settings.privacy_section')} />

				{/*
          FIX #4 + #5:
          privacyMode — wired to real state; map screen reads this flag
          and hides user location + stops GPS updates when true.
        */}
				<ToggleRow
					label={t('settings.privacy_mode')}
					sublabel={t('settings.privacy_mode_sub')}
					value={preferences.privacyMode}
					onChange={(v) => updatePreference('privacyMode', v)}
				/>

				{/*
          FIX #5: notifications toggle is real state.
          In production: connect to expo-notifications permission request.
          For now, the toggle is wired and shows its purpose clearly.
        */}
				<ToggleRow
					label={t('settings.notifications')}
					sublabel={t('settings.notifications_sub')}
					badge={t('settings.notif_mock_note')}
					value={preferences.notifications}
					onChange={(v) => updatePreference('notifications', v)}
				/>

				{/*
          FIX #5: avoidTolls is real state that routeService reads.
          Currently Jordan has no digital toll data, so the label
          explains it affects route calculations.
        */}
				<ToggleRow
					label={t('settings.avoid_tolls')}
					sublabel={t('settings.avoid_tolls_sub')}
					badge={t('settings.tolls_mock_note')}
					value={preferences.avoidTolls}
					onChange={(v) => updatePreference('avoidTolls', v)}
				/>

				{/* ── About ── */}
				<SectionTitle label={t('settings.about')} />
				<View style={s.aboutCard}>
					<Text style={s.appName}>{t('settings.app_name')}</Text>
					<Text style={s.appVersion}>{t('settings.app_version')}</Text>
					<Text style={s.appDesc}>{t('settings.app_desc')}</Text>
				</View>

			</ScrollView>
		</SafeAreaView>
	);
}

const styles = (c: ReturnType<typeof useTheme>['colors'], isRTL: boolean) =>
	StyleSheet.create({
		container: { flex: 1, backgroundColor: c.background },
		scroll: { padding: 16, paddingBottom: 40 },
		title: {
			fontSize: 22, fontWeight: '700', color: c.text,
			textAlign: isRTL ? 'right' : 'left', marginBottom: 20, marginTop: 8,
		},
		sectionTitle: {
			fontSize: 11, fontWeight: '700', color: c.textMuted,
			textAlign: isRTL ? 'right' : 'left',
			textTransform: 'uppercase', letterSpacing: 1,
			marginTop: 20, marginBottom: 8,
		},
		profileCard: {
			backgroundColor: c.surface, borderRadius: 16, padding: 14,
			flexDirection: isRTL ? 'row-reverse' : 'row',
			alignItems: 'center', marginBottom: 8, elevation: 2,
		},
		avatar: {
			width: 48, height: 48, borderRadius: 24,
			backgroundColor: c.primary + '18',
			justifyContent: 'center', alignItems: 'center',
		},
		profileName: { fontSize: 15, fontWeight: '700', color: c.text },
		profileEmail: { fontSize: 12, color: c.textSecondary, marginTop: 2 },
		row: {
			backgroundColor: c.surface, borderRadius: 12, padding: 14,
			marginBottom: 8,
			flexDirection: isRTL ? 'row-reverse' : 'row',
			justifyContent: 'space-between', alignItems: 'center', gap: 8,
		},
		rowLabel: { fontSize: 14, color: c.text, fontWeight: '500' },
		rowSub: { fontSize: 11, color: c.textMuted, marginTop: 2 },
		badge: {
			backgroundColor: c.surfaceAlt, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6,
		},
		badgeText: { fontSize: 10, color: c.textMuted },
		pillGroup: { flexDirection: 'row', gap: 6, flexWrap: 'wrap', justifyContent: 'flex-end' },
		pill: {
			paddingHorizontal: 10, paddingVertical: 6, borderRadius: 20,
			backgroundColor: c.surfaceAlt, borderWidth: 1, borderColor: c.border,
		},
		pillActive: { backgroundColor: c.primary, borderColor: c.primary },
		pillText: { fontSize: 12, color: c.textSecondary, fontWeight: '500' },
		pillTextActive: { color: '#fff', fontWeight: '700' },
		aboutCard: {
			backgroundColor: c.surface, borderRadius: 16, padding: 18, gap: 6,
		},
		appName: { fontSize: 16, fontWeight: '800', color: c.text, textAlign: isRTL ? 'right' : 'left' },
		appVersion: { fontSize: 12, color: c.textMuted, textAlign: isRTL ? 'right' : 'left' },
		appDesc: { fontSize: 13, color: c.textSecondary, lineHeight: 20, marginTop: 4, textAlign: isRTL ? 'right' : 'left' },
	});