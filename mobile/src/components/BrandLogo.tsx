import React from 'react';
import { Image, StyleSheet, View } from 'react-native';

interface BrandLogoProps {
  size?: number;
  borderRadius?: number;
}

export function BrandLogo({ size = 42, borderRadius }: BrandLogoProps) {
  const radius = borderRadius ?? Math.round(size * 0.28);

  return (
    <View
      style={[
        styles.wrapper,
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
  );
}

const styles = StyleSheet.create({
  wrapper: {
    overflow: 'hidden',
    backgroundColor: '#6366f1',
  },
});