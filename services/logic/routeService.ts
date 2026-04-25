// ============================================================
// SmartPath — routeService
// Compares ALL Jordan transport modes per route:
// Time / Cost / Comfort / Waiting / Reliability /
// Congestion exposure / Parking hassle / Suitability
// Produces a smart composite score for each option
// ============================================================

import { TRANSPORT_MODES, TRANSPORT_ROUTES } from '../../constants';
import {
	CongestionLevel,
	GeoAddress,
	RouteOption,
	TransportModeKey,
	TravelProfile,
	UserPreferences,
} from '../../constants/types';
import { useTrafficStore } from '../store';
import { haversineKm } from './trafficService';

// ─── Suitability multipliers per travel profile ──────────────
// FIX #2: these directly affect smartScore so the user sees
//         different recommendations when profile changes.
const SUITABILITY: Record<TravelProfile, Partial<Record<TransportModeKey, number>>> = {
  SOLO:   { PRIVATE_CAR: 0.9, TAXI: 1.0, RIDE_HAILING: 1.0, Transport: 0.9, PUBLIC_BUS: 0.9, PRIVATE_BUS: 0.9, WALK: 1.0 },
  FAMILY: { PRIVATE_CAR: 1.1, TAXI: 1.0, RIDE_HAILING: 1.0, Transport: 0.5, PUBLIC_BUS: 0.4, PRIVATE_BUS: 0.9, WALK: 0.6 },
  GROUP:  { PRIVATE_CAR: 0.6, TAXI: 0.7, RIDE_HAILING: 0.7, Transport: 1.1, PUBLIC_BUS: 1.1, PRIVATE_BUS: 1.1, WALK: 0.8 },
};

// ETA confidence: how predictable arrival time is per mode
const ETA_CONFIDENCE: Record<TransportModeKey, number> = {
  PRIVATE_CAR:  0.65, // affected by traffic
  TAXI:         0.70,
  RIDE_HAILING: 0.85, // app-tracked
  Transport:      0.50, // irregular schedule
  PUBLIC_BUS:   0.55,
  PRIVATE_BUS:  0.80,
  WALK:         0.95,
};

// ─── Weight sets per priority ─────────────────────────────────
const PRIORITY_WEIGHTS: Record<UserPreferences['prioritize'], {
  TIME: number; COST: number; COMFORT: number; ECO: number; WAIT: number; SUIT: number;
}> = {
  TIME:    { TIME: 0.50, COST: 0.12, COMFORT: 0.10, ECO: 0.08, WAIT: 0.12, SUIT: 0.08 },
  COST:    { TIME: 0.15, COST: 0.50, COMFORT: 0.08, ECO: 0.10, WAIT: 0.07, SUIT: 0.10 },
  COMFORT: { TIME: 0.15, COST: 0.10, COMFORT: 0.45, ECO: 0.08, WAIT: 0.12, SUIT: 0.10 },
  ECO:     { TIME: 0.15, COST: 0.12, COMFORT: 0.08, ECO: 0.50, WAIT: 0.05, SUIT: 0.10 },
};

const CONGESTION_DELAY: Record<CongestionLevel, number> = {
  FREE: 1.0, MODERATE: 1.35, HEAVY: 1.75, BLOCKED: 2.5,
};

// ─── Transport match ────────────────────────────────────────────
const findTransportOption = (o: GeoAddress, d: GeoAddress) => {
  let best: { distanceKm: number; fareJOD: number; waitMin: number } | null = null;
  for (const route of TRANSPORT_ROUTES) {
    const first = route.stops[0];
    const last  = route.stops[route.stops.length - 1];
    if (haversineKm(o.coords, first.coords) < 1.5 &&
        haversineKm(d.coords, last.coords)  < 2.0) {
      const d2 = haversineKm(first.coords, last.coords);
      if (!best || route.fareJOD < best.fareJOD)
        best = { distanceKm: d2, fareJOD: route.fareJOD, waitMin: route.frequency };
    }
  }
  return best;
};

// ─── Build a single route option ─────────────────────────────
const buildOption = (
  mode:       TransportModeKey,
  distKm:     number,
  congestion: CongestionLevel,
  profile:    TravelProfile,
  overrides?: Partial<{ costJOD: number; waitMin: number }>
): Omit<RouteOption, 'smartScore' | 'isRecommended'> => {
  const cfg        = TRANSPORT_MODES[mode];
  const delay      = CONGESTION_DELAY[congestion];
  const freeMin    = (distKm / cfg.avgSpeedKmH) * 60;
  const durationMin = Math.round(freeMin * (mode === 'WALK' ? 1 : delay));
  const costJOD    = overrides?.costJOD ?? parseFloat((distKm * cfg.costPerKm).toFixed(3));
  const co2Kg      = parseFloat((distKm * cfg.co2PerKm).toFixed(3));
  const waitMin    = overrides?.waitMin ?? (mode === 'WALK' || mode === 'PRIVATE_CAR' ? 0 : 5);
  const parking: RouteOption['parkingHassle'] =
    mode === 'PRIVATE_CAR'
      ? congestion === 'FREE' ? 'LOW' : 'HIGH'
      : 'NONE';
  const suitMult   = SUITABILITY[profile][mode] ?? 1.0;

  return {
    id:                 `${mode}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    mode,
    distanceKm:         distKm,
    durationMin,
    durationMinFree:    Math.round(freeMin),
    costJOD,
    co2Kg,
    comfortScore:       cfg.comfortScore,
    waitingTimeMin:     waitMin,
    reliability:        cfg.reliabilityScore / 5,
    congestionExposure: mode === 'WALK' ? 'FREE' : congestion,
    parkingHassle:      parking,
    via:                [],
    suitabilityScore:   Math.min(1, suitMult),
    etaConfidence:      ETA_CONFIDENCE[mode],
  };
};

// ─── Normalize and score ──────────────────────────────────────
const scoreRoutes = (
  options: Omit<RouteOption, 'smartScore' | 'isRecommended'>[],
  priority: UserPreferences['prioritize']
): RouteOption[] => {
  const W = PRIORITY_WEIGHTS[priority];

  // Find ranges for normalization
  const maxDuration = Math.max(...options.map(o => o.durationMin + o.waitingTimeMin), 1);
  // FIX #3: normalize cost AFTER adding parking penalty so car isn't unfairly cheap
  const effectiveCosts = options.map(o =>
    o.costJOD + (o.parkingHassle === 'HIGH' ? 0.5 : o.parkingHassle === 'LOW' ? 0.1 : 0)
  );
  const maxCost = Math.max(...effectiveCosts, 0.01);
  const maxCo2  = Math.max(...options.map(o => o.co2Kg), 0.01);

  const scored: RouteOption[] = options.map((opt, i) => {
    const tNorm    = 1 - (opt.durationMin + opt.waitingTimeMin) / maxDuration;
    const cNorm    = 1 - effectiveCosts[i] / maxCost;
    const comfNorm = (opt.comfortScore - 1) / 4;
    const ecoNorm  = 1 - opt.co2Kg / maxCo2;
    const waitNorm = opt.waitingTimeMin === 0 ? 1 : Math.max(0, 1 - opt.waitingTimeMin / 30);
    // FIX #2: suitability score influences smartScore
    const suitNorm = opt.suitabilityScore;

    const rawScore =
      tNorm    * W.TIME    +
      cNorm    * W.COST    +
      comfNorm * W.COMFORT +
      ecoNorm  * W.ECO     +
      waitNorm * W.WAIT    +
      suitNorm * W.SUIT;

    return { ...opt, smartScore: Math.round(rawScore * 100), isRecommended: false };
  });

  // Mark highest smartScore as recommended
  const topScore = Math.max(...scored.map(s => s.smartScore));
  return scored.map(s => ({ ...s, isRecommended: s.smartScore === topScore }));
};

// ─── Main export ──────────────────────────────────────────────
export const calculateAllRoutes = async (
  origin:      GeoAddress,
  destination: GeoAddress,
  preferences: UserPreferences
): Promise<RouteOption[]> => {
  await new Promise((r) => setTimeout(r, 500)); // mock network

  const distKm     = haversineKm(origin.coords, destination.coords) * 1.35;
  const midLat     = (origin.coords.lat + destination.coords.lat) / 2;
  const midLng     = (origin.coords.lng + destination.coords.lng) / 2;
  const congestion = useTrafficStore.getState().getCongestionAt(midLat, midLng);
  const profile    = preferences.travelProfile;

  const raw: Omit<RouteOption, 'smartScore' | 'isRecommended'>[] = [];

  raw.push(buildOption('PRIVATE_CAR', distKm, congestion, profile));
  raw.push(buildOption('TAXI', distKm, congestion, profile,
    { costJOD: 0.25 + distKm * 0.38, waitMin: 3 }));
  raw.push(buildOption('RIDE_HAILING', distKm, congestion, profile,
    { costJOD: 0.30 + distKm * 0.45, waitMin: 5 }));

  const transport = findTransportOption(origin, destination);
  if (transport) {
    raw.push(buildOption('Transport', transport.distanceKm, 'MODERATE', profile,
      { costJOD: transport.fareJOD, waitMin: transport.waitMin }));
  }

  if (distKm < 25) {
    raw.push(buildOption('PUBLIC_BUS', distKm * 1.1, 'MODERATE', profile,
      { costJOD: 0.12, waitMin: 15 }));
  }

  raw.push(buildOption('PRIVATE_BUS', distKm, 'MODERATE', profile,
    { costJOD: distKm * 0.08, waitMin: 8 }));

  if (distKm <= 3) {
    raw.push(buildOption('WALK', distKm, 'FREE', profile));
  }

  return scoreRoutes(raw, preferences.prioritize);
};