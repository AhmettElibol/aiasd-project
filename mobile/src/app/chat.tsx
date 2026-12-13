// serves: REQ-009
// POST /chat
// POST /chat/report
import React, { useState, useRef, useEffect, ComponentRef } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
  KeyboardAvoidingView,
  Keyboard,
  Platform,
  Alert,
  Modal,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { getAuthToken, isAiConsentAccepted, setAiConsentAccepted } from '@/constants/auth';
import { useTheme } from '../context/ThemeContext';

const SERVER_URL = process.env.EXPO_PUBLIC_API_URL || 'https://aiasd-project-hlx6.onrender.com';

interface ChatMessage {
  id: string;
  question: string;
  answer: string;
  timestamp: string;
  reported?: boolean;
}

// Sekmeler arasi geciste konusmanin kaybolmamasi icin kalici bellek deposu
let persistedHistory: ChatMessage[] = [];
let persistedRemaining: number | null = null;
let persistedToken: string | null = null;

const QUICK_PROMPTS: Record<'tr' | 'en' | 'de' | 'ar' | 'fr', string[]> = {
  tr: [
    'Bu hafta \u00e7al\u0131\u015fma serimi nas\u0131l koruyabilirim?',
    'En zay\u0131f al\u0131\u015fkanl\u0131\u011f\u0131m i\u00e7in tavsiye ver.',
    'Bug\u00fcnk\u00fc hedeflerim i\u00e7in k\u0131sa bir plan yap.',
  ],
  en: [
    'How can I protect my study streak this week?',
    'Give me advice for my weakest habit.',
    "Create a quick plan for today's goals.",
  ],
  de: [
    'Wie kann ich meine Lernserie diese Woche halten?',
    'Gib mir Tipps f\u00fcr meine schw\u00e4chste Gewohnheit.',
    'Erstelle einen kurzen Plan f\u00fcr heute.',
  ],
  ar: [
    '\u0643\u064a\u0641 \u0623\u062d\u0627\u0641\u0638 \u0639\u0644\u0649 \u0633\u0644\u0633\u0644\u0629 \u062f\u0631\u0627\u0633\u062a\u064a \u0647\u0630\u0627 \u0627\u0644\u0623\u0633\u0628\u0648\u0639\u061f',
    '\u0623\u0639\u0637\u0646\u064a \u0646\u0635\u064a\u062d\u0629 \u0644\u0623\u0636\u0639\u0641 \u0639\u0627\u062f\u0629 \u0644\u062f\u064a.',
    '\u0636\u0639 \u062e\u0637\u0629 \u0633\u0631\u064a\u0639\u0629 \u0644\u0623\u0647\u062f\u0627\u0641 \u0627\u0644\u064a\u0648\u0645.',
  ],
  fr: [
    "Comment maintenir ma s\u00e9rie d'\u00e9tude cette semaine ?",
    'Donne-moi un conseil pour mon habitude la plus faible.',
    'Fais un plan rapide pour mes objectifs du jour.',
  ],
};

export default function ChatScreen() {
  const { colors, isDark } = useTheme();
  const { t, i18n } = useTranslation();
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const tabBarHeight = 64;

  const currentToken = getAuthToken();
  if (currentToken !== persistedToken) {
    persistedToken = currentToken;
    persistedHistory = [];
    persistedRemaining = null;
  }

  const rawLang = (i18n.language || 'tr').slice(0, 2).toLowerCase();
  const lang = (['tr', 'en', 'de', 'ar', 'fr'].includes(rawLang)
    ? rawLang
    : 'tr') as 'tr' | 'en' | 'de' | 'ar' | 'fr';

  const [message, setMessage] = useState('');
  const [history, setHistory] = useState<ChatMessage[]>(persistedHistory);
  const [errorMsg, setErrorMsg] = useState('');
  const [remainingToday, setRemainingToday] = useState<number | null>(persistedRemaining);
  const [loading, setLoading] = useState(false);
  const [reportingId, setReportingId] = useState<string | null>(null);
  const [androidKeyboardOffset, setAndroidKeyboardOffset] = useState(0);
  const [aiConsentGranted, setAiConsentGranted] = useState(isAiConsentAccepted());
  const [showConsentModal, setShowConsentModal] = useState(false);
  const [pendingPrompt, setPendingPrompt] = useState<string | null>(null);

  useEffect(() => {
    persistedHistory = history;
  }, [history]);

  useEffect(() => {
    persistedRemaining = remainingToday;
  }, [remainingToday]);

  useEffect(() => {
    if (Platform.OS !== 'android') return;

    const showSub = Keyboard.addListener('keyboardDidShow', (e) => {
      const kbHeight = e.endCoordinates?.height ?? 0;
      const netOffset = Math.max(0, kbHeight - tabBarHeight);
      setAndroidKeyboardOffset(netOffset);
      setTimeout(() => {
        scrollRef.current?.scrollToEnd({ animated: true });
      }, 80);
    });

    const hideSub = Keyboard.addListener('keyboardDidHide', () => {
      setAndroidKeyboardOffset(0);
    });

    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, [tabBarHeight]);

  const formatTime = () => {
    const now = new Date();
    return `${String(now.getHours()).padStart(2, '0')}:${String(
      now.getMinutes()
    ).padStart(2, '0')}`;
  };

  const handleSend = async (overrideText?: string, bypassConsent = false) => {
    const trimmed = (overrideText ?? message).trim();
    if (!trimmed) {
      setErrorMsg('Please enter a question for the AI Coach.');
      return;
    }

    const token = getAuthToken();
    if (!token) {
      setErrorMsg('401: Please sign in first to use the AI Coach.');
      return;
    }

    if (!aiConsentGranted && !bypassConsent) {
      setPendingPrompt(trimmed);
      setShowConsentModal(true);
      return;
    }

    setErrorMsg('');
    setLoading(true);
    if (!overrideText) setMessage('');

    try {
      const res = await fetch(`${SERVER_URL}/chat`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ message: trimmed, language: lang }),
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
          data.detail || `${res.status}: AI Coach service is temporarily unavailable.`
        );
        return;
      }

      setHistory((prev) => [
        ...prev,
        {
          id: String(Date.now()),
          question: trimmed,
          answer: data.answer || '',
          timestamp: formatTime(),
        },
      ]);

      if (typeof data.remaining_today === 'number') {
        setRemainingToday(data.remaining_today);
      }

      setTimeout(() => {
        scrollRef.current?.scrollToEnd({ animated: true });
      }, 120);
    } catch {
      setErrorMsg('503: Cannot reach server. Check your connection and try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleReport = async (item: ChatMessage) => {
    if (item.reported || reportingId === item.id) return;
    const token = getAuthToken();
    if (!token) {
      setErrorMsg('401: Please sign in first to report an answer.');
      return;
    }

    setReportingId(item.id);
    try {
      const res = await fetch(`${SERVER_URL}/chat/report`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          question: item.question,
          answer: item.answer,
          reason: 'inaccurate',
        }),
      });

      if (res.status === 201 || res.ok) {
        setHistory((prev) =>
          prev.map((m) => (m.id === item.id ? { ...m, reported: true } : m))
        );
        Alert.alert(
          lang === 'tr' ? 'Bildirildi' : 'Reported',
          lang === 'tr'
            ? 'Yan\u0131t inceleme i\u00e7in kaydedildi.'
            : 'The AI answer has been reported for review.'
        );
      } else {
        const errData = await res.json().catch(() => ({}));
        const detail = errData?.detail || `HTTP ${res.status}`;
        setErrorMsg(`Report failed: ${detail}`);
        Alert.alert(
          lang === 'tr' ? 'Hata' : 'Error',
          lang === 'tr' ? `Bildirim gÃ¶nderilemedi (${detail}).` : `Could not report answer (${detail}).`
        );
      }
    } catch {
      setErrorMsg('503: Cannot reach server to submit report.');
      Alert.alert(
        lang === 'tr' ? 'BaÄŸlantÄ± HatasÄ±' : 'Connection Error',
        lang === 'tr' ? 'Sunucuya ulaÅŸÄ±lamadÄ±.' : 'Cannot reach server to submit report.'
      );
    } finally {
      setReportingId(null);
    }
  };

  return (
    <KeyboardAvoidingView
      style={[
        styles.screen,
        {
          backgroundColor: colors.bg,
          paddingBottom: Platform.OS === 'android' ? androidKeyboardOffset : 0,
        },
      ]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={Platform.OS === 'ios' ? tabBarHeight : 0}
    >
      {/* TOP COACH HEADER */}
      <View
        style={[
          styles.topHeader,
          {
            backgroundColor: colors.containerBg,
            borderBottomColor: colors.border,
          },
        ]}
      >
        <View style={styles.headerLeft}>
          <View style={[styles.botAvatar, { backgroundColor: colors.primary }]}>
            <Ionicons name="sparkles" size={20} color="#ffffff" />
          </View>
          <View style={styles.headerTextWrap}>
            <Text style={[styles.title, { color: colors.text }]} numberOfLines={1}>
              {t('chat.title')}
            </Text>
            <View style={styles.statusRow}>
              <View style={styles.onlineDot} />
              <Text
                style={[styles.subtitle, { color: colors.textMuted }]}
                numberOfLines={1}
              >
                {t('chat.subtitle')}
              </Text>
            </View>
          </View>
        </View>

        {remainingToday !== null ? (
          <View
            style={[
              styles.quotaPill,
              {
                backgroundColor: isDark
                  ? 'rgba(99, 102, 241, 0.2)'
                  : '#eef2ff',
                borderColor: isDark
                  ? 'rgba(99, 102, 241, 0.35)'
                  : '#c7d2fe',
              },
            ]}
          >
            <Text
              style={[
                styles.quotaText,
                { color: isDark ? '#a5b4fc' : '#4338ca' },
              ]}
            >
              {remainingToday}/20
            </Text>
          </View>
        ) : null}
      </View>

      {/* MESSAGES FEED */}
      <ScrollView
        ref={scrollRef}
        style={styles.chatFeed}
        contentContainerStyle={styles.chatFeedContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        onContentSizeChange={() =>
          scrollRef.current?.scrollToEnd({ animated: true })
        }
      >
        {/* WELCOME & QUICK PROMPTS */}
        {history.length === 0 ? (
          <View
            style={[
              styles.welcomeCard,
              {
                backgroundColor: colors.containerBg,
                borderColor: colors.border,
              },
            ]}
          >
            <View
              style={[
                styles.welcomeIconBox,
                {
                  backgroundColor: isDark
                    ? 'rgba(99, 102, 241, 0.18)'
                    : '#eef2ff',
                },
              ]}
            >
              <Ionicons name="sparkles" size={26} color={colors.primary} />
            </View>
            <Text style={[styles.welcomeTitle, { color: colors.text }]}>
              {t('chat.title')}
            </Text>
            <Text style={[styles.welcomeDesc, { color: colors.textMuted }]}>
              {t('chat.subtitle')}
            </Text>

            <View style={styles.promptsWrap}>
              {QUICK_PROMPTS[lang].map((prompt) => (
                <TouchableOpacity
                  key={prompt}
                  style={[
                    styles.promptChip,
                    {
                      backgroundColor: colors.cardBg,
                      borderColor: colors.border,
                    },
                  ]}
                  onPress={() => handleSend(prompt)}
                  disabled={loading}
                  activeOpacity={0.75}
                >
                  <Ionicons
                    name="chatbubble-ellipses-outline"
                    size={15}
                    color={colors.primary}
                  />
                  <Text
                    style={[styles.promptChipText, { color: colors.text }]}
                  >
                    {prompt}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        ) : null}

        {/* CONVERSATION BUBBLES */}
        {history.map((item) => (
          <View key={item.id} style={styles.exchangeGroup}>
            {/* USER BUBBLE (RIGHT) */}
            <View style={styles.userRow}>
              <View
                style={[styles.userBubble, { backgroundColor: colors.primary }]}
              >
                <Text style={styles.userBubbleText}>{item.question}</Text>
                <Text style={styles.userTimeText}>{item.timestamp}</Text>
              </View>
            </View>

            {/* AI BUBBLE (LEFT) */}
            <View style={styles.aiRow}>
              <View
                style={[
                  styles.aiMiniAvatar,
                  {
                    backgroundColor: isDark
                      ? 'rgba(99, 102, 241, 0.2)'
                      : '#eef2ff',
                  },
                ]}
              >
                <Ionicons name="sparkles" size={14} color={colors.primary} />
              </View>
              <View
                style={[
                  styles.aiBubble,
                  {
                    backgroundColor: colors.containerBg,
                    borderColor: isDark
                      ? 'rgba(99, 102, 241, 0.35)'
                      : '#c7d2fe',
                  },
                ]}
              >
                <View style={styles.aiHeaderRow}>
                  <Text
                    style={[
                      styles.aiBadge,
                      { color: isDark ? '#818cf8' : '#4f46e5' },
                    ]}
                  >
                    AI answer
                  </Text>
                  <Text style={[styles.aiTimeText, { color: colors.textMuted }]}>
                    {item.timestamp}
                  </Text>
                </View>
                <Text style={[styles.answerText, { color: colors.text }]}>
                  {item.answer}
                </Text>

                {/* REPORT ACTION */}
                <View style={styles.reportRow}>
                  <TouchableOpacity
                    style={[
                      styles.reportBtn,
                      {
                        borderColor: item.reported
                          ? 'rgba(16, 185, 129, 0.4)'
                          : colors.border,
                        backgroundColor: item.reported
                          ? 'rgba(16, 185, 129, 0.12)'
                          : 'transparent',
                      },
                    ]}
                    onPress={() => handleReport(item)}
                    disabled={item.reported || reportingId === item.id}
                    activeOpacity={0.75}
                  >
                    <Ionicons
                      name={item.reported ? 'checkmark-circle' : 'flag-outline'}
                      size={12}
                      color={item.reported ? '#10b981' : colors.textMuted}
                    />
                    <Text
                      style={[
                        styles.reportBtnText,
                        { color: item.reported ? '#10b981' : colors.textMuted },
                      ]}
                    >
                      {item.reported ? 'Reported' : 'Report'}
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          </View>
        ))}

        {/* TYPING INDICATOR */}
        {loading ? (
          <View style={styles.aiRow}>
            <View
              style={[
                styles.aiMiniAvatar,
                {
                  backgroundColor: isDark
                    ? 'rgba(99, 102, 241, 0.2)'
                    : '#eef2ff',
                },
              ]}
            >
              <Ionicons name="sparkles" size={14} color={colors.primary} />
            </View>
            <View
              style={[
                styles.typingBubble,
                {
                  backgroundColor: colors.containerBg,
                  borderColor: colors.border,
                },
              ]}
            >
              <ActivityIndicator size="small" color={colors.primary} />
              <Text style={[styles.typingText, { color: colors.textMuted }]}>
                AI...
              </Text>
            </View>
          </View>
        ) : null}
      </ScrollView>

      {/* ERROR BANNER */}
      {errorMsg ? (
        <View style={styles.errorBanner}>
          <Ionicons name="alert-circle" size={16} color="#ef4444" />
          <Text style={styles.errorText}>{errorMsg}</Text>
        </View>
      ) : null}

      {/* BOTTOM INPUT BAR */}
      <View
        style={[
          styles.inputBarWrapper,
          {
            backgroundColor: colors.containerBg,
            borderTopColor: colors.border,
          },
        ]}
      >
        <View
          style={[
            styles.inputContainer,
            {
              backgroundColor: colors.cardInnerBg,
              borderColor: colors.border,
            },
          ]}
        >
          <TextInput
            style={[styles.input, { color: colors.text }]}
            placeholder={t('chat.placeholder')}
            placeholderTextColor={colors.textMuted}
            value={message}
            onChangeText={(text) => {
              setMessage(text);
              if (errorMsg) setErrorMsg('');
            }}
            onFocus={() => {
              setTimeout(() => {
                scrollRef.current?.scrollToEnd({ animated: true });
              }, 150);
            }}
            multiline
            maxLength={500}
          />
          <TouchableOpacity
            style={[
              styles.sendButton,
              {
                backgroundColor:
                  message.trim() && !loading
                    ? colors.primary
                    : isDark
                    ? '#334155'
                    : '#cbd5e1',
              },
            ]}
            onPress={() => handleSend()}
            disabled={loading || !message.trim()}
            activeOpacity={0.8}
          >
            {loading ? (
              <ActivityIndicator size="small" color="#ffffff" />
            ) : (
              <Ionicons name="send" size={18} color="#ffffff" />
            )}
          </TouchableOpacity>
        </View>

        {remainingToday !== null ? (
          <Text style={[styles.limitText, { color: colors.textMuted }]}>
            {t('chat.remaining')}: {remainingToday} / 20
          </Text>
        ) : null}
      </View>

      {/* LLM DATA SHARING PERMISSION MODAL */}
      <Modal
        visible={showConsentModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowConsentModal(false)}
      >
        <View style={styles.consentBackdrop}>
          <View
            style={[
              styles.consentCard,
              { backgroundColor: colors.containerBg, borderColor: colors.border },
            ]}
          >
            <View style={styles.consentHeader}>
              <Ionicons name="shield-checkmark" size={22} color={colors.primary} />
              <Text style={[styles.consentTitle, { color: colors.text }]}>
                AI Coach Data Sharing Permission
              </Text>
            </View>
            <Text style={[styles.consentBody, { color: colors.textMuted }]}>
              To answer your question, HabitTribe sends your chat message along with your habit titles, streak counts, and completion counts over HTTPS to Google (Google Gemini API) through our server.
              {'\n\n'}
              Your e-mail address is never sent to the LLM API. Do you give permission to share this habit summary with Google Gemini API?
            </Text>
            <View style={styles.consentActions}>
              <TouchableOpacity
                style={[styles.consentDeclineBtn, { borderColor: colors.border }]}
                onPress={() => {
                  setShowConsentModal(false);
                  setPendingPrompt(null);
                }}
              >
                <Text style={[styles.consentDeclineText, { color: colors.textMuted }]}>
                  Cancel
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.consentAcceptBtn, { backgroundColor: colors.primary }]}
                onPress={() => {
                  setAiConsentAccepted(true);
                  setAiConsentGranted(true);
                  setShowConsentModal(false);
                  const toSend = pendingPrompt;
                  setPendingPrompt(null);
                  if (toSend) {
                    handleSend(toSend, true);
                  }
                }}
              >
                <Text style={styles.consentAcceptText}>Allow & Send</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  topHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: Platform.OS === 'android' ? 40 : 52,
    paddingBottom: 14,
    paddingHorizontal: 18,
    borderBottomWidth: 1,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  botAvatar: {
    width: 42,
    height: 42,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTextWrap: {
    flex: 1,
  },
  title: {
    fontSize: 17,
    fontWeight: '800',
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 2,
  },
  onlineDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: '#10b981',
  },
  subtitle: {
    fontSize: 12,
    flex: 1,
  },
  quotaPill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 20,
    borderWidth: 1,
    marginLeft: 8,
  },
  quotaText: {
    fontSize: 12,
    fontWeight: '700',
  },
  chatFeed: {
    flex: 1,
  },
  chatFeedContent: {
    padding: 16,
    paddingBottom: 24,
  },
  welcomeCard: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 22,
    alignItems: 'center',
    marginTop: 12,
  },
  welcomeIconBox: {
    width: 54,
    height: 54,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  welcomeTitle: {
    fontSize: 19,
    fontWeight: '800',
    marginBottom: 6,
    textAlign: 'center',
  },
  welcomeDesc: {
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 19,
    marginBottom: 18,
  },
  promptsWrap: {
    width: '100%',
    gap: 8,
  },
  promptChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 11,
    paddingHorizontal: 14,
    borderRadius: 12,
    borderWidth: 1,
  },
  promptChipText: {
    fontSize: 13,
    fontWeight: '600',
    flex: 1,
  },
  exchangeGroup: {
    marginBottom: 18,
    gap: 10,
  },
  userRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
  userBubble: {
    maxWidth: '82%',
    borderRadius: 18,
    borderBottomRightRadius: 4,
    paddingVertical: 11,
    paddingHorizontal: 15,
  },
  userBubbleText: {
    color: '#ffffff',
    fontSize: 14,
    lineHeight: 20,
  },
  userTimeText: {
    color: 'rgba(255, 255, 255, 0.75)',
    fontSize: 10,
    textAlign: 'right',
    marginTop: 4,
  },
  aiRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
  },
  aiMiniAvatar: {
    width: 28,
    height: 28,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  aiBubble: {
    flex: 1,
    maxWidth: '86%',
    borderRadius: 18,
    borderTopLeftRadius: 4,
    borderWidth: 1,
    paddingVertical: 12,
    paddingHorizontal: 15,
  },
  aiHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  aiBadge: {
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  aiTimeText: {
    fontSize: 10,
  },
  answerText: {
    fontSize: 14,
    lineHeight: 21,
  },
  reportRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginTop: 10,
  },
  reportBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 4,
    paddingHorizontal: 9,
    borderRadius: 10,
    borderWidth: 1,
  },
  reportBtnText: {
    fontSize: 11,
    fontWeight: '600',
  },
  typingBubble: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderRadius: 16,
    borderWidth: 1,
    paddingVertical: 10,
    paddingHorizontal: 14,
  },
  typingText: {
    fontSize: 12,
    fontWeight: '600',
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(239, 68, 68, 0.12)',
    paddingVertical: 8,
    paddingHorizontal: 16,
  },
  errorText: {
    color: '#ef4444',
    fontSize: 12,
    fontWeight: '600',
    flex: 1,
  },
  inputBarWrapper: {
    borderTopWidth: 1,
    paddingHorizontal: 14,
    paddingTop: 10,
    paddingBottom: 12,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    borderWidth: 1,
    borderRadius: 22,
    paddingLeft: 14,
    paddingRight: 6,
    paddingVertical: 6,
    gap: 8,
  },
  input: {
    flex: 1,
    maxHeight: 100,
    minHeight: 36,
    fontSize: 14,
    paddingTop: 6,
    paddingBottom: 6,
  },
  sendButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  limitText: {
    fontSize: 11,
    textAlign: 'right',
    marginTop: 6,
    marginRight: 4,
  },
  consentBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'center',
    padding: 20,
  },
  consentCard: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 20,
  },
  consentHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 12,
  },
  consentTitle: {
    fontSize: 16,
    fontWeight: '800',
    flex: 1,
  },
  consentBody: {
    fontSize: 13,
    lineHeight: 20,
    marginBottom: 18,
  },
  consentActions: {
    flexDirection: 'row',
    gap: 10,
  },
  consentDeclineBtn: {
    flex: 1,
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  consentDeclineText: {
    fontSize: 13,
    fontWeight: '700',
  },
  consentAcceptBtn: {
    flex: 1.4,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  consentAcceptText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '700',
  },
});

