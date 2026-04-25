// ============================================================
// SmartPath — app/parking.tsx
// Parking flow screen:
//   • Signal you're leaving → nearby drivers benefit
//   • See available spots around you
//   • Fully anonymous, expires in 15 min
// ============================================================

import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, SafeAreaView,
  ScrollView, ActivityIndicator, Animated,
} from 'react-native';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import * as Location from 'expo-location';
import { useTheme, useTranslation }           from '../../services/i18n';
import { useTrafficStore, useUserStore }       from '../../services/store';
import { submitParkingSignal }                 from '../../services/logic/trafficService';
import { ParkingSignal }                       from '../../constants/types';
import { APP_CONFIG }                          from '../../constants';
import { SmartPointsBadge }                    from '../../components/SmartPointsBadge';

const PARKING_POINTS = 10;

export default function ParkingScreen() {
  const { colors }    = useTheme();
  const { t, isRTL }  = useTranslation();
  const { parkingSignals, addParking, removeExpired } = useTrafficStore();
  // FIX #8: addPoints from the shared userStore
  const { addPoints } = useUserStore();

  const [submitting,   setSubmitting]   = useState(false);
  const [mySignal,     setMySignal]     = useState<ParkingSignal | null>(null);
  const [countdown,    setCountdown]    = useState(0);
  const [earnedPoints, setEarnedPoints] = useState(0);
  const pulse = useRef(new Animated.Value(1)).current;

  // Countdown
  useEffect(() => {
    if (!mySignal) return;
    setCountdown(Math.round((mySignal.expiresAt - Date.now()) / 1000));
    const iv = setInterval(() => {
      const left = Math.max(0, mySignal.expiresAt - Date.now());
      setCountdown(Math.round(left / 1000));
      if (left === 0) { setMySignal(null); clearInterval(iv); }
    }, 1000);
    return () => clearInterval(iv);
  }, [mySignal]);

  // Pulse animation
  useEffect(() => {
    if (!mySignal) return;
    const anim = Animated.loop(Animated.sequence([
      Animated.timing(pulse, { toValue: 1.07, duration: 900, useNativeDriver: true }),
      Animated.timing(pulse, { toValue: 1,    duration: 900, useNativeDriver: true }),
    ]));
    anim.start();
    return () => anim.stop();
  }, [mySignal]);

  // Cleanup expired
  useEffect(() => {
    const iv = setInterval(removeExpired, 60_000);
    return () => clearInterval(iv);
  }, []);

  const handleSignal = useCallback(async (type: 'LEAVING_SOON' | 'SPOT_FREE') => {
    setSubmitting(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      let coords = APP_CONFIG.defaultCenter;
      if (status === 'granted') {
        const loc = await Location.getCurrentPositionAsync({});
        coords = { lat: loc.coords.latitude, lng: loc.coords.longitude };
      }
      const { signal } = await submitParkingSignal(coords, type);
      addParking(signal);
      setMySignal(signal);
      // FIX #8: award points + reflect in points.tsx immediately
      addPoints(PARKING_POINTS);
      setEarnedPoints(PARKING_POINTS);
    } finally {
      setSubmitting(false);
    }
  }, [addPoints, addParking]);

  const formatCountdown = (s: number) =>
    `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

  const nearbyFree    = parkingSignals.filter(p => p.signalType === 'SPOT_FREE').length;
  const nearbyLeaving = parkingSignals.filter(p => p.signalType === 'LEAVING_SOON').length;
  const ss = styles(colors, isRTL);

  return (
    <SafeAreaView style={ss.container}>
      <ScrollView contentContainerStyle={ss.scroll} showsVerticalScrollIndicator={false}>

        {/* Header */}
        <View style={ss.header}>
          <MaterialCommunityIcons name="parking" size={28} color={colors.primary} />
          <Text style={ss.title}>{t('parking.title')}</Text>
        </View>

        {/* Anonymous notice */}
        <View style={ss.anonBanner}>
          <MaterialCommunityIcons name="shield-check-outline" size={16} color="#1B5E20" />
          <Text style={ss.anonText}>{t('parking.anon_note')}</Text>
        </View>

        {/* Active signal */}
        {mySignal ? (
          <Animated.View style={[ss.activeCard, { transform: [{ scale: pulse }] }]}>
            <MaterialCommunityIcons name="broadcast" size={32} color="#2E7D32" />
            <Text style={ss.activeTitle}>{t('parking.signal_active')}</Text>
            <Text style={ss.activeType}>
              {mySignal.signalType === 'LEAVING_SOON'
                ? t('parking.signal_type_leaving')
                : t('parking.signal_type_free')}
            </Text>
            <Text style={ss.countdown}>{formatCountdown(countdown)}</Text>
            <Text style={ss.countdownSub}>{t('parking.countdown_label')}</Text>
            {earnedPoints > 0 && <SmartPointsBadge points={earnedPoints} animate size="sm" />}
            <TouchableOpacity style={ss.cancelBtn} onPress={() => setMySignal(null)}>
              <Text style={ss.cancelBtnText}>{t('parking.cancel_signal')}</Text>
            </TouchableOpacity>
          </Animated.View>
        ) : (
          <View style={ss.buttonsGrid}>
            {/* Leaving Soon */}
            <TouchableOpacity
              style={[ss.signalBtn, { borderColor: '#FB8C00' }]}
              onPress={() => handleSignal('LEAVING_SOON')}
              disabled={submitting}
            >
              {submitting
                ? <ActivityIndicator color="#FB8C00" />
                : <MaterialCommunityIcons name="car-arrow-right" size={36} color="#FB8C00" />
              }
              <Text style={[ss.signalLabel, { color: '#FB8C00' }]}>{t('parking.leaving_soon')}</Text>
              <Text style={ss.signalSub}>{t('parking.notify_nearby')}</Text>
              <View style={ss.ptsBubble}>
                <MaterialCommunityIcons name="star" size={12} color="#F9A825" />
                <Text style={ss.ptsBubbleText}>
                  {t('parking.points_reward', { points: PARKING_POINTS })}
                </Text>
              </View>
            </TouchableOpacity>

            {/* Spot Free */}
            <TouchableOpacity
              style={[ss.signalBtn, { borderColor: '#43A047' }]}
              onPress={() => handleSignal('SPOT_FREE')}
              disabled={submitting}
            >
              {submitting
                ? <ActivityIndicator color="#43A047" />
                : <MaterialCommunityIcons name="parking" size={36} color="#43A047" />
              }
              <Text style={[ss.signalLabel, { color: '#43A047' }]}>{t('parking.spot_free')}</Text>
              <Text style={ss.signalSub}>{t('parking.notify_nearby')}</Text>
              <View style={ss.ptsBubble}>
                <MaterialCommunityIcons name="star" size={12} color="#F9A825" />
                <Text style={ss.ptsBubbleText}>
                  {t('parking.points_reward', { points: PARKING_POINTS })}
                </Text>
              </View>
            </TouchableOpacity>
          </View>
        )}

        {/* Stats */}
        <View style={ss.statsRow}>
          {[
            { num: nearbyFree,    color: '#43A047', label: t('parking.nearby_signal_free')    },
            { num: nearbyLeaving, color: '#FB8C00', label: t('parking.nearby_signal_leaving') },
            { num: Math.round(APP_CONFIG.parkingExpiryMs / 60000), color: colors.primary, label: t('common.minutes') },
          ].map((item, i) => (
            <View key={i} style={ss.statCard}>
              <Text style={[ss.statNum, { color: item.color }]}>{item.num}</Text>
              <Text style={ss.statLabel}>{item.label}</Text>
            </View>
          ))}
        </View>

        {/* Nearby list */}
        {parkingSignals.length > 0 && (
          <View style={ss.nearbySection}>
            <Text style={ss.sectionTitle}>{t('parking.nearby_signals')}</Text>
            {parkingSignals.map((sig) => {
              const minLeft = Math.ceil(Math.max(0, sig.expiresAt - Date.now()) / 60_000);
              const isLeaving = sig.signalType === 'LEAVING_SOON';
              return (
                <View key={sig.id} style={ss.nearbyRow}>
                  <MaterialCommunityIcons
                    name={isLeaving ? 'car-arrow-right' : 'parking'}
                    size={20} color={isLeaving ? '#FB8C00' : '#43A047'}
                  />
                  <View style={{ flex: 1, marginHorizontal: 10 }}>
                    <Text style={ss.nearbyType}>
                      {isLeaving ? t('parking.nearby_signal_leaving') : t('parking.nearby_signal_free')}
                    </Text>
                    <Text style={ss.nearbyDist}>
                      {t('parking.approx_distance', { m: sig.radiusM })}
                    </Text>
                  </View>
                  <View style={ss.expiryPill}>
                    <MaterialCommunityIcons name="timer" size={12} color={colors.textMuted} />
                    <Text style={ss.expiryText}>
                      {t('parking.expires_min', { min: minLeft })}
                    </Text>
                  </View>
                </View>
              );
            })}
          </View>
        )}

        {/* How it works */}
        <View style={ss.howCard}>
          <Text style={ss.sectionTitle}>{t('parking.how_it_works')}</Text>
          {([
            ['hand-pointing-up',    'how_step_1'],
            ['broadcast',           'how_step_2'],
            ['car-arrow-left',      'how_step_3'],
            ['star-circle-outline', 'how_step_4'],
          ] as [string, string][]).map(([icon, key]) => (
            <View key={key} style={[ss.howRow, { marginBottom: 10 }]}>
              <MaterialCommunityIcons name={icon as any} size={20} color={colors.primary} />
              <Text style={ss.howText}>
                {t(`parking.${key}` as any,
                  key === 'how_step_4' ? { points: PARKING_POINTS } : undefined)}
              </Text>
            </View>
          ))}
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
    anonBanner: {
      flexDirection: isRTL ? 'row-reverse' : 'row',
      backgroundColor: '#E8F5E9', borderRadius: 10,
      padding: 12, gap: 8, marginBottom: 20, alignItems: 'center',
    },
    anonText:     { color: '#2E7D32', fontSize: 13, flex: 1, textAlign: isRTL ? 'right' : 'left' },
    activeCard: {
      backgroundColor: '#E8F5E9', borderRadius: 20, padding: 28,
      alignItems: 'center', gap: 8, marginBottom: 20,
      borderWidth: 2, borderColor: '#4CAF50',
    },
    activeTitle:  { fontSize: 20, fontWeight: '800', color: '#1B5E20' },
    activeType:   { fontSize: 14, color: '#388E3C', fontWeight: '600' },
    countdown:    { fontSize: 48, fontWeight: '800', color: '#1B5E20', letterSpacing: 2 },
    countdownSub: { fontSize: 12, color: '#66BB6A' },
    cancelBtn: {
      marginTop: 8, paddingVertical: 10, paddingHorizontal: 24,
      borderRadius: 20, borderWidth: 1.5, borderColor: '#E53935',
    },
    cancelBtnText: { color: '#E53935', fontWeight: '700', fontSize: 14 },
    buttonsGrid:  { flexDirection: 'row', gap: 12, marginBottom: 20 },
    signalBtn: {
      flex: 1, backgroundColor: c.surface, borderRadius: 16, borderWidth: 2,
      padding: 20, alignItems: 'center', gap: 8, elevation: 3,
    },
    signalLabel:  { fontSize: 15, fontWeight: '800', textAlign: 'center' },
    signalSub:    { fontSize: 11, color: c.textMuted, textAlign: 'center' },
    ptsBubble: {
      flexDirection: 'row', alignItems: 'center', gap: 3,
      backgroundColor: '#FFF8E1', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 12,
    },
    ptsBubbleText: { fontSize: 12, color: '#E65100', fontWeight: '700' },
    statsRow:     { flexDirection: 'row', gap: 10, marginBottom: 20 },
    statCard: {
      flex: 1, backgroundColor: c.surface, borderRadius: 12,
      padding: 14, alignItems: 'center', elevation: 2,
    },
    statNum:      { fontSize: 28, fontWeight: '800' },
    statLabel:    { fontSize: 11, color: c.textMuted, textAlign: 'center', marginTop: 4 },
    nearbySection: { marginBottom: 20 },
    sectionTitle: {
      fontSize: 15, fontWeight: '700', color: c.text,
      marginBottom: 12, textAlign: isRTL ? 'right' : 'left',
    },
    nearbyRow: {
      flexDirection: isRTL ? 'row-reverse' : 'row', alignItems: 'center',
      backgroundColor: c.surface, borderRadius: 12, padding: 12, marginBottom: 8,
    },
    nearbyType:   { fontSize: 14, fontWeight: '600', color: c.text },
    nearbyDist:   { fontSize: 12, color: c.textSecondary, marginTop: 2 },
    expiryPill: {
      flexDirection: 'row', alignItems: 'center', gap: 3,
      backgroundColor: c.surfaceAlt, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 12,
    },
    expiryText:   { fontSize: 11, color: c.textMuted },
    howCard: {
      backgroundColor: c.surface, borderRadius: 16, padding: 16,
    },
    howRow: {
      flexDirection: isRTL ? 'row-reverse' : 'row', alignItems: 'flex-start', gap: 10,
    },
    howText: {
      fontSize: 13, color: c.textSecondary, flex: 1, lineHeight: 20,
      textAlign: isRTL ? 'right' : 'left',
    },
  });