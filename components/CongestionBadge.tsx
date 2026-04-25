// ============================================================
// SmartPath — components/CongestionBadge.tsx
// Reusable pill showing traffic level in current language
// ============================================================

import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { CongestionLevel } from '../constants/types';
import { useTranslation } from '../services/i18n';

const CONFIG: Record<CongestionLevel, { bg: string; text: string; icon: string }> = {
  FREE:     { bg: '#E8F5E9', text: '#2E7D32', icon: 'check-circle'  },
  MODERATE: { bg: '#FFF8E1', text: '#E65100', icon: 'alert-circle'  },
  HEAVY:    { bg: '#FFEBEE', text: '#B71C1C', icon: 'alert'         },
  BLOCKED:  { bg: '#B71C1C', text: '#FFFFFF', icon: 'cancel'        },
};

interface Props {
  level: CongestionLevel;
  showLabel?: boolean;
}

export const CongestionBadge: React.FC<Props> = ({ level, showLabel = true }) => {
  const { t } = useTranslation();
  const { bg, text, icon } = CONFIG[level];

  return (
    <View style={[styles.badge, { backgroundColor: bg }]}>
      <MaterialCommunityIcons name={icon as any} size={14} color={text} />
      {showLabel && (
        <Text style={[styles.label, { color: text }]}>
          {t(`congestion.${level}` as any)}
        </Text>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20,
  },
  label: { fontSize: 12, fontWeight: '600' },
});


// ============================================================
// SmartPath — FOLDER STRUCTURE
// ============================================================
/*
smartpath/
├── app/                         ← Expo Router screens
│   ├── _layout.tsx              ← Tab navigator + RTL + theme
│   ├── index.tsx                ← Map screen (heatmap + Traspoutation)
│   ├── route-compare.tsx        ← Compare all transport modes
│   ├── departure.tsx            ← THE WINNING FEATURE
│   ├── report.tsx               ← Anonymous obstacle reporting
│   ├── parking.tsx              ← Parking flow signals
│   ├── points.tsx               ← Smart points + driving score
│   └── settings.tsx             ← Language / theme / profile
│
├── src/
│   ├── types/
│   │   └── index.ts             ← ALL TypeScript types
│   │
│   ├── constants/
│   │   └── index.ts             ← Zones, Transportaion routes, modes
│   │
│   ├── store/
│   │   └── index.ts             ← All Zustand stores
│   │
│   ├── services/
│   │   ├── trafficService.ts    ← Congestion engine + inference
│   │   ├── routeService.ts      ← Multi-mode comparison + scoring
│   │   ├── departureService.ts  ← Departure optimizer
│   │   └── drivingService.ts    ← Behavior scoring (in departureService.ts)
│   │
│   ├── lib/
│   │   └── i18n/
│   │       ├── index.ts         ← useTranslation + useTheme hooks
│   │       └── translations.ts  ← ar + en strings
│   │
│   └── components/
│       ├── CongestionBadge.tsx  ← Reusable traffic level pill
│       ├── RouteCard.tsx        ← Transport option card (to be built)
│       ├── TransportIcon.tsx    ← Mode icon + label
│       └── SmartPointsBadge.tsx ← Points display
│
├── assets/
├── app.json
├── package.json
└── tsconfig.json
*/


// ============================================================
// SmartPath — package.json dependencies
// ============================================================
/*
{
  "dependencies": {
    "expo":                          "~51.0.0",
    "expo-router":                   "~3.5.0",
    "expo-location":                 "~17.0.1",
    "expo-sensors":                  "~13.0.9",
    "expo-status-bar":               "~1.12.1",
    "@expo/vector-icons":            "^14.0.0",
    "react-native-maps":             "1.14.0",
    "zustand":                       "^4.5.2",
    "@react-native-async-storage/async-storage": "1.23.1",
    "react-native-safe-area-context": "4.10.1",
    "react-native-screens":          "3.31.1",
    "firebase":                      "^10.12.2"
  }
}
*/
