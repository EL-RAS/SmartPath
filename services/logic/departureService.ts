// ============================================================
// SmartPath — departureService
// The core "congestion deflection" feature:
// Suggests optimal departure time → deflects peak-hour traffic
// Awards SmartPoints for off-peak compliance
// ============================================================

import {
  DeparturePrediction, DepartureSuggestion,
  DepartureRecommendation, CongestionLevel, LatLng,
} from '../../constants/types';
import { CONGESTION_ZONES, APP_CONFIG } from '../../constants/index';

// ─── Congestion level at a given hour for a given zone ──────
const getLevelAtHour = (zoneId: string, hour: number): CongestionLevel => {
  const zone = CONGESTION_ZONES.find(z => z.id === zoneId);
  if (!zone) return 'FREE';

  const inPeak = zone.peakHours.some(p => hour >= p.from && hour < p.to);
  if (inPeak) return zone.severity === 'HIGH' ? 'HEAVY' : 'MODERATE';

  const nearPeak = zone.peakHours.some(
    p => Math.abs(hour - p.from) <= 1 || Math.abs(hour - p.to) <= 1
  );
  return nearPeak ? 'MODERATE' : 'FREE';
};

const severityRank: Record<CongestionLevel, number> = {
  FREE: 0, MODERATE: 1, HEAVY: 2, BLOCKED: 3,
};

const delayMap: Record<CongestionLevel, number> = {
  FREE: 0, MODERATE: 8, HEAVY: 20, BLOCKED: 45,
};

const addMinutes = (time: string, delta: number): string => {
  const [h, m] = time.split(':').map(Number);
  const total  = h * 60 + m + delta;
  const nh     = Math.floor(((total % 1440) + 1440) % 1440 / 60);
  const nm     = ((total % 60) + 60) % 60;
  return `${String(nh).padStart(2, '0')}:${String(nm).padStart(2, '0')}`;
};

// ─── Map congestion to recommendation label ──────────────────
const buildLabel = (
  level:    CongestionLevel,
  delta:    number,
  points:   number
): { labelEn: string; labelAr: string; rec: DepartureRecommendation } => {
  if (level === 'FREE' && delta <= 0) {
    return { rec: 'LEAVE_NOW', labelEn: 'Leave now — clear roads', labelAr: 'غادر الآن — الطريق خالٍ' };
  }
  if (level === 'FREE') {
    return { rec: 'BEST_WINDOW', labelEn: `Best window — earn ${points} pts`, labelAr: `أفضل وقت — اربح ${points} نقطة` };
  }
  if (level === 'MODERATE' && delta < 0) {
    return { rec: 'LEAVE_IN_15', labelEn: `Leave in ${Math.abs(delta)} min — less traffic`, labelAr: `غادر بعد ${Math.abs(delta)} دقيقة` };
  }
  if (level === 'HEAVY') {
    return { rec: 'WAIT_OFF_PEAK', labelEn: `Wait — peak congestion (save ${points} pts)`, labelAr: `انتظر — ذروة الازدحام (اربح ${points} نقطة)` };
  }
  return { rec: 'LEAVE_NOW', labelEn: 'Leave now', labelAr: 'غادر الآن' };
};

// ─── Main prediction engine ──────────────────────────────────
export const predictDeparture = async (
  desiredArrival:  string,       // "HH:MM"
  baselineTravelMin: number,     // free-flow travel time
  routeZoneIds:    string[]      // congestion zones the route passes through
): Promise<DeparturePrediction> => {
  await new Promise((r) => setTimeout(r, 300));

  const [aH, aM]       = desiredArrival.split(':').map(Number);
  const arrivalMinutes = aH * 60 + aM;
  const window         = APP_CONFIG.maxDepartureWindowMin;
  const suggestions: DepartureSuggestion[] = [];

  for (let delta = -window; delta <= 30; delta += 10) {
    const depMinutes = arrivalMinutes - baselineTravelMin + delta;
    const depHour    = Math.floor(((depMinutes % 1440) + 1440) % 1440 / 60);

    // Worst congestion level along route at this departure hour
    let worstLevel: CongestionLevel = 'FREE';
    for (const zid of routeZoneIds) {
      const lvl = getLevelAtHour(zid, depHour);
      if (severityRank[lvl] > severityRank[worstLevel]) worstLevel = lvl;
    }

    const extraMin = delayMap[worstLevel];

    // Points incentive: more points for larger shift away from peak
    const basePoints = { FREE: 35, MODERATE: 20, HEAVY: 50, BLOCKED: 0 }[worstLevel];
    const shiftBonus = Math.abs(delta) > 30 ? 15 : 0;
    const pts = basePoints + shiftBonus;

    const depStr = addMinutes(desiredArrival, -(baselineTravelMin - delta));
    const arrStr = addMinutes(depStr, baselineTravelMin + extraMin);

    const { rec, labelEn, labelAr } = buildLabel(worstLevel, delta, pts);

    suggestions.push({
      departureTime:   depStr,
      arrivalTime:     arrStr,
      trafficLevel:    worstLevel,
      extraMinutes:    extraMin,
      smartPoints:     pts,
      recommendation:  rec,
      labelEn,
      labelAr,
      isOptimal:       false,
    });
  }

  // Mark optimal: lowest congestion, then earliest in that tier
  const minRank = Math.min(...suggestions.map(s => severityRank[s.trafficLevel]));
  const optimal = suggestions.find(s => severityRank[s.trafficLevel] === minRank)!;
  optimal.isOptimal = true;

  return {
    routeId:          'current',
    requestedArrival: desiredArrival,
    suggestions,
    bestSuggestion:   optimal,
    peakWarning: suggestions.some(s => s.trafficLevel === 'HEAVY')
      ? `Peak congestion expected around ${desiredArrival}`
      : undefined,
  };
};


// ============================================================
// SmartPath — drivingService
// Driving behavior scoring using device sensors
// Uses: accelerometer + gyroscope via expo-sensors
// Privacy: processed locally, only score uploaded
// ============================================================

import { DrivingScore } from '../../constants/types';

interface SensorReading {
  x: number; y: number; z: number; timestamp: number;
}

interface DrivingSessionBuffer {
  accelerations: SensorReading[];
  braking:       SensorReading[];
  start:         number;
  distanceKm:    number;
}

// ─── Smooth acceleration scoring ────────────────────────────
const scoreAcceleration = (readings: SensorReading[]): number => {
  if (readings.length === 0) return 85; // no data → assume ok
  const jerk = readings.slice(1).map((r, i) => {
    const prev = readings[i];
    const dt   = (r.timestamp - prev.timestamp) / 1000;
    return Math.abs(r.z - prev.z) / Math.max(dt, 0.1);
  });
  const avgJerk = jerk.reduce((a, b) => a + b, 0) / jerk.length;
  return Math.max(0, Math.min(100, 100 - avgJerk * 8));
};

// ─── Analyze session and produce score ───────────────────────
export const analyzeSession = (buffer: DrivingSessionBuffer): DrivingScore => {
  const smoothAccel   = Math.round(scoreAcceleration(buffer.accelerations));
  const smoothBraking = Math.round(scoreAcceleration(buffer.braking));
  const laneKeeping   = 80; // requires gyroscope — simplified for mock
  const speedComp     = 85; // requires GPS speed comparison — mock
  const noPhone       = 90; // requires foreground detection — mock

  const overallScore = Math.round(
    smoothAccel   * 0.25 +
    smoothBraking * 0.25 +
    laneKeeping   * 0.20 +
    speedComp     * 0.20 +
    noPhone       * 0.10
  );

  // Points: up to 30 for a trip based on driving quality
  const smartPointsEarned = Math.round((overallScore / 100) * 30);
  const durationMin = Math.round((Date.now() - buffer.start) / 60000);

  return {
    userId:    'current',
    sessionId: `S${buffer.start}`,
    date:      new Date().toISOString().slice(0, 10),
    overallScore,
    components: {
      smoothAccel,
      smoothBraking,
      laneKeeping,
      speedCompliance: speedComp,
      noPhoneUsage:    noPhone,
    },
    smartPointsEarned,
    distanceKm:  buffer.distanceKm,
    durationMin,
  };
};

// ─── Mock session for testing ─────────────────────────────────
export const getMockDrivingScore = (): DrivingScore => analyzeSession({
  accelerations: [
    { x: 0.1, y: 0.2, z: 0.05, timestamp: Date.now() - 5000 },
    { x: 0.3, y: 0.1, z: 0.12, timestamp: Date.now() - 2500 },
    { x: 0.2, y: 0.3, z: 0.08, timestamp: Date.now() },
  ],
  braking:   [],
  start:     Date.now() - 20 * 60000,
  distanceKm: 8.4,
});
