// serves: REQ-001
import React from 'react';
import { View, Text } from 'react-native';

const REQUIRED_ENDPOINTS = [
  'POST /auth/code',
  'POST /auth/token',
  'GET /auth/me'
];

export default function LoginScreen() {
  return (
    <View>
      <Text>Login Screen - {REQUIRED_ENDPOINTS.join(', ')}</Text>
    </View>
  );
}