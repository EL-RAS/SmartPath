// ============================================================
// SmartPath — app/route-compare.tsx
// Full transport comparison screen
// Origin/destination input → calculate → ranked cards
// Sort by: Time / Cost / Comfort / Eco / Smart Score
// ============================================================

import React, { useState, useCallback } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  TextInput, SafeAreaView, ActivityIndicator, Alert,
} from 'react-native';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import * as Location from 'expo-location';

import { useTheme, useTranslation } from '../../services/i18n';
import { useRouteStore, useSettingsStore } from '../../services/store';
import { calculateAllRoutes } from '../../services/logic/routeService';
import { RouteCard } from '../../components/RouteCard';
import { TransportIcon } from '../../components/TransportIcon';
import { RouteOption, GeoAddress, TransportModeKey } from '../../constants/types';

// ─── Common Amman locations ───────────────────
const QUICK_LOCATIONS: GeoAddress[] = [
  { label: '4th Circle',       labelAr: 'الدوار الرابع',    coords: { lat: 31.9634, lng: 35.8724 } },
  { label: 'Downtown',         labelAr: 'وسط البلد',        coords: { lat: 31.9539, lng: 35.9106 } },
  { label: 'Gardens',          labelAr: 'الجاردنز',         coords: { lat: 31.9660, lng: 35.8600 } },
  { label: 'Shmeisani',        labelAr: 'الشميساني',        coords: { lat: 31.9797, lng: 35.8996 } },
  { label: 'QAIA Airport',     labelAr: 'مطار الملكة علياء', coords: { lat: 31.7227, lng: 35.9933 } },
  { label: 'University of Jordan', labelAr: 'الجامعة الأردنية', coords: { lat: 31.9862, lng: 35.8744 } },
];

// Mapping sort keys to translation keys
const SORT_OPTIONS = [
  { key: 'SMART' as const,   tKey: 'routeCompare.sort_label', icon: 'star' },
  { key: 'TIME' as const,    tKey: 'routeCompare.duration',   icon: 'clock-outline' },
  { key: 'COST' as const,    tKey: 'routeCompare.cost',       icon: 'cash' },
  { key: 'COMFORT' as const, tKey: 'routeCompare.comfort',    icon: 'seat' },
  { key: 'ECO' as const,     tKey: 'routeCompare.eco',        icon: 'leaf' },
];

export default function RouteCompareScreen() {
  const { colors } = useTheme();
  const { t, isRTL } = useTranslation();
  const preferences = useSettingsStore((s) => s.preferences);

  const {
    origin, destination, isLoading,
    setOrigin, setDestination,
    setRoutes, setLoading, selectedId,
    selectRoute, getSortedRoutes, sortBy, setSortBy,
  } = useRouteStore();

  const [showOriginPicker, setShowOriginPicker] = useState(false);
  const [showDestPicker, setShowDestPicker] = useState(false);
  const [originQuery, setOriginQuery] = useState('');
  const [destQuery, setDestQuery] = useState('');
  const [activeFilters, setActiveFilters] = useState<Set<TransportModeKey>>(new Set());

  const sortedRoutes = getSortedRoutes();

  const useMyLocation = useCallback(async () => {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== 'granted') return;
    const loc = await Location.getCurrentPositionAsync({});
    setOrigin({
      label: 'Current Location',
      labelAr: 'موقعي الحالي',
      coords: { lat: loc.coords.latitude, lng: loc.coords.longitude },
    });
    setShowOriginPicker(false);
  }, []);

  const handleCalculate = useCallback(async () => {
    if (!origin || !destination) {
      Alert.alert('', t('routeCompare.no_results'));
      return;
    }
    setLoading(true);
    try {
      const results = await calculateAllRoutes(origin, destination, preferences);
      setRoutes(results);
    } finally {
      setLoading(false);
    }
  }, [origin, destination, preferences, t]);

  const toggleFilter = (key: TransportModeKey) => {
    setActiveFilters(prev => {
      const next = new Set(prev);
      next.has(key) ? next.delete(key) : next.add(key);
      return next;
    });
  };

  const visibleRoutes = activeFilters.size === 0
    ? sortedRoutes
    : sortedRoutes.filter(r => activeFilters.has(r.mode));

  const s = styles(colors, isRTL);

  return (
    <SafeAreaView style={s.container}>
      <ScrollView contentContainerStyle={s.scroll} keyboardShouldPersistTaps="handled">

        <Text style={s.title}>{t('routeCompare.title')}</Text>

        {/* ── Inputs ── */}
        <View style={s.inputsCard}>
          <TouchableOpacity
            style={s.inputRow}
            onPress={() => { setShowOriginPicker(true); setShowDestPicker(false); }}
          >
            <MaterialCommunityIcons name="circle-outline" size={16} color={colors.success} />
            <Text style={[s.inputText, !origin && { color: colors.textMuted }]} numberOfLines={1}>
              {origin ? (isRTL ? origin.labelAr : origin.label) : t('routeCompare.select_origin')}
            </Text>
            <TouchableOpacity onPress={useMyLocation} style={s.gpsBtn}>
              <MaterialCommunityIcons name="crosshairs-gps" size={16} color={colors.primary} />
            </TouchableOpacity>
          </TouchableOpacity>

          <View style={s.inputDivider} />

          <TouchableOpacity
            style={s.inputRow}
            onPress={() => { setShowDestPicker(true); setShowOriginPicker(false); }}
          >
            <MaterialCommunityIcons name="map-marker" size={16} color={colors.danger} />
            <Text style={[s.inputText, !destination && { color: colors.textMuted }]} numberOfLines={1}>
              {destination ? (isRTL ? destination.labelAr : destination.label) : t('routeCompare.select_dest')}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={s.swapBtn}
            onPress={() => { setOrigin(destination); setDestination(origin); }}
          >
            <MaterialCommunityIcons name="swap-vertical" size={18} color={colors.primary} />
          </TouchableOpacity>
        </View>

        {/* ── Picker ── */}
        {(showOriginPicker || showDestPicker) && (
          <View style={s.picker}>
            <TextInput
              style={s.searchInput}
              placeholder={t('routeCompare.search_placeholder')}
              placeholderTextColor={colors.textMuted}
              value={showOriginPicker ? originQuery : destQuery}
              onChangeText={showOriginPicker ? setOriginQuery : setDestQuery}
              textAlign={isRTL ? 'right' : 'left'}
            />
            {QUICK_LOCATIONS.map((loc) => (
              <TouchableOpacity
                key={loc.labelAr}
                style={s.pickerItem}
                onPress={() => {
                  if (showOriginPicker) { setOrigin(loc); setShowOriginPicker(false); }
                  else { setDestination(loc); setShowDestPicker(false); }
                }}
              >
                <MaterialCommunityIcons name="map-marker-outline" size={16} color={colors.textSecondary} />
                <Text style={s.pickerItemText}>{isRTL ? loc.labelAr : loc.label}</Text>
              </TouchableOpacity>
            ))}
          </View>
        )}

        <TouchableOpacity
          style={[s.calcBtn, isLoading && { opacity: 0.7 }]}
          onPress={handleCalculate}
          disabled={isLoading}
        >
          {isLoading
            ? <ActivityIndicator color="#fff" />
            : <>
                <MaterialCommunityIcons name="routes" size={20} color="#fff" />
                <Text style={s.calcBtnText}>{t('routeCompare.calculate')}</Text>
              </>
          }
        </TouchableOpacity>

        {sortedRoutes.length > 0 && (
          <>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.sortBar}>
              {SORT_OPTIONS.map((opt) => (
                <TouchableOpacity
                  key={opt.key}
                  style={[s.sortTab, sortBy === opt.key && s.sortTabActive]}
                  onPress={() => setSortBy(opt.key)}
                >
                  <MaterialCommunityIcons
                    name={opt.icon as any}
                    size={14}
                    color={sortBy === opt.key ? '#fff' : colors.textSecondary}
                  />
                  <Text style={[s.sortTabText, sortBy === opt.key && { color: '#fff' }]}>
                    {t(opt.tKey as any)}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.filterBar}>
              {sortedRoutes.map(r => r.mode).filter((v, i, a) => a.indexOf(v) === i).map((mode) => (
                <TouchableOpacity
                  key={mode}
                  style={[s.filterChip, activeFilters.has(mode) && s.filterChipActive]}
                  onPress={() => toggleFilter(mode)}
                >
                  <TransportIcon mode={mode} size="sm" selected={activeFilters.has(mode)} />
                </TouchableOpacity>
              ))}
            </ScrollView>

            <ComparisonSummary routes={sortedRoutes} colors={colors} isRTL={isRTL} t={t} />

            {visibleRoutes.map((route) => (
              <RouteCard
                key={route.id}
                route={route}
                isSelected={selectedId === route.id}
                onSelect={() => selectRoute(route.id)}
              />
            ))}
          </>
        )}

        {!isLoading && sortedRoutes.length === 0 && (
          <View style={s.emptyState}>
            <MaterialCommunityIcons name="map-search" size={56} color={colors.textMuted} />
            <Text style={s.emptyText}>{t('routeCompare.no_results')}</Text>
          </View>
        )}

      </ScrollView>
    </SafeAreaView>
  );
}

const ComparisonSummary = ({
  routes, colors, isRTL, t
}: { routes: RouteOption[]; colors: any; isRTL: boolean; t: any }) => {
  if (routes.length === 0) return null;
  const fastest = routes.reduce((a, b) => a.durationMin < b.durationMin ? a : b);
  const cheapest = routes.reduce((a, b) => a.costJOD < b.costJOD ? a : b);
  const greenest = routes.reduce((a, b) => a.co2Kg < b.co2Kg ? a : b);

  const items = [
    { label: t('routeCompare.fastest'), icon: 'clock-fast', color: '#1565C0', mode: fastest.mode },
    { label: t('routeCompare.cheapest'), icon: 'cash',       color: '#2E7D32', mode: cheapest.mode },
    { label: t('routeCompare.greenest'), icon: 'leaf',       color: '#00695C', mode: greenest.mode },
  ];

  return (
    <View style={{
      backgroundColor: colors.surfaceAlt,
      borderRadius: 12, padding: 12, marginBottom: 14,
      flexDirection: isRTL ? 'row-reverse' : 'row', gap: 8,
    }}>
      {items.map((item) => (
        <View key={item.label} style={{ flex: 1, alignItems: 'center', gap: 4 }}>
          <MaterialCommunityIcons name={item.icon as any} size={18} color={item.color} />
          <Text style={{ fontSize: 10, color: colors.textMuted }}>{item.label}</Text>
          <TransportIcon mode={item.mode} size="sm" />
        </View>
      ))}
    </View>
  );
};

// ─── Styles ──────────────────────────────────────────────────
const styles = (c: any, isRTL: boolean) => StyleSheet.create({
	container: { flex: 1, backgroundColor: c.background },
	scroll: { padding: 16, paddingBottom: 40 },
	title: { fontSize: 22, fontWeight: '700', color: c.text, textAlign: isRTL ? 'right' : 'left', marginBottom: 16, marginTop: 8 },

	inputsCard: {
		backgroundColor: c.surface, borderRadius: 16, padding: 6,
		elevation: 3, marginBottom: 12, position: 'relative',
	},
	inputRow: {
		flexDirection: isRTL ? 'row-reverse' : 'row',
		alignItems: 'center', gap: 10, paddingVertical: 12, paddingHorizontal: 10,
	},
	inputText: { flex: 1, fontSize: 15, color: c.text, textAlign: isRTL ? 'right' : 'left' },
	inputDivider: { height: 1, backgroundColor: c.border, marginLeft: 36 },
	gpsBtn: { padding: 4 },
	swapBtn: {
		position: 'absolute', right: isRTL ? undefined : 16, left: isRTL ? 16 : undefined,
		top: '50%', marginTop: -16,
		backgroundColor: c.primary, width: 32, height: 32,
		borderRadius: 16, justifyContent: 'center', alignItems: 'center',
		elevation: 4,
	},

	picker: {
		backgroundColor: c.surface, borderRadius: 12, marginBottom: 10,
		elevation: 6, overflow: 'hidden',
	},
	searchInput: {
		padding: 12, borderBottomWidth: 1, borderBottomColor: c.border,
		color: c.text, fontSize: 14,
	},
	pickerItem: {
		flexDirection: isRTL ? 'row-reverse' : 'row',
		alignItems: 'center', gap: 10,
		padding: 14, borderBottomWidth: 1, borderBottomColor: c.borderLight,
	},
	pickerItemText: { fontSize: 14, color: c.text },

	calcBtn: {
		backgroundColor: c.primary, borderRadius: 14,
		paddingVertical: 15, flexDirection: 'row',
		justifyContent: 'center', alignItems: 'center', gap: 10,
		marginBottom: 16, elevation: 4,
	},
	calcBtnText: { color: '#fff', fontSize: 16, fontWeight: '700' },

	sortBar: { gap: 8, paddingBottom: 12 },
	sortTab: {
		flexDirection: 'row', alignItems: 'center', gap: 5,
		paddingHorizontal: 14, paddingVertical: 8,
		backgroundColor: c.surfaceAlt, borderRadius: 20,
		borderWidth: 1, borderColor: c.border,
	},
	sortTabActive: { backgroundColor: c.primary, borderColor: c.primary },
	sortTabText: { fontSize: 13, color: c.textSecondary, fontWeight: '600' },

	filterBar: { gap: 8, paddingBottom: 12 },
	filterChip: { borderRadius: 10, overflow: 'hidden', borderWidth: 1, borderColor: 'transparent' },
	filterChipActive: { borderColor: c.primary },

	emptyState: { alignItems: 'center', paddingVertical: 60, gap: 16 },
	emptyText: { fontSize: 15, color: c.textMuted, textAlign: 'center', maxWidth: 260, lineHeight: 24 },
});
