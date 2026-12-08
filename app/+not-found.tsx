import React from 'react';
import { Link, Stack } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../src/context/ThemeContext';
import { BCAwayLogo } from '../src/components/common/BCAwayLogo';
import { SnowfallOverlay } from '../src/components/holiday/SnowfallOverlay';

export default function NotFoundScreen() {
  const { colors } = useTheme();

  return (
    <>
      <Stack.Screen options={{ title: 'Not Found', headerShown: false }} />
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <SnowfallOverlay density="light" />
        <BCAwayLogo width={84} style={{ marginBottom: 16 }} />
        <Text style={[styles.title, { color: colors.textPrimary }]}>❄️ Page not found</Text>
        <Text style={[styles.subtitle, { color: colors.textSecondary }]}>Lost in the snowstorm! This screen does not exist.</Text>

        <Link href="/" style={[styles.link, { borderColor: colors.border, backgroundColor: colors.surface }]}>
          <Text style={[styles.linkText, { color: colors.primary }]}>← Return to Today</Text>
        </Link>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  subtitle: {
    fontSize: 14,
    marginTop: 4,
    marginBottom: 20,
  },
  link: {
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 6,
    borderWidth: 1,
  },
  linkText: {
    fontSize: 13,
    fontWeight: '600',
  },
});
