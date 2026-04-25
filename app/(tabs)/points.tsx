// ============================================================
// SmartPath — app/points.tsx
// Smart Points dashboard:
//   • Total points + animated display
//   • Driving behavior score with breakdown
//   • How to earn more points
//   • CO2 impact summary
// ============================================================

import React, { useEffect, useRef, useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView,
  SafeAreaView, Animated,
} from 'react-native';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { useTheme, useTranslation } from '../../services/i18n';
import { useUserStore }             from '../../services/store';
import { getMockDrivingScore }      from '../../services/logic/departureService';
import { DrivingScore }             from '../../constants/types';
import { SmartPointsBadge }         from '../../components/SmartPointsBadge';

// ─── Animated progress bar ───────────────────────────────────
const ProgressBar = ({ value, color }: { value: number; color: string }) => {
  const width = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(width, {
      toValue: value / 100, duration: 800, useNativeDriver: false,
    }).start();
  }, [value]);
  return (
    <View style={{ height: 8, backgroundColor: '#eee', borderRadius: 4, overflow: 'hidden' }}>
      <Animated.View style={{
        height: 8, borderRadius: 4, backgroundColor: color,
        width: width.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] }),
      }} />
    </View>
  );
};

// ─── Score ring ───────────────────────────────────────────────
const ScoreRing = ({ score, color, size = 80 }: { score: number; color: string; size?: number }) => {
  const opacity = useRef(new Animated.Value(0.3)).current;
  useEffect(() => {
    Animated.timing(opacity, { toValue: 1, duration: 1000, useNativeDriver: true }).start();
  }, []);
  return (
    <Animated.View style={{
      width: size, height: size, borderRadius: size / 2,
      borderWidth: 6, borderColor: color, opacity,
      justifyContent: 'center', alignItems: 'center',
    }}>
      <Text style={{ fontSize: size * 0.25, fontWeight: '800', color }}>{score}</Text>
    </Animated.View>
  );
};

export default function PointsScreen() {
  const { colors }         = useTheme();
  const { t, isRTL }       = useTranslation();
  // FIX #7: read from live Zustand store (persisted)
  const { profile, guestPoints, guestTrips, guestCo2 } = useUserStore();

  const totalPoints  = profile?.smartPoints  ?? guestPoints;
  const co2Saved     = profile?.co2SavedKg   ?? guestCo2;
  const totalTrips   = profile?.totalTrips   ?? guestTrips;
  const drivingScore = profile?.drivingScore ?? 0;

  const [dScore, setDScore] = useState<DrivingScore | null>(null);
  useEffect(() => { setDScore(getMockDrivingScore()); }, []);

  const ringColor = (s: number) =>
    s >= 80 ? colors.success : s >= 60 ? colors.warning : colors.danger;

  const ss = styles(colors, isRTL);

  return (
    <SafeAreaView style={ss.container}>
      <ScrollView contentContainerStyle={ss.scroll} showsVerticalScrollIndicator={false}>

        {/* Header */}
        <View style={ss.header}>
          <MaterialCommunityIcons name="star-circle" size={28} color="#F9A825" />
          <Text style={ss.title}>{t('points.title')}</Text>
        </View>

        {/* Main points card — re-renders when store updates */}
        <View style={ss.mainCard}>
          <SmartPointsBadge points={totalPoints} variant="card" size="lg" animate />
        </View>

        {/* Stats strip */}
        <View style={ss.statsStrip}>
          <View style={ss.stripItem}>
            <MaterialCommunityIcons name="routes" size={22} color={colors.primary} />
            <Text style={ss.stripNum}>{totalTrips}</Text>
            <Text style={ss.stripLabel}>{t('points.trips')}</Text>
          </View>
          <View style={ss.stripDivider} />
          <View style={ss.stripItem}>
            <MaterialCommunityIcons name="leaf" size={22} color="#43A047" />
            <Text style={[ss.stripNum, { color: '#43A047' }]}>{co2Saved.toFixed(1)}</Text>
            <Text style={ss.stripLabel}>{t('points.co2_saved')}</Text>
          </View>
          <View style={ss.stripDivider} />
          <View style={ss.stripItem}>
            <MaterialCommunityIcons name="steering" size={22} color="#7B1FA2" />
            <Text style={[ss.stripNum, { color: '#7B1FA2' }]}>
              {dScore?.overallScore ?? drivingScore}
            </Text>
            <Text style={ss.stripLabel}>{t('points.driving_score')}</Text>
          </View>
        </View>

        {/* Driving score card */}
        {dScore && (
          <View style={ss.card}>
            <Text style={ss.cardTitle}>{t('points.last_session')}</Text>
            <View style={[ss.row, { marginBottom: 16 }]}>
              <ScoreRing
                score={dScore.overallScore}
                color={ringColor(dScore.overallScore)}
              />
              <View style={{ flex: 1, marginHorizontal: 16 }}>
                <Text style={ss.sessionInfo}>
                  {t('points.session_info', {
                    km:  dScore.distanceKm.toFixed(1),
                    min: dScore.durationMin,
                  })}
                </Text>
                <Text style={ss.sessionDate}>{dScore.date}</Text>
                <View style={ss.earnedRow}>
                  <MaterialCommunityIcons name="star" size={16} color="#F9A825" />
                  <Text style={ss.earnedText}>
                    +{dScore.smartPointsEarned} {t('common.points_earned')}
                  </Text>
                </View>
              </View>
            </View>

            {/* Component bars — all labels from t() */}
            {([
              ['smooth_accel',     dScore.components.smoothAccel,     '#1565C0'],
              ['smooth_brake',     dScore.components.smoothBraking,   '#7B1FA2'],
              ['lane_keeping',     dScore.components.laneKeeping,     '#00897B'],
              ['speed_compliance', dScore.components.speedCompliance, '#E65100'],
              ['no_phone',         dScore.components.noPhoneUsage,    '#43A047'],
            ] as [string, number, string][]).map(([key, val, color]) => (
              <View key={key} style={{ marginBottom: 10 }}>
                <View style={ss.barHeader}>
                  <Text style={ss.barLabel}>{t(`points.${key}`)}</Text>
                  <Text style={[ss.barVal, { color }]}>{val}</Text>
                </View>
                <ProgressBar value={val} color={color} />
              </View>
            ))}
          </View>
        )}

        {/* How to earn */}
        <View style={ss.card}>
          <Text style={ss.cardTitle}>{t('points.how_to_earn')}</Text>
          {([
            ['clock-fast',         'earn_offpeak',  40, '#1565C0'],
            ['parking',            'earn_parking',  10, '#43A047'],
            ['steering',           'earn_driving',  30, '#7B1FA2'],
            ['alert-circle',       'earn_report',    5, '#FB8C00'],
            ['leaf',               'earn_eco',      20, '#2E7D32'],
          ] as [string, string, number, string][]).map(([icon, key, pts, color]) => (
            <View key={key} style={[ss.row, { marginBottom: 10 }]}>
              <View style={[ss.earnIcon, { backgroundColor: color + '18' }]}>
                <MaterialCommunityIcons name={icon as any} size={18} color={color} />
              </View>
              <Text style={ss.earnDesc}>{t(`points.${key}`)}</Text>
              <View style={ss.ptsPill}>
                <MaterialCommunityIcons name="star" size={12} color="#F9A825" />
                <Text style={ss.ptsPillText}>+{pts}</Text>
              </View>
            </View>
          ))}
        </View>

        {/* Eco impact */}
        <View style={ss.ecoCard}>
          <MaterialCommunityIcons name="earth" size={28} color="#1B5E20" />
          <Text style={ss.ecoTitle}>{t('points.eco_impact')}</Text>
          <Text style={ss.ecoDesc}>
            {t('points.eco_desc', { co2: co2Saved.toFixed(1) })}
            {co2Saved > 0 && (
              '\n' + t('points.trees_equiv', { n: Math.max(1, Math.round(co2Saved / 21)) })
            )}
          </Text>
        </View>

      </ScrollView>
    </SafeAreaView>
  );
}

const styles = (c: ReturnType<typeof useTheme>['colors'], isRTL: boolean) =>
  StyleSheet.create({
    container:    { flex: 1, backgroundColor: c.background },
    scroll:       { padding: 16, paddingBottom: 40 },
    header: {
      flexDirection: isRTL ? 'row-reverse' : 'row',
      alignItems: 'center', gap: 10, marginBottom: 16, marginTop: 8,
    },
    title:        { fontSize: 22, fontWeight: '700', color: c.text },
    mainCard: {
      backgroundColor: c.surface, borderRadius: 20,
      padding: 24, alignItems: 'center', marginBottom: 16, elevation: 3,
    },
    statsStrip: {
      backgroundColor: c.surface, borderRadius: 16,
      flexDirection: 'row', marginBottom: 16, elevation: 2,
    },
    stripItem:    { flex: 1, alignItems: 'center', padding: 16, gap: 4 },
    stripDivider: { width: 1, backgroundColor: c.border, marginVertical: 12 },
    stripNum:     { fontSize: 22, fontWeight: '800', color: c.primary },
    stripLabel:   { fontSize: 11, color: c.textMuted, textAlign: 'center' },
    card: {
      backgroundColor: c.surface, borderRadius: 16,
      padding: 18, marginBottom: 16, elevation: 2,
    },
    cardTitle:    { fontSize: 16, fontWeight: '700', color: c.text, marginBottom: 14, textAlign: isRTL ? 'right' : 'left' },
    row:          { flexDirection: isRTL ? 'row-reverse' : 'row', alignItems: 'center' },
    sessionInfo:  { fontSize: 14, fontWeight: '600', color: c.text },
    sessionDate:  { fontSize: 12, color: c.textMuted, marginTop: 2 },
    earnedRow: {
      flexDirection: isRTL ? 'row-reverse' : 'row', alignItems: 'center', gap: 4, marginTop: 8,
    },
    earnedText:   { fontSize: 14, color: '#F57F17', fontWeight: '700' },
    barHeader: {
      flexDirection: isRTL ? 'row-reverse' : 'row',
      justifyContent: 'space-between', marginBottom: 4,
    },
    barLabel:     { fontSize: 12, color: c.textSecondary },
    barVal:       { fontSize: 12, fontWeight: '700' },
    earnIcon: { width: 36, height: 36, borderRadius: 10, justifyContent: 'center', alignItems: 'center' },
    earnDesc: { flex: 1, fontSize: 13, color: c.textSecondary, textAlign: isRTL ? 'right' : 'left', marginHorizontal: 10 },
    ptsPill: {
      flexDirection: 'row', alignItems: 'center', gap: 3,
      backgroundColor: '#FFF8E1', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 12,
    },
    ptsPillText:  { fontSize: 12, color: '#E65100', fontWeight: '700' },
    ecoCard: {
      backgroundColor: '#E8F5E9', borderRadius: 16,
      padding: 20, alignItems: 'center', gap: 8,
    },
    ecoTitle:     { fontSize: 16, fontWeight: '700', color: '#1B5E20' },
    ecoDesc:      { fontSize: 14, color: '#2E7D32', textAlign: 'center', lineHeight: 22 },
  });