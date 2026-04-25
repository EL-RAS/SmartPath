// ============================================================
// SmartPath — trafficService
// Core congestion engine:
// - Infers real traffic even when only % of users have the app
// - Detects obstacle causes per road segment
// - Merges GPS probe data with static peak-hour models
// Mock-first: replace fetchLiveSegments() with real API later
// ============================================================

import {
	TrafficSegment,
	ObstacleReport,
	ObstacleCause,
	CongestionLevel,
	LatLng
} from '../../constants/types';
import { CONGESTION_ZONES, APP_CONFIG } from '../../constants/index';

// ─── Participation Rate Model ────────────────────────────────
// Key innovation: we can infer congestion even if only N% of
// drivers use the app, by combining:
//   1. GPS probe density  →  actual speed estimate
//   2. Peak-hour models   →  baseline prediction
//   3. Crowd reports      →  obstacle correction
const PARTICIPATION_RATE = 0.08; // assume ~8% market penetration initially

const inferActualSpeed = (
	probeCount: number,
	avgProbeSpeed: number,
	segmentCapacity: number,
	hour: number,
	zoneId?: string
): number => {
	// If probe density is sufficient, trust GPS data
	const minProbesForConfidence = Math.max(3, segmentCapacity * PARTICIPATION_RATE * 0.1);

	if (probeCount >= minProbesForConfidence) {
		return avgProbeSpeed;
	}

	// Otherwise blend with peak-hour model
	const zone = zoneId ? CONGESTION_ZONES.find(z => z.id === zoneId) : null;
	const isPeak = zone?.peakHours.some(p => hour >= p.from && hour < p.to) ?? false;
	const baseSpeed = isPeak
		? (zone?.severity === 'HIGH' ? 15 : zone?.severity === 'MEDIUM' ? 25 : 35)
		: 50;

	if (probeCount === 0) return baseSpeed;

	// Weighted blend: more probes = trust GPS more
	const gpsTrust = Math.min(1, probeCount / minProbesForConfidence);
	return avgProbeSpeed * gpsTrust + baseSpeed * (1 - gpsTrust);
};

const speedToLevel = (speedKmH: number): CongestionLevel => {
	if (speedKmH >= 50) return 'FREE';
	if (speedKmH >= 30) return 'MODERATE';
	if (speedKmH >= 10) return 'HEAVY';
	return 'BLOCKED';
};

// ─── Mock GPS Probe Data ─────────────────────────────────────
// In production: replace with Firebase Realtime DB / WebSocket
const MOCK_PROBES: Record<string, { count: number; avgSpeed: number }> = {
	Z1: { count: 12, avgSpeed: 14 },
	Z2: { count: 8, avgSpeed: 18 },
	Z3: { count: 5, avgSpeed: 28 },
	Z4: { count: 15, avgSpeed: 22 },
	Z5: { count: 9, avgSpeed: 16 },
	Z6: { count: 4, avgSpeed: 35 },
	Z7: { count: 6, avgSpeed: 30 },
};

// ─── Build Traffic Segments from Zones ──────────────────────
export const buildTrafficSegments = (): TrafficSegment[] => {
	const hour = new Date().getHours();

	return CONGESTION_ZONES.map((zone) => {
		const probes = MOCK_PROBES[zone.id] ?? { count: 0, avgSpeed: 40 };
		const capacity = zone.severity === 'HIGH' ? 200 : zone.severity === 'MEDIUM' ? 120 : 80;

		const inferredSpeed = inferActualSpeed(
			probes.count,
			probes.avgSpeed,
			capacity,
			hour,
			zone.id
		);

		const level = speedToLevel(inferredSpeed);
		const causes = inferCauses(level, hour, probes.count);

		return {
			id: zone.id,
			nameEn: zone.nameEn,
			nameAr: zone.nameAr,
			startCoord: zone.center,
			endCoord: {
				lat: zone.center.lat + 0.004,
				lng: zone.center.lng + 0.004,
			},
			level,
			speedKmH: Math.round(inferredSpeed),
			updatedAt: Date.now(),
			causes,
		} satisfies TrafficSegment;
	});
};

// ─── Cause Inference ─────────────────────────────────────────
const inferCauses = (
	level: CongestionLevel,
	hour: number,
	probeCount: number
): ObstacleCause[] => {
	const causes: ObstacleCause[] = [];

	if (level === 'FREE') return causes;

	// Business districts → heavy flow during business hours
	if (hour >= 8 && hour <= 18) causes.push('HEAVY_FLOW');

	// Morning rush → likely parking search near offices
	if (hour >= 7 && hour <= 9) causes.push('PARKING_SEARCH');

	// Evening → pickup/dropoff near residential areas
	if (hour >= 16 && hour <= 19) causes.push('PICKUP_DROPOFF');

	// Heavy or blocked → likely illegal parking involved
	if (level === 'HEAVY' || level === 'BLOCKED') causes.push('ILLEGAL_PARKING');

	// If very few probes but congestion — route likely overcapacity
	// if (probeCount < 3 && level !== 'FREE') causes.push('OVERCAPACITY');

	return causes;
};

// ─── Refresh Traffic (call on interval) ─────────────────────
export const refreshTraffic = async (): Promise<TrafficSegment[]> => {
	// Simulate network delay
	await new Promise((r) => setTimeout(r, 400));
	return buildTrafficSegments();
};

// ─── Submit Obstacle Report ──────────────────────────────────
export const submitObstacleReport = async (
	cause: ObstacleCause,
	coords: LatLng
): Promise<ObstacleReport> => {
	// In production: POST to /api/reports
	await new Promise((r) => setTimeout(r, 200));

	const report: ObstacleReport = {
		id: `R${Date.now()}`,
		cause,
		coords,
		reportedAt: Date.now(),
		expiresAt: Date.now() + APP_CONFIG.reportExpiryMs,
		upvotes: 0,
		isAnonymous: true,
	};

	return report;
};

// ─── Submit Parking Signal ───────────────────────────────────
export const submitParkingSignal = async (
	coords: LatLng,
	signalType: 'LEAVING_SOON' | 'SPOT_FREE'
): Promise<{ signal: ReturnType<typeof buildParkingSignal> }> => {
	await new Promise((r) => setTimeout(r, 150));
	return { signal: buildParkingSignal(coords, signalType) };
};

const buildParkingSignal = (coords: LatLng, signalType: 'LEAVING_SOON' | 'SPOT_FREE') => ({
	id: `P${Date.now()}`,
	coords,
	signalType,
	radiusM: 200,
	expiresAt: Date.now() + APP_CONFIG.parkingExpiryMs,
	isAnonymous: true as const,
});

// ─── Haversine ───────────────────────────────────────────────
export const haversineKm = (a: LatLng, b: LatLng): number => {
	const R = 6371;
	const dL = ((b.lat - a.lat) * Math.PI) / 180;
	const dG = ((b.lng - a.lng) * Math.PI) / 180;
	const x =
		Math.sin(dL / 2) ** 2 +
		Math.cos((a.lat * Math.PI) / 180) *
		Math.cos((b.lat * Math.PI) / 180) *
		Math.sin(dG / 2) ** 2;
	return R * 2 * Math.atan2(Math.sqrt(x), Math.sqrt(1 - x));
};
