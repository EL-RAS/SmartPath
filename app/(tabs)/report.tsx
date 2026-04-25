// ============================================================
// SmartPath — app/report.tsx
// One-tap anonymous obstacle reporting
// No photo required, privacy-first
// ============================================================

import React, { useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, SafeAreaView,
  ScrollView, ActivityIndicator,
} from 'react-native';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import * as Location from 'expo-location';
import { useTheme, useTranslation }           from '../../services/i18n';
import { useTrafficStore, useUserStore }       from '../../services/store';
import { submitObstacleReport }               from '../../services/logic/trafficService';
import { ObstacleCause }                      from '../../constants/types';
import { SmartPointsBadge }                   from '../../components/SmartPointsBadge';

const REPORT_POINTS = 5; // points per successful report

interface ReportType {
  cause: ObstacleCause;
  icon:  string;
  color: string;
  tKey:  string;
}

const REPORT_TYPES: ReportType[] = [
  { cause: 'ILLEGAL_PARKING', icon: 'car-off',            color: '#E53935', tKey: 'report.illegal_parking' },
  { cause: 'BLOCKED_LANE',    icon: 'road-variant',       color: '#FB8C00', tKey: 'report.blocked_lane'    },
  { cause: 'PARKING_SEARCH',  icon: 'magnify',            color: '#8E24AA', tKey: 'report.parking_search'  },
  { cause: 'PICKUP_DROPOFF',  icon: 'account-arrow-right', color: '#00897B', tKey: 'report.pickup_dropoff'  },
  { cause: 'HEAVY_FLOW',      icon: 'car-multiple',       color: '#D84315', tKey: 'report.heavy_flow'      },
  { cause: 'ACCIDENT',        icon: 'car-emergency',      color: '#B71C1C', tKey: 'report.accident'        },
  { cause: 'ROAD_WORK',       icon: 'shovel',             color: '#F57F17', tKey: 'report.road_work'       },
];

export default function ReportScreen() {
  const { colors }    = useTheme();
  const { t, isRTL }  = useTranslation();
  const { addReport } = useTrafficStore();
  // FIX #9: shared points store
  const { addPoints } = useUserStore();

  const [submitting, setSubmitting]         = useState<ObstacleCause | null>(null);
  const [lastSubmitted, setLastSubmitted]   = useState<ObstacleCause | null>(null);
  const [earnedThisSession, setEarned]      = useState(0);

  const handleReport = async (type: ReportType) => {
    if (submitting) return;
    setSubmitting(type.cause);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      let coords = { lat: 31.9539, lng: 35.9106 };
      if (status === 'granted') {
        const loc = await Location.getCurrentPositionAsync({});
        coords = { lat: loc.coords.latitude, lng: loc.coords.longitude };
      }
      const report = await submitObstacleReport(type.cause, coords);
      addReport(report);

      // FIX #9: award points immediately — visible in points.tsx
      addPoints(REPORT_POINTS);
      setEarned(prev => prev + REPORT_POINTS);
      setLastSubmitted(type.cause);
      setTimeout(() => setLastSubmitted(null), 3500);
    } finally {
      setSubmitting(null);
    }
  };

  const ss = styles(colors, isRTL);

  return (
    <SafeAreaView style={ss.container}>
      <ScrollView contentContainerStyle={ss.scroll} showsVerticalScrollIndicator={false}>

        <Text style={ss.title}>{t('report.title')}</Text>

        {/* Anonymous notice */}
        <View style={ss.anonBanner}>
          <MaterialCommunityIcons name="shield-check" size={18} color="#1B5E20" />
          <Text style={ss.anonText}>{t('report.anonymous_note')}</Text>
        </View>

        {/* Points feedback */}
        {lastSubmitted && (
          <View style={ss.successBanner}>
            <MaterialCommunityIcons name="check-circle" size={18} color="#2E7D32" />
            <View style={{ flex: 1 }}>
              <Text style={ss.successTitle}>{t('report.thanks')}</Text>
              <Text style={ss.successSub}>
                {t('report.points_reward', { points: REPORT_POINTS })}
              </Text>
            </View>
            <SmartPointsBadge points={earnedThisSession} animate size="sm" />
          </View>
        )}

        {/* Report grid */}
        <View style={ss.grid}>
          {REPORT_TYPES.map((type) => {
            const isLoading  = submitting === type.cause;
            const isSuccess  = lastSubmitted === type.cause;
            return (
              <TouchableOpacity
                key={type.cause}
                style={[
                  ss.reportBtn,
                  { borderColor: type.color },
                  isSuccess && { backgroundColor: type.color + '18' },
                ]}
                onPress={() => handleReport(type)}
                disabled={submitting !== null}
                activeOpacity={0.75}
              >
                {isLoading
                  ? <ActivityIndicator color={type.color} size="small" />
                  : isSuccess
                    ? <MaterialCommunityIcons name="check-circle" size={32} color={type.color} />
                    : <MaterialCommunityIcons name={type.icon as any} size={32} color={type.color} />
                }
                <Text style={[ss.reportLabel, { color: type.color }]}>
                  {t(type.tKey as any)}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Points earned this session */}
        {earnedThisSession > 0 && (
          <View style={ss.sessionEarned}>
            <MaterialCommunityIcons name="star-circle" size={18} color="#F9A825" />
            <Text style={ss.sessionEarnedText}>
              {`+${earnedThisSession} `}{t('common.points_earned')}
            </Text>
          </View>
        )}

      </ScrollView>
    </SafeAreaView>
  );
}

const styles = (c: ReturnType<typeof useTheme>['colors'], isRTL: boolean) =>
  StyleSheet.create({
    container:    { flex: 1, backgroundColor: c.background },
    scroll:       { padding: 16, paddingBottom: 40 },
    title: {
      fontSize: 22, fontWeight: '700', color: c.text,
      textAlign: isRTL ? 'right' : 'left', marginBottom: 12, marginTop: 8,
    },
    anonBanner: {
      flexDirection: isRTL ? 'row-reverse' : 'row',
      backgroundColor: '#E8F5E9', borderRadius: 10,
      padding: 12, gap: 8, marginBottom: 16, alignItems: 'center',
    },
    anonText: { color: '#2E7D32', fontSize: 13, flex: 1, textAlign: isRTL ? 'right' : 'left' },
    successBanner: {
      flexDirection: isRTL ? 'row-reverse' : 'row',
      backgroundColor: '#F1F8E9', borderRadius: 10,
      padding: 12, gap: 10, marginBottom: 12, alignItems: 'center',
    },
    successTitle: { fontSize: 14, fontWeight: '700', color: '#388E3C' },
    successSub:   { fontSize: 12, color: '#558B2F', marginTop: 2 },
    grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
    reportBtn: {
      backgroundColor: c.surface, borderRadius: 14, borderWidth: 1.5,
      padding: 18, width: '47%', alignItems: 'center', gap: 10, elevation: 2,
    },
    reportLabel: { fontSize: 12, fontWeight: '700', textAlign: 'center' },
    sessionEarned: {
      flexDirection: isRTL ? 'row-reverse' : 'row',
      alignItems: 'center', gap: 6,
      backgroundColor: '#FFF8E1', borderRadius: 12,
      padding: 12, marginTop: 16, justifyContent: 'center',
    },
    sessionEarnedText: { fontSize: 15, fontWeight: '700', color: '#E65100' },
  });