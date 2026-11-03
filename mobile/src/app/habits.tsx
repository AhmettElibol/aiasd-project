// serves: REQ-003
import React from 'react';
import { View, Text } from 'react-native';

const REQUIRED_ENDPOINTS = [
  'POST /habits'
];

export default function HabitsScreen() {
  return (
    <View>
      <Text>Habits Screen - {REQUIRED_ENDPOINTS.join(', ')}</Text>
    </View>
  );
}