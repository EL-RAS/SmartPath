// ============================================================
// SmartPath — app/(tabs)/index.tsx  (Main Map Screen)
// Shows: traffic heatmap circles + Bus polylines
//        obstacle report FAB + parking signal button
// ============================================================

import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import * as Location from 'expo-location';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
	ActivityIndicator, Alert, SafeAreaView,
	StyleSheet,
	Text,
	TouchableOpacity,
	View,
} from 'react-native';
import MapView, { Circle, Marker, Polyline, PROVIDER_GOOGLE } from 'react-native-maps';

import { CongestionBadge } from '../../components/CongestionBadge';
import { APP_CONFIG, COLORS, TRANSPORT_ROUTES } from '../../constants';
import { CongestionLevel } from '../../constants/types';
import { useTheme, useTranslation } from '../../services/i18n';
import { refreshTraffic, submitParkingSignal } from '../../services/logic/trafficService';
import { useTrafficStore } from '../../services/store';

const CONGESTION_COLORS: Record<CongestionLevel, string> = {
	FREE: COLORS.FREE,
	MODERATE: COLORS.MODERATE,
	HEAVY: COLORS.HEAVY,
	BLOCKED: COLORS.BLOCKED,
};

export default function MapScreen() {
	const mapRef = useRef<MapView>(null);
	const { colors, isDark } = useTheme();
	const { t, isRTL } = useTranslation();

	const { segments, reports, parkingSignals,
		setSegments, addParking, setLoading, isLoading } = useTrafficStore();

	const [showTransports, setShowTransports] = useState(true);
	const [showHeatmap, setShowHeatmap] = useState(true);
	const [selectedZone, setSelectedZone] = useState<typeof segments[0] | null>(null);
	const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null);

	// Load traffic on mount + refresh interval
	useEffect(() => {
		const load = async () => {
			setLoading(true);
			const data = await refreshTraffic();
			setSegments(data);
			setLoading(false);
		};

		load();
		const interval = setInterval(load, APP_CONFIG.trafficRefreshMs);
		return () => clearInterval(interval);
	}, []);

	// Request location
	useEffect(() => {
		(async () => {
			const { status } = await Location.requestForegroundPermissionsAsync();
			if (status !== 'granted') return;
			const loc = await Location.getCurrentPositionAsync({});
			setUserLocation({ lat: loc.coords.latitude, lng: loc.coords.longitude });
		})();
	}, []);

	const goToMyLocation = useCallback(() => {
		if (!userLocation) return;
		mapRef.current?.animateToRegion({
			latitude: userLocation.lat,
			longitude: userLocation.lng,
			latitudeDelta: 0.05,
			longitudeDelta: 0.05,
		});
	}, [userLocation]);

	const handleLeavingSpot = useCallback(async () => {
		if (!userLocation) return;
		await submitParkingSignal(
			{ lat: userLocation.lat, lng: userLocation.lng },
			'LEAVING_SOON'
		);
		// In production: dispatch to store and broadcast to nearby users
		Alert.alert(t('parking.spot_free'), t('parking.notify_nearby'));
	}, [userLocation]);

	const s = styles(colors, isRTL);

	return (
		<SafeAreaView style={s.container}>
			{/* Map */}
			<MapView
				ref={mapRef}
				provider={PROVIDER_GOOGLE}
				style={StyleSheet.absoluteFillObject}
				initialRegion={{
					latitude: APP_CONFIG.defaultCenter.lat,
					longitude: APP_CONFIG.defaultCenter.lng,
					latitudeDelta: 0.15,
					longitudeDelta: 0.15,
				}}
				customMapStyle={isDark ? DARK_MAP_STYLE : []}
				showsUserLocation
				showsMyLocationButton={false}
			>
				{/* ── Traffic heatmap circles ── */}
				{showHeatmap && segments.map((seg) => (
					<React.Fragment key={seg.id}>
						<Circle
							key={seg.id}
							center={{ latitude: seg.startCoord.lat, longitude: seg.startCoord.lng }}
							radius={600}
							fillColor={CONGESTION_COLORS[seg.level] + '44'}
							strokeColor={CONGESTION_COLORS[seg.level]}
							strokeWidth={2}
						/>

						<Marker
							coordinate={{ latitude: seg.startCoord.lat, longitude: seg.startCoord.lng }}
							onPress={() => setSelectedZone(seg)}
						>
							<View style={{ width: 40, height: 40, backgroundColor: 'transparent' }} />
						</Marker>
					</React.Fragment>
				))}

				{/* ── Transport polylines ── */}
				{showTransports && TRANSPORT_ROUTES.map((route) => {
					const coords = route.stops.map(s => ({
						latitude: s.coords.lat,
						longitude: s.coords.lng,
					}));
					return (
						<React.Fragment key={route.id}>
							<Polyline
								coordinates={coords}
								strokeColor={route.color}
								strokeWidth={4}
								lineDashPattern={[12, 6]}
							/>
							{route.stops.map((stop) => (
								<Marker
									key={`${route.id}_${stop.nameEn}`}
									coordinate={{ latitude: stop.coords.lat, longitude: stop.coords.lng }}
									title={stop.nameAr}
									description={route.nameAr}
									pinColor={route.color}
								/>
							))}
						</React.Fragment>
					);
				})}

				{/* ── Obstacle reports ── */}
				{reports.map((r) => (
					<Marker
						key={r.id}
						coordinate={{ latitude: r.coords.lat, longitude: r.coords.lng }}
						title={t(`report.${r.cause.toLowerCase()}` as any)}
						pinColor="#FF5722"
					/>
				))}

				{/* ── Parking signals ── */}
				{parkingSignals.map((p) => (
					<Marker
						key={p.id}
						coordinate={{ latitude: p.coords.lat, longitude: p.coords.lng }}
						title={t('parking.spot_free')}
						pinColor="#4CAF50"
					/>
				))}
			</MapView>

			{/* ── Toggle bar ── */}
			<View style={s.toggleBar}>
				<TouchableOpacity
					style={[s.toggleBtn, showHeatmap && s.toggleActive]}
					onPress={() => setShowHeatmap(v => !v)}
				>
					<MaterialCommunityIcons name="fire" size={14} color="#fff" />
					<Text style={s.toggleText}>{t('map.traffic_layer')}</Text>
				</TouchableOpacity>
				<TouchableOpacity
					style={[s.toggleBtn, showTransports && s.toggleActive]}
					onPress={() => setShowTransports(v => !v)}
				>
					<MaterialCommunityIcons name="bus-side" size={14} color="#fff" />
					<Text style={s.toggleText}>{t('map.transport_routes')}</Text>
				</TouchableOpacity>
			</View>

			{/* ── Zone info card ── */}
			{selectedZone && (
				<View style={s.zoneCard}>
					<CongestionBadge level={selectedZone.level} />
					<View style={{ flex: 1, marginHorizontal: 10 }}>
						<Text style={s.zoneName}>{selectedZone.nameAr}</Text>
						<Text style={s.zoneSpeed}>{selectedZone.speedKmH} كم/ساعة</Text>
					</View>
					<TouchableOpacity onPress={() => setSelectedZone(null)}>
						<MaterialCommunityIcons name="close" size={18} color={colors.textMuted} />
					</TouchableOpacity>
				</View>
			)}

			{/* ── My location button ── */}
			<TouchableOpacity style={s.locationBtn} onPress={goToMyLocation}>
				<MaterialCommunityIcons name="crosshairs-gps" size={22} color={colors.primary} />
			</TouchableOpacity>

			{/* ── Leaving parking spot FAB ── */}
			<TouchableOpacity style={s.parkingFab} onPress={handleLeavingSpot}>
				<MaterialCommunityIcons name="parking" size={20} color="#fff" />
				<Text style={s.parkingFabText}>{t('map.leaving_spot')}</Text>
			</TouchableOpacity>

			{isLoading && (
				<ActivityIndicator style={s.loader} color={colors.primary} size="small" />
			)}
		</SafeAreaView>
	);
}

// ─── Styles factory ──────────────────────────────────────────
const styles = (c: ReturnType<typeof useTheme>['colors'], isRTL: boolean) =>
	StyleSheet.create({
		container: { flex: 1 },
		toggleBar: {
			position: 'absolute', top: 52,
			left: 16, right: 16,
			flexDirection: isRTL ? 'row-reverse' : 'row',
			gap: 10,
		},
		toggleBtn: {
			flexDirection: 'row', alignItems: 'center', gap: 6,
			backgroundColor: '#546E7A',
			paddingHorizontal: 14, paddingVertical: 8,
			borderRadius: 20, elevation: 4,
		},
		toggleActive: { backgroundColor: c.primary },
		toggleText: { color: '#fff', fontSize: 12, fontWeight: '600' },
		zoneCard: {
			position: 'absolute', bottom: 100, left: 16, right: 16,
			backgroundColor: c.surface, borderRadius: 16,
			padding: 14, flexDirection: 'row', alignItems: 'center',
			elevation: 8,
			shadowColor: c.shadow, shadowOffset: { width: 0, height: 4 },
			shadowOpacity: 1, shadowRadius: 8,
		},
		zoneName: { fontSize: 15, fontWeight: '700', color: c.text },
		zoneSpeed: { fontSize: 12, color: c.textSecondary, marginTop: 2 },
		locationBtn: {
			position: 'absolute', bottom: 160, right: 16,
			backgroundColor: c.surface, width: 46, height: 46,
			borderRadius: 23, justifyContent: 'center', alignItems: 'center',
			elevation: 4,
		},
		parkingFab: {
			position: 'absolute', bottom: 100, right: 16,
			backgroundColor: COLORS.FREE ?? '#43A047',
			flexDirection: 'row', alignItems: 'center', gap: 8,
			paddingHorizontal: 16, paddingVertical: 12,
			borderRadius: 28, elevation: 6,
			display: 'none', // shown only when user is stationary — enable via GPS logic
		},
		parkingFabText: { color: '#fff', fontSize: 13, fontWeight: '600' },
		loader: { position: 'absolute', top: 100, alignSelf: 'center' },
	});

// ─── Dark map style (Google Maps JSON) ──────────────────────
const DARK_MAP_STYLE = [
	{ elementType: 'geometry', stylers: [{ color: '#212121' }] },
	{ elementType: 'labels.icon', stylers: [{ visibility: 'off' }] },
	{ elementType: 'labels.text.fill', stylers: [{ color: '#757575' }] },
	{ elementType: 'labels.text.stroke', stylers: [{ color: '#212121' }] },
	{ featureType: 'road', elementType: 'geometry', stylers: [{ color: '#383838' }] },
	{ featureType: 'road.highway', elementType: 'geometry', stylers: [{ color: '#484848' }] },
	{ featureType: 'water', elementType: 'geometry', stylers: [{ color: '#000000' }] },
];
