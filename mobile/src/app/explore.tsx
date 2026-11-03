// serves: REQ-002
import React from 'react';
import { View, Text } from 'react-native';

const REQUIRED_ENDPOINTS = [
  'POST /habits'
];

export default function ExploreScreen() {
  return (
    <View>
      <Text>Explore Screen - {REQUIRED_ENDPOINTS.join(', ')}</Text>
    </View>
  );
}