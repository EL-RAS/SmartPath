// ============================================================
// SmartPath — Core TypeScript Types
// All data models used across the entire application
// ============================================================

// ─── Geo ────────────────────────────────────────────────────
export interface LatLng { lat: number; lng: number; }
export interface GeoAddress { label: string; labelAr: string; coords: LatLng; }

export type TransportModeKey =
	| 'PRIVATE_CAR' | 'TAXI' | 'RIDE_HAILING'
	| 'Transport' | 'PUBLIC_BUS' | 'PRIVATE_BUS' | 'WALK';

export interface TransportMode {
	key: TransportModeKey; nameEn: string; nameAr: string;
	icon: string; color: string;
	co2PerKm: number; costPerKm: number; avgSpeedKmH: number;
	comfortScore: number; reliabilityScore: number; requiresCar: boolean;
	suitability: { solo: boolean; family: boolean; group: boolean; };
}

export type CongestionLevel = 'FREE' | 'MODERATE' | 'HEAVY' | 'BLOCKED';

export interface RouteOption {
	id: string; mode: TransportModeKey;
	distanceKm: number; durationMin: number; durationMinFree: number;
	costJOD: number; co2Kg: number; comfortScore: number;
	waitingTimeMin: number; reliability: number;
	congestionExposure: CongestionLevel;
	parkingHassle: 'NONE' | 'LOW' | 'HIGH';
	polyline?: string; via: string[];
	smartScore: number; isRecommended: boolean;
	// v2 additions
	suitabilityScore: number;  // 0–1, affected by travelProfile
	etaConfidence: number;  // 0–1, how reliable the ETA is
}

export interface TrafficSegment {
	id: string; nameEn: string; nameAr: string;
	startCoord: LatLng; endCoord: LatLng;
	level: CongestionLevel; speedKmH: number;
	updatedAt: number; causes: ObstacleCause[];
}

export type ObstacleCause =
	| 'ILLEGAL_PARKING' | 'BLOCKED_LANE' | 'PARKING_SEARCH'
	| 'PICKUP_DROPOFF' | 'HEAVY_FLOW' | 'OVERCAPACITY'
	| 'ACCIDENT' | 'ROAD_WORK';

export interface ObstacleReport {
	id: string; cause: ObstacleCause; coords: LatLng;
	reportedAt: number; expiresAt: number;
	upvotes: number; isAnonymous: true; roadSegmentId?: string;
}

export interface ParkingSignal {
	id: string; coords: LatLng;
	signalType: 'LEAVING_SOON' | 'SPOT_FREE';
	radiusM: number; expiresAt: number; isAnonymous: true;
}

export interface DrivingScore {
	userId: string; sessionId: string; date: string; overallScore: number;
	components: {
		smoothAccel: number; smoothBraking: number;
		laneKeeping: number; speedCompliance: number; noPhoneUsage: number;
	};
	smartPointsEarned: number; distanceKm: number; durationMin: number;
}

export type DepartureRecommendation =
	| 'LEAVE_NOW' | 'LEAVE_IN_15' | 'LEAVE_IN_30' | 'WAIT_OFF_PEAK' | 'BEST_WINDOW';

export interface DepartureSuggestion {
	departureTime: string; arrivalTime: string;
	trafficLevel: CongestionLevel; extraMinutes: number;
	smartPoints: number; recommendation: DepartureRecommendation;
	labelEn: string; labelAr: string; isOptimal: boolean;
}

export interface DeparturePrediction {
	routeId: string; requestedArrival: string;
	suggestions: DepartureSuggestion[];
	bestSuggestion: DepartureSuggestion; peakWarning?: string;
}

export interface UserProfile {
	uid: string; displayName: string; email: string;
	smartPoints: number; drivingScore: number;
	totalTrips: number; co2SavedKg: number;
	preferredMode: TransportModeKey; createdAt: number;
}

export type AppLanguage = 'ar' | 'en';
export type AppTheme = 'light' | 'dark' | 'system';
export type TravelProfile = 'SOLO' | 'FAMILY' | 'GROUP';

export interface UserPreferences {
	language: AppLanguage; theme: AppTheme;
	defaultOrigin?: GeoAddress;
	notifications: boolean; privacyMode: boolean;
	travelProfile: TravelProfile;
	avoidTolls: boolean; prioritize: 'TIME' | 'COST' | 'COMFORT' | 'ECO';
}

// ─── Full TranslationKeys — every user-visible string ─────────
export interface TranslationKeys {
	common: {
		loading: string; error: string; retry: string; close: string;
		confirm: string; cancel: string; save: string; leave_now: string;
		minutes: string; km: string; jod: string; free: string;
		points_earned: string; cancel_signal: string;
		reliability: string; eta_confidence: string;
	};
	map: {
		title: string; traffic_layer: string; transport_routes: string;
		my_location: string; report_here: string; leaving_spot: string;
		privacy_active: string;
	};
	routeCompare: {
		title: string; duration: string; cost: string; comfort: string;
		eco: string; waiting: string; recommended: string; rank_by: string;
		select_origin: string; select_dest: string; calculate: string;
		parking_easy: string; parking_hard: string; no_parking: string;
		search_placeholder: string; no_results: string;
		fastest: string; cheapest: string; greenest: string; sort_label: string;
		eta_high: string; eta_medium: string; eta_low: string;
		suitability_label: string;
	};
	departure: {
		title: string; desired_arrival: string; best_window: string;
		leave_now: string; wait_offpeak: string; earn_points: string;
		peak_warning: string; accept: string; committed: string;
		how_calc: string;
	};
	report: {
		title: string; illegal_parking: string; blocked_lane: string;
		parking_search: string; pickup_dropoff: string; heavy_flow: string;
		accident: string; road_work: string;
		thanks: string; anonymous_note: string; points_reward: string;
	};
	parking: {
		title: string; leaving_soon: string; spot_free: string;
		notify_nearby: string; signal_active: string;
		signal_type_leaving: string; signal_type_free: string;
		countdown_label: string; nearby_signals: string;
		nearby_signal_leaving: string; nearby_signal_free: string;
		approx_distance: string; expires_min: string;
		how_it_works: string; how_step_1: string; how_step_2: string;
		how_step_3: string; how_step_4: string; points_reward: string;
		cancel_signal: string; anon_note: string;
	};
	points: {
		title: string; total: string; driving_score: string; trips: string;
		co2_saved: string; how_to_earn: string; last_session: string;
		session_info: string; eco_impact: string; eco_desc: string;
		earn_offpeak: string; earn_parking: string; earn_driving: string;
		earn_report: string; earn_eco: string;
		smooth_accel: string; smooth_brake: string; lane_keeping: string;
		speed_compliance: string; no_phone: string;
		points_unit: string; trees_equiv: string;
	};
	settings: {
		title: string; language: string; theme: string;
		dark: string; light: string; system: string;
		privacy_mode: string; privacy_mode_sub: string;
		notifications: string; notifications_sub: string;
		travel_profile: string; prioritize: string; about: string;
		avoid_tolls: string; avoid_tolls_sub: string;
		tolls_mock_note: string; notif_mock_note: string;
		solo: string; family: string; group: string;
		time: string; cost: string; comfort: string; eco: string;
		app_name: string; app_version: string; app_desc: string;
		appearance_section: string; travel_section: string; privacy_section: string;
	};
	congestion: {
		FREE: string; MODERATE: string; HEAVY: string; BLOCKED: string;
		cause_illegal_parking: string; cause_blocked_lane: string;
		cause_parking_search: string; cause_pickup_dropoff: string;
		cause_heavy_flow: string; cause_accident: string; cause_road_work: string;
	};
}