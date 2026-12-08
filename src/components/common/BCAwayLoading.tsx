import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  StyleProp,
  ViewStyle,
  useWindowDimensions,
} from 'react-native';
import { BCAwayLogo } from './BCAwayLogo';
import { useTheme } from '../../context/ThemeContext';
import { SnowfallOverlay } from '../holiday/SnowfallOverlay';

interface BCAwayLoadingProps {
  fullScreen?: boolean;
  size?: number;
  style?: StyleProp<ViewStyle>;
}

export function BCAwayLoading({ fullScreen = false, size, style }: BCAwayLoadingProps) {
  const { width: screenWidth } = useWindowDimensions();
  const { colors } = useTheme();

  // Proportions matching myBCA loading screen: mark width is ~34% of screen width
  const defaultSize = Math.min(164, Math.max(120, Math.round(screenWidth * 0.36)));
  const logoSize = size ?? defaultSize;

  return (
    <View
      style={[
        styles.container,
        fullScreen && [styles.fullScreen, { backgroundColor: colors.background }],
        style,
      ]}
    >
      {fullScreen && <SnowfallOverlay density="medium" />}
      <BCAwayLogo width={logoSize} />
      {fullScreen && (
        <Text style={[styles.loadingCaption, { color: colors.textSecondary }]}>
          ❄️ Loading winter schedule...
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 180,
  },
  fullScreen: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 9999,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: undefined,
  },
  loadingCaption: {
    marginTop: 14,
    fontSize: 13,
    fontWeight: '600',
    letterSpacing: -0.1,
  },
});
