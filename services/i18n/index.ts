// ============================================================
// SmartPath — useTranslation hook
// Usage: const { t, isRTL } = useTranslation();
// ============================================================

import { useColorScheme } from 'react-native';
import { useSettingsStore } from '../store';
import { ar, en } from '../../constants/translations';

// ─── useTranslation ──────────────────────────────────────────
// Subscribes directly to language so components always re-render
// when the language preference changes.
export const useTranslation = () => {
  // Selector returns the primitive so Zustand does reference equality
  const language = useSettingsStore((s) => s.preferences.language);
  const dict = language === 'ar' ? ar : en;

  const t = (key: string, vars?: Record<string, string | number>): string => {
    const parts = key.split('.');
    let value: any = dict;
    for (const p of parts) { value = value?.[p]; }
    if (typeof value !== 'string') return key; // graceful fallback
    if (!vars) return value;
    return Object.entries(vars).reduce(
      (s, [k, v]) => s.replace(`{${k}}`, String(v)), value
    );
  };

  return { t, isRTL: language === 'ar', language };
};

// ─── Theme colors ─────────────────────────────────────────────
export interface ThemeColors {
  background: string; surface: string; surfaceAlt: string;
  primary: string; primaryDark: string; accent: string;
  text: string; textSecondary: string; textMuted: string;
  border: string; borderLight: string; card: string;
  danger: string; warning: string; success: string; info: string;
  shadow: string;
}

const light: ThemeColors = {
  background: '#F5F7FA', surface: '#FFFFFF', surfaceAlt: '#EEF2F7',
  primary: '#1565C0', primaryDark: '#0D47A1', accent: '#2196F3',
  text: '#1A1A2E', textSecondary: '#4A5568', textMuted: '#9AA5B4',
  border: '#E2E8F0', borderLight: '#F0F4F8', card: '#FFFFFF',
  danger: '#E53935', warning: '#FB8C00', success: '#43A047',
  info: '#039BE5', shadow: 'rgba(0,0,0,0.08)',
};

const dark: ThemeColors = {
  background: '#0D1117', surface: '#161B22', surfaceAlt: '#1C2430',
  primary: '#2196F3', primaryDark: '#1565C0', accent: '#64B5F6',
  text: '#E6EDF3', textSecondary: '#8B949E', textMuted: '#484F58',
  border: '#30363D', borderLight: '#21262D', card: '#161B22',
  danger: '#EF5350', warning: '#FFA726', success: '#66BB6A',
  info: '#29B6F6', shadow: 'rgba(0,0,0,0.4)',
};

export const useTheme = () => {
  const systemScheme = useColorScheme();
  const themePref    = useSettingsStore((s) => s.preferences.theme);
  const isDark =
    themePref === 'dark' ? true
    : themePref === 'light' ? false
    : systemScheme === 'dark';
  return { colors: isDark ? dark : light, isDark };
};