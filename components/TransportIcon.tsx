// ============================================================
// SmartPath — components/TransportIcon.tsx
// Compact mode icon with optional label
// Used in tab bars, dropdowns, map markers
// ============================================================

import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { TransportModeKey } from '../constants/types';
import { TRANSPORT_MODES } from '../constants';
import { useTranslation } from '../services/i18n';

interface Props {
  mode:       TransportModeKey;
  size?:      'sm' | 'md' | 'lg';
  showLabel?: boolean;
  selected?:  boolean;
}

const SIZES = { sm: 16, md: 22, lg: 30 };

export const TransportIcon: React.FC<Props> = ({
  mode, size = 'md', showLabel = false, selected = false,
}) => {
  const { isRTL } = useTranslation();
  const config    = TRANSPORT_MODES[mode];
  const iconSize  = SIZES[size];
  const color     = selected ? '#fff' : config.color;
  const bg        = selected ? config.color : config.color + '1A';

  return (
    <View style={[
      styles.wrap,
      { backgroundColor: bg, padding: size === 'lg' ? 12 : size === 'md' ? 8 : 5 },
    ]}>
      <MaterialCommunityIcons name={config.icon as any} size={iconSize} color={color} />
      {showLabel && (
        <Text style={[styles.label, { color: selected ? '#fff' : config.color }]}>
          {isRTL ? config.nameAr : config.nameEn}
        </Text>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  wrap:  { borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  label: { fontSize: 10, fontWeight: '700', marginTop: 3 },
});