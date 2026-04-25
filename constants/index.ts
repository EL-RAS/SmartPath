// ============================================================
// SmartPath — Constants
// Transport modes config + Amman congestion zones
// ============================================================

import { LatLng, TransportMode } from './types';

// ─── All Transport Modes ────────────────────────────────────
export const TRANSPORT_MODES: Record<string, TransportMode> = {
  PRIVATE_CAR: {
    key: 'PRIVATE_CAR',
    nameEn: 'Private Car',
    nameAr: 'سيارة خاصة',
    icon: 'car',
    color: '#5C6BC0',
    co2PerKm: 0.21,
    costPerKm: 0.12,
    avgSpeedKmH: 35,
    comfortScore: 5,
    reliabilityScore: 4,
    requiresCar: true,
    suitability: { solo: true, family: true, group: false },
  },
  TAXI: {
    key: 'TAXI',
    nameEn: 'Taxi',
    nameAr: 'تكسي',
    icon: 'taxi',
    color: '#F9A825',
    co2PerKm: 0.21,
    costPerKm: 0.38,
    avgSpeedKmH: 38,
    comfortScore: 3,
    reliabilityScore: 3,
    requiresCar: false,
    suitability: { solo: true, family: true, group: false },
  },
  RIDE_HAILING: {
    key: 'RIDE_HAILING',
    nameEn: 'Ride-Hailing (Careem/Uber)',
    nameAr: 'كريم / أوبر',
    icon: 'car-connected',
    color: '#00BCD4',
    co2PerKm: 0.21,
    costPerKm: 0.45,
    avgSpeedKmH: 38,
    comfortScore: 4,
    reliabilityScore: 5,
    requiresCar: false,
    suitability: { solo: true, family: true, group: false },
  },
  TRANSPORT: {
    key: 'Transport',
    nameEn: 'Transport / Minibus',
    nameAr: 'مواصلات',
    icon: 'bus-side',
    color: '#E53935',
    co2PerKm: 0.055,
    costPerKm: 0.018,
    avgSpeedKmH: 32,
    comfortScore: 2,
    reliabilityScore: 3,
    requiresCar: false,
    suitability: { solo: true, family: false, group: true },
  },
  PUBLIC_BUS: {
    key: 'PUBLIC_BUS',
    nameEn: 'Public Bus',
    nameAr: 'باص عام',
    icon: 'bus',
    color: '#2196F3',
    co2PerKm: 0.05,
    costPerKm: 0.012,
    avgSpeedKmH: 28,
    comfortScore: 2,
    reliabilityScore: 3,
    requiresCar: false,
    suitability: { solo: true, family: false, group: true },
  },
  PRIVATE_BUS: {
    key: 'PRIVATE_BUS',
    nameEn: 'Private Bus (Hikayat/Mwasalat)',
    nameAr: 'باص خاص (حكايا/مواصلات)',
    icon: 'bus-double-decker',
    color: '#7B1FA2',
    co2PerKm: 0.06,
    costPerKm: 0.08,
    avgSpeedKmH: 45,
    comfortScore: 4,
    reliabilityScore: 4,
    requiresCar: false,
    suitability: { solo: true, family: true, group: true },
  },
  WALK: {
    key: 'WALK',
    nameEn: 'Walk',
    nameAr: 'مشي',
    icon: 'walk',
    color: '#43A047',
    co2PerKm: 0,
    costPerKm: 0,
    avgSpeedKmH: 5,
    comfortScore: 3,
    reliabilityScore: 5,
    requiresCar: false,
    suitability: { solo: true, family: true, group: true },
  },
};

// ─── Amman Congestion Zones ──────────────────────────────────
// Coordinates verified for key Amman hotspots
export interface CongestionZone {
  id:        string;
  nameEn:    string;
  nameAr:    string;
  center:    LatLng;
  radiusM:   number;
  peakHours: Array<{ from: number; to: number }>;
  severity:  'HIGH' | 'MEDIUM' | 'LOW';
}

export const CONGESTION_ZONES: CongestionZone[] = [
  {
    id: 'Z1', nameEn: '4th Circle', nameAr: 'الدوار الرابع',
    center: { lat: 31.9634, lng: 35.8724 }, radiusM: 800,
    peakHours: [{ from: 7, to: 9 }, { from: 16, to: 19 }],
    severity: 'HIGH',
  },
  {
    id: 'Z2', nameEn: 'Mecca St / Shmeisani', nameAr: 'شارع مكة - الشميساني',
    center: { lat: 31.9797, lng: 35.8996 }, radiusM: 650,
    peakHours: [{ from: 7, to: 9 }, { from: 17, to: 20 }],
    severity: 'HIGH',
  },
  {
    id: 'Z3', nameEn: 'The Gardens', nameAr: 'الجاردنز',
    center: { lat: 31.9660, lng: 35.8600 }, radiusM: 500,
    peakHours: [{ from: 8, to: 10 }, { from: 16, to: 18 }],
    severity: 'MEDIUM',
  },
  {
    id: 'Z4', nameEn: 'Downtown Amman', nameAr: 'وسط البلد',
    center: { lat: 31.9539, lng: 35.9106 }, radiusM: 700,
    peakHours: [{ from: 9, to: 11 }, { from: 14, to: 16 }],
    severity: 'MEDIUM',
  },
  {
    id: 'Z5', nameEn: '5th Circle', nameAr: 'الدوار الخامس',
    center: { lat: 31.9700, lng: 35.8550 }, radiusM: 600,
    peakHours: [{ from: 7, to: 9 }, { from: 16, to: 19 }],
    severity: 'HIGH',
  },
  {
    id: 'Z6', nameEn: 'Zarqa Junction', nameAr: 'مفرق الزرقاء',
    center: { lat: 32.0089, lng: 35.9200 }, radiusM: 450,
    peakHours: [{ from: 7, to: 8 }, { from: 17, to: 19 }],
    severity: 'MEDIUM',
  },
  {
    id: 'Z7', nameEn: 'University St', nameAr: 'شارع الجامعة',
    center: { lat: 31.9862, lng: 35.8744 }, radiusM: 400,
    peakHours: [{ from: 8, to: 10 }, { from: 13, to: 15 }],
    severity: 'MEDIUM',
  },
];

// ─── Transport Static Routes ───────────────────────────────────
export interface TransportRoute {
  id:        string;
  nameEn:    string;
  nameAr:    string;
  color:     string;
  frequency: number; // minutes between buses (estimate)
  fareJOD:   number;
  stops: Array<{ nameEn: string; nameAr: string; coords: LatLng }>;
}

export const TRANSPORT_ROUTES: TransportRoute[] = [
  {
    id: 'CR1', nameEn: 'Amman – Zarqa (Wajdeh)', nameAr: 'عمّان – الزرقاء (الوجدة)',
    color: '#E53935', frequency: 10, fareJOD: 0.35,
    stops: [
      { nameEn: 'Wajdeh Station',    nameAr: 'محطة الوجدة',    coords: { lat: 31.9539, lng: 35.9106 } },
      { nameEn: 'Abu Nsair',         nameAr: 'أبو نصير',       coords: { lat: 32.0089, lng: 35.9200 } },
      { nameEn: 'Rusaifa',           nameAr: 'الرصيفة',        coords: { lat: 32.0367, lng: 36.0433 } },
      { nameEn: 'Zarqa Center',      nameAr: 'الزرقاء - وسط',  coords: { lat: 32.0727, lng: 36.0882 } },
    ],
  },
  {
    id: 'CR2', nameEn: 'Amman – Irbid (Express)', nameAr: 'عمّان – إربد (إكسبريس)',
    color: '#1E88E5', frequency: 20, fareJOD: 1.20,
    stops: [
      { nameEn: 'Ali Bin Abi Taleb', nameAr: 'علي بن أبي طالب', coords: { lat: 31.9454, lng: 35.9284 } },
      { nameEn: 'Jerash',            nameAr: 'جرش',              coords: { lat: 32.2811, lng: 35.8997 } },
      { nameEn: 'Irbid Center',      nameAr: 'إربد - المركز',    coords: { lat: 32.5568, lng: 35.8469 } },
    ],
  },
  {
    id: 'CR3', nameEn: 'Amman – Baqa\'a', nameAr: 'عمّان – البقعة',
    color: '#43A047', frequency: 15, fareJOD: 0.25,
    stops: [
      { nameEn: 'Madina Munawwara St', nameAr: 'شارع المدينة المنورة', coords: { lat: 31.9574, lng: 35.8953 } },
      { nameEn: 'Hashimi Shamali',     nameAr: 'الهاشمي الشمالي',     coords: { lat: 31.9991, lng: 35.9494 } },
      { nameEn: 'Baqa\'a',             nameAr: 'البقعة',              coords: { lat: 32.0272, lng: 35.8766 } },
    ],
  },
  {
    id: 'CR4', nameEn: 'Amman – Madaba', nameAr: 'عمّان – مادبا',
    color: '#FB8C00', frequency: 25, fareJOD: 0.50,
    stops: [
      { nameEn: 'Muhajireen Station', nameAr: 'محطة المهاجرين', coords: { lat: 31.9404, lng: 35.8956 } },
      { nameEn: 'Airport Rd Junction', nameAr: 'مفرق طريق المطار', coords: { lat: 31.9200, lng: 35.9500 } },
      { nameEn: 'Madaba',             nameAr: 'مادبا',            coords: { lat: 31.7175, lng: 35.7937 } },
    ],
  },
];

// ─── App Config ──────────────────────────────────────────────
export const APP_CONFIG = {
  defaultCenter: { lat: 31.9539, lng: 35.9106 } as LatLng, // Amman downtown
  defaultZoom: 13,
  trafficRefreshMs: 5 * 60 * 1000,   // refresh every 5 min
  reportExpiryMs:   2 * 60 * 60 * 1000, // reports expire in 2h
  parkingExpiryMs:  5 * 60 * 1000,  // parking signal expires in 15min
  maxDepartureWindowMin: 90,          // look ±90min from desired arrival
  offPeakBonusPoints: 40,
};

export const COLORS = {
  FREE:     '#4CAF50',
  MODERATE: '#FF9800',
  HEAVY:    '#F44336',
  BLOCKED:  '#B71C1C',
  PRIMARY:  '#1565C0',
  SURFACE:  '#F5F7FA',
};
