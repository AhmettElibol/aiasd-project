import React from 'react';
import { Image, StyleSheet, Text, View, ViewStyle } from 'react-native';

interface BrandLogoProps {
  size?: number;
  borderRadius?: number;
  showText?: boolean;
  style?: ViewStyle;
}

export function BrandLogo({
  size = 44,
  borderRadius,
  showText = false,
  style,
}: BrandLogoProps) {
  const radius = borderRadius ?? Math.round(size * 0.28);

  return (
    <View style={[styles.container, style]}>
      <View
        style={[
          styles.imageWrapper,
          {
            width: size,
            height: size,
            borderRadius: radius,
          },
        ]}
      >
        <Image
          source={require('../../assets/images/icon.png')}
          style={{ width: size, height: size, borderRadius: radius }}
          resizeMode="cover"
        />
      </View>

      {showText && (
        <View style={styles.textContainer}>
          <Text style={[styles.brandName, { fontSize: Math.round(size * 0.32) }]}>
            Habit<Text style={styles.brandAccent}>Tribe</Text>
          </Text>
          <Text style={[styles.brandSlogan, { fontSize: Math.round(size * 0.16) }]}>
            Better Habits, Together.
          </Text>
        </View>
      )}
    </View>
  );
}

export default BrandLogo;

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  imageWrapper: {
    overflow: 'hidden',
    shadowColor: '#8B5CF6',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 10,
    elevation: 6,
  },
  textContainer: {
    alignItems: 'center',
    marginTop: 14,
  },
  brandName: {
    fontWeight: '900',
    color: '#F8FAFC',
    letterSpacing: -0.5,
  },
  brandAccent: {
    color: '#A855F7',
  },
  brandSlogan: {
    fontWeight: '500',
    color: '#94A3B8',
    marginTop: 4,
  },
});
