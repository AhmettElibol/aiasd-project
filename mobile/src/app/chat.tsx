// serves: REQ-009
// POST /chat
import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
} from 'react-native';

export default function ChatScreen() {
  const [message, setMessage] = useState('');

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.title}>HabitTribe AI Coach</Text>
      <Text style={styles.subtitle}>
        Ask for study habit advice based on your own streaks.
      </Text>

      <View style={styles.card}>
        <Text style={styles.label}>Your question</Text>
        <TextInput
          style={styles.input}
          placeholder="How can I improve my daily study streak?"
          placeholderTextColor="#94a3b8"
          value={message}
          onChangeText={setMessage}
          multiline
        />
        <TouchableOpacity style={styles.button} activeOpacity={0.8}>
          <Text style={styles.buttonText}>Send</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.answerCard}>
        <Text style={styles.aiBadge}>AI answer</Text>
        <Text style={styles.answerText}>
          Your personalized habit coaching response will appear here.
        </Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f7fb' },
  content: { padding: 20, paddingTop: 48 },
  title: { fontSize: 24, fontWeight: '800', color: '#1e293b', marginBottom: 6 },
  subtitle: { fontSize: 14, color: '#64748b', marginBottom: 20 },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 18,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    marginBottom: 16,
  },
  label: { fontSize: 13, fontWeight: '700', color: '#334155', marginBottom: 8 },
  input: {
    minHeight: 84,
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 12,
    padding: 12,
    fontSize: 14,
    color: '#1e293b',
    textAlignVertical: 'top',
    marginBottom: 12,
  },
  button: {
    backgroundColor: '#4f46e5',
    borderRadius: 12,
    paddingVertical: 13,
    alignItems: 'center',
  },
  buttonText: { color: '#ffffff', fontSize: 14, fontWeight: '700' },
  answerCard: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 18,
    borderWidth: 1,
    borderColor: '#c7d2fe',
  },
  aiBadge: {
    fontSize: 12,
    fontWeight: '800',
    color: '#4f46e5',
    marginBottom: 8,
  },
  answerText: { fontSize: 14, color: '#334155', lineHeight: 21 },
});