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
  ActivityIndicator,
} from 'react-native';
import { getAuthToken } from '@/constants/auth';

const SERVER_URL = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:8000';

interface ChatMessage {
  id: string;
  question: string;
  answer: string;
}

export default function ChatScreen() {
  const [message, setMessage] = useState('');
  const [history, setHistory] = useState<ChatMessage[]>([]);
  const [errorMsg, setErrorMsg] = useState('');
  const [remainingToday, setRemainingToday] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSend = async () => {
    const trimmed = message.trim();
    if (!trimmed) {
      setErrorMsg('Please enter a question for the AI Coach.');
      return;
    }

    const token = getAuthToken();
    if (!token) {
      setErrorMsg('401: Please sign in first to use the AI Coach.');
      return;
    }

    setErrorMsg('');
    setLoading(true);

    try {
      const res = await fetch(`${SERVER_URL}/chat`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ message: trimmed }),
      });

      const data = await res.json().catch(() => ({}));

      if (res.status === 401) {
        setErrorMsg('401: Session expired. Please log in again.');
        return;
      }
      if (res.status === 429) {
        setErrorMsg(
          data.detail || '429: Daily message limit (20 messages/day) reached.'
        );
        return;
      }
      if (res.status === 503 || !res.ok) {
        setErrorMsg(
          data.detail || '503: AI Coach service is temporarily unavailable.'
        );
        return;
      }

      setHistory((prev) => [
        {
          id: String(Date.now()),
          question: trimmed,
          answer: data.answer || '',
        },
        ...prev,
      ]);
      if (typeof data.remaining_today === 'number') {
        setRemainingToday(data.remaining_today);
      }
      setMessage('');
    } catch {
      setErrorMsg('503: Cannot reach server. Check your connection and try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.title}>HabitTribe AI Coach</Text>
      <Text style={styles.subtitle}>
        Personalized study advice from your own habit and streak records.
      </Text>

      <View style={styles.card}>
        <Text style={styles.label}>Your question</Text>
        <TextInput
          style={styles.input}
          placeholder="How can I protect my study streak this week?"
          placeholderTextColor="#94a3b8"
          value={message}
          onChangeText={(text) => {
            setMessage(text);
            setErrorMsg('');
          }}
          multiline
        />

        {errorMsg ? <Text style={styles.errorText}>{errorMsg}</Text> : null}

        <TouchableOpacity
          style={styles.button}
          onPress={handleSend}
          disabled={loading}
          activeOpacity={0.8}
        >
          {loading ? (
            <ActivityIndicator color="#ffffff" />
          ) : (
            <Text style={styles.buttonText}>Send</Text>
          )}
        </TouchableOpacity>

        {remainingToday !== null ? (
          <Text style={styles.limitText}>
            Remaining messages today: {remainingToday} / 20
          </Text>
        ) : null}
      </View>

      {history.map((item) => (
        <View key={item.id} style={styles.answerCard}>
          <Text style={styles.questionText}>You: {item.question}</Text>
          <View style={styles.divider} />
          <Text style={styles.aiBadge}>AI answer</Text>
          <Text style={styles.answerText}>{item.answer}</Text>
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f7fb' },
  content: { padding: 20, paddingTop: 48, paddingBottom: 40 },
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
  errorText: {
    color: '#dc2626',
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 10,
  },
  button: {
    backgroundColor: '#4f46e5',
    borderRadius: 12,
    paddingVertical: 13,
    alignItems: 'center',
  },
  buttonText: { color: '#ffffff', fontSize: 14, fontWeight: '700' },
  limitText: {
    marginTop: 10,
    fontSize: 12,
    color: '#64748b',
    textAlign: 'right',
  },
  answerCard: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 18,
    borderWidth: 1,
    borderColor: '#c7d2fe',
    marginBottom: 12,
  },
  questionText: { fontSize: 13, fontWeight: '700', color: '#475569' },
  divider: { height: 1, backgroundColor: '#e2e8f0', marginVertical: 10 },
  aiBadge: {
    fontSize: 12,
    fontWeight: '800',
    color: '#4f46e5',
    marginBottom: 6,
  },
  answerText: { fontSize: 14, color: '#1e293b', lineHeight: 21 },
});