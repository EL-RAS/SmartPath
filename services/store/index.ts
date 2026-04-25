import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  UserPreferences, AppLanguage, AppTheme,
  UserProfile, TrafficSegment, ObstacleReport,
  ParkingSignal, CongestionLevel, RouteOption,
  GeoAddress, DeparturePrediction,
} from '../../constants/types';

// ─────────────────────────────────────────────────────────────
// settingsStore
// ─────────────────────────────────────────────────────────────
interface SettingsState {
  preferences: UserPreferences;
  setLanguage:      (lang: AppLanguage) => void;
  setTheme:         (theme: AppTheme)   => void;
  updatePreference: <K extends keyof UserPreferences>(k: K, v: UserPreferences[K]) => void;
}

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      preferences: {
        language:      'ar',
        theme:         'system',
        notifications: true,
        privacyMode:   false,
        travelProfile: 'SOLO',
        avoidTolls:    false,
        prioritize:    'TIME',
      },
      setLanguage: (language) =>
        set((s) => ({ preferences: { ...s.preferences, language } })),
      setTheme: (theme) =>
        set((s) => ({ preferences: { ...s.preferences, theme } })),
      updatePreference: (key, value) =>
        set((s) => ({ preferences: { ...s.preferences, [key]: value } })),
    }),
    { name: 'smartpath-settings', storage: createJSONStorage(() => AsyncStorage) }
  )
);

// ─────────────────────────────────────────────────────────────
// userStore — FIX #7: points update immediately + persisted
// ─────────────────────────────────────────────────────────────
interface UserState {
  profile:     UserProfile | null;
  isLoggedIn:  boolean;
  // Standalone point counter when no auth profile exists
  guestPoints: number;
  guestTrips:  number;
  guestCo2:    number;
  setProfile:     (p: UserProfile | null) => void;
  addPoints:      (pts: number, co2Saved?: number) => void;
  incrementTrips: () => void;
  getTotalPoints: () => number;
}

export const useUserStore = create<UserState>()(
  persist(
    (set, get) => ({
      profile:     null,
      isLoggedIn:  false,
      guestPoints: 0,
      guestTrips:  0,
      guestCo2:    0,

      setProfile: (profile) => set({ profile, isLoggedIn: !!profile }),

      // Works for both authenticated users and guests
      addPoints: (pts, co2Saved = 0) =>
        set((s) => {
          if (s.profile) {
            return {
              profile: {
                ...s.profile,
                smartPoints: s.profile.smartPoints + pts,
                co2SavedKg:  s.profile.co2SavedKg  + co2Saved,
              },
            };
          }
          return {
            guestPoints: s.guestPoints + pts,
            guestCo2:    s.guestCo2    + co2Saved,
          };
        }),

      incrementTrips: () =>
        set((s) => s.profile
          ? { profile: { ...s.profile, totalTrips: s.profile.totalTrips + 1 } }
          : { guestTrips: s.guestTrips + 1 }),

      getTotalPoints: () => {
        const s = get();
        return s.profile ? s.profile.smartPoints : s.guestPoints;
      },
    }),
    { name: 'smartpath-user', storage: createJSONStorage(() => AsyncStorage) }
  )
);

// ─────────────────────────────────────────────────────────────
// trafficStore
// ─────────────────────────────────────────────────────────────
interface TrafficState {
  segments:       TrafficSegment[];
  reports:        ObstacleReport[];
  parkingSignals: ParkingSignal[];
  lastUpdated:    number;
  isLoading:      boolean;
  setSegments:    (segs: TrafficSegment[]) => void;
  addReport:      (r: ObstacleReport)     => void;
  addParking:     (p: ParkingSignal)      => void;
  removeExpired:  () => void;
  setLoading:     (v: boolean)            => void;
  getCongestionAt:(lat: number, lng: number) => CongestionLevel;
}

export const useTrafficStore = create<TrafficState>((set, get) => ({
  segments: [], reports: [], parkingSignals: [],
  lastUpdated: 0, isLoading: false,

  setSegments: (segments) => set({ segments, lastUpdated: Date.now() }),

  addReport: (r) =>
    set((s) => ({ reports: [r, ...s.reports].slice(0, 100) })),

  addParking: (p) =>
    set((s) => ({ parkingSignals: [p, ...s.parkingSignals].slice(0, 50) })),

  removeExpired: () => {
    const now = Date.now();
    set((s) => ({
      reports:        s.reports.filter((r) => r.expiresAt > now),
      parkingSignals: s.parkingSignals.filter((p) => p.expiresAt > now),
    }));
  },

  setLoading: (isLoading) => set({ isLoading }),

  getCongestionAt: (lat, lng) => {
    const { segments } = get();
    const THRESHOLD_KM = 0.8;
    let nearest: TrafficSegment | null = null;
    let minDist = Infinity;
    for (const seg of segments) {
      const midLat = (seg.startCoord.lat + seg.endCoord.lat) / 2;
      const midLng = (seg.startCoord.lng + seg.endCoord.lng) / 2;
      const dist   = Math.sqrt((lat - midLat) ** 2 + (lng - midLng) ** 2) * 111;
      if (dist < minDist) { minDist = dist; nearest = seg; }
    }
    if (!nearest || minDist > THRESHOLD_KM) return 'FREE';
    return nearest.level;
  },
}));

// ─────────────────────────────────────────────────────────────
// routeStore — FIX #3: stable sort with explicit tie-breaking
//              FIX #2: travelProfile affects suitabilityScore
// ─────────────────────────────────────────────────────────────
interface RouteState {
  origin:      GeoAddress | null;
  destination: GeoAddress | null;
  routes:      RouteOption[];
  selectedId:  string | null;
  isLoading:   boolean;
  sortBy:      'TIME' | 'COST' | 'COMFORT' | 'ECO' | 'SMART';
  setOrigin:       (a: GeoAddress | null)    => void;
  setDestination:  (a: GeoAddress | null)    => void;
  setRoutes:       (r: RouteOption[])        => void;
  selectRoute:     (id: string)              => void;
  setSortBy:       (s: RouteState['sortBy']) => void;
  setLoading:      (v: boolean)             => void;
  getSortedRoutes: () => RouteOption[];
}

export const useRouteStore = create<RouteState>((set, get) => ({
  origin: null, destination: null, routes: [],
  selectedId: null, isLoading: false, sortBy: 'SMART',

  setOrigin:      (origin)      => set({ origin }),
  setDestination: (destination) => set({ destination }),
  setRoutes:      (routes)      => set({ routes, selectedId: routes[0]?.id ?? null }),
  selectRoute:    (selectedId)  => set({ selectedId }),
  setSortBy:      (sortBy)      => set({ sortBy }),
  setLoading:     (isLoading)   => set({ isLoading }),

  // FIX #3: explicit numeric comparison with secondary tie-breaker
  getSortedRoutes: () => {
    const { routes, sortBy } = get();
    return [...routes].sort((a, b) => {
      let primary = 0;
      switch (sortBy) {
        case 'TIME':
          // Total journey time including waiting
          primary = (a.durationMin + a.waitingTimeMin) - (b.durationMin + b.waitingTimeMin);
          break;
        case 'COST':
          // Direct cost comparison — private car includes parking hassle penalty
          const costA = a.costJOD + (a.parkingHassle === 'HIGH' ? 0.5 : 0);
          const costB = b.costJOD + (b.parkingHassle === 'HIGH' ? 0.5 : 0);
          primary = costA - costB;
          break;
        case 'COMFORT':
          primary = b.comfortScore - a.comfortScore;
          break;
        case 'ECO':
          primary = a.co2Kg - b.co2Kg;
          break;
        default: // SMART
          primary = b.smartScore - a.smartScore;
          break;
      }
      // Tie-breaker: always prefer higher smart score, then lower cost
      if (primary !== 0) return primary;
      if (b.smartScore !== a.smartScore) return b.smartScore - a.smartScore;
      return a.costJOD - b.costJOD;
    });
  },
}));

// ─────────────────────────────────────────────────────────────
// departureStore
// ─────────────────────────────────────────────────────────────
interface DepartureState {
  desiredArrival: string;
  prediction:     DeparturePrediction | null;
  isLoading:      boolean;
  setDesiredArrival: (t: string) => void;
  setPrediction:     (p: DeparturePrediction | null) => void;
  setLoading:        (v: boolean) => void;
}

export const useDepartureStore = create<DepartureState>((set) => ({
  desiredArrival: '08:30',
  prediction:     null,
  isLoading:      false,
  setDesiredArrival: (desiredArrival) => set({ desiredArrival }),
  setPrediction:     (prediction)     => set({ prediction }),
  setLoading:        (isLoading)      => set({ isLoading }),
}));