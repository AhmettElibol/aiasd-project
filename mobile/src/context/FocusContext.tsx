import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useRef,
  useCallback,
} from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Modal,
  StyleSheet,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { getAuthToken } from '@/constants/auth';
import { useTheme } from './ThemeContext';
import {
  startAlarmSound,
  stopAlarmSound,
  triggerImmediateAlarmNotification,
  ensureNotificationChannel,
} from '../utils/notifications';

const SERVER_URL = process.env.EXPO_PUBLIC_API_URL || 'https://aiasd-project-hlx6.onrender.com';

export interface ActiveFocusSession {
  habitId: string;
  habitName: string;
  totalSeconds: number;
  secondsLeft: number;
  isRunning: boolean;
}

interface AlarmPopupInfo {
  title: string;
  subtitle: string;
  xpText?: string;
}

interface FocusContextValue {
  activeFocus: ActiveFocusSession | null;
  modalOpen: boolean;
  openFocusModal: (habit: { id: string; name: string; duration: number }) => void;
  closeFocusModal: () => void;
  selectDurationMinutes: (minutes: number) => void;
  toggleRunning: () => void;
  resetTimer: () => void;
  finishNow: () => Promise<void>;
  cancelFocus: () => void;
  triggerTestAlarm: () => Promise<void>;
}

const FocusContext = createContext<FocusContextValue | null>(null);

export function FocusProvider({ children }: { children: React.ReactNode }) {
  const { colors } = useTheme();
  const { t } = useTranslation();

  const [activeFocus, setActiveFocus] = useState<ActiveFocusSession | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [alarmPopup, setAlarmPopup] = useState<AlarmPopupInfo | null>(null);

  const triggeredMinuteRef = useRef<string>('');
  const completingRef = useRef(false);

  const completeHabitOnServer = useCallback(async (habitId: string): Promise<number> => {
    const token = getAuthToken();
    if (!token) return 25;
    try {
      const res = await fetch(`${SERVER_URL}/habits/${habitId}/check-in`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
      });
      if (res.ok) {
        const data = await res.json().catch(() => ({}));
        return Number(data.xp_gained || 25);
      }
    } catch {
      // Yoksay
    }
    return 25;
  }, []);

  const handleTimerFinished = useCallback(
    async (session: ActiveFocusSession) => {
      if (completingRef.current) return;
      completingRef.current = true;
      try {
        setActiveFocus(null);
        setModalOpen(false);
        const xp = await completeHabitOnServer(session.habitId);
        const title = String(
          t('focusTimer.completedTitle', { defaultValue: 'Odak Seansı Tamamlandı!' })
        );
        const body = `${session.habitName} (+${xp} XP)`;
        await startAlarmSound(true);
        await triggerImmediateAlarmNotification(title, body);
        setAlarmPopup({
          title,
          subtitle: session.habitName,
          xpText: `+${xp} XP`,
        });
      } finally {
        completingRef.current = false;
      }
    },
    [completeHabitOnServer, t]
  );

  // Canli geri sayim dongusu (Modal kapansa bile devam eder)
  useEffect(() => {
    if (!activeFocus || !activeFocus.isRunning) return;

    const timer = setInterval(() => {
      setActiveFocus((prev) => {
        if (!prev || !prev.isRunning) return prev;
        if (prev.secondsLeft <= 1) {
          clearInterval(timer);
          setTimeout(() => {
            handleTimerFinished(prev);
          }, 0);
          return { ...prev, secondsLeft: 0, isRunning: false };
        }
        return { ...prev, secondsLeft: prev.secondsLeft - 1 };
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [activeFocus?.isRunning, activeFocus?.habitId, handleTimerFinished]);

  // Uygulama acikken planlanan gunluk alarm saatlerini dinle (Dakika hassasiyetli)
  useEffect(() => {
    ensureNotificationChannel();

    const checkScheduledAlarms = async () => {
      const token = getAuthToken();
      if (!token) return;

      const now = new Date();
      const hh = String(now.getHours()).padStart(2, '0');
      const mm = String(now.getMinutes()).padStart(2, '0');
      const currentHHMM = `${hh}:${mm}`;
      const minuteKey = `${now.toDateString()}-${currentHHMM}`;

      if (triggeredMinuteRef.current === minuteKey) return;

      try {
        const res = await fetch(`${SERVER_URL}/habits`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!res.ok) return;
        const data = await res.json();
        const list = Array.isArray(data) ? data : data.habits || [];
        const due = list.filter(
          (h: any) =>
            String(h.remind_time || '').trim() === currentHHMM &&
            !(h.completed ?? h.completed_today)
        );
        if (due.length > 0) {
          triggeredMinuteRef.current = minuteKey;
          const names = due.map((h: any) => h.title || h.name).join(', ');
          const alarmTitle = `HabitTribe Alarm (${currentHHMM})`;
          await startAlarmSound(true);
          await triggerImmediateAlarmNotification(alarmTitle, names);
          setAlarmPopup({
            title: alarmTitle,
            subtitle: names,
          });
        }
      } catch {
        // Sessizce yoksay
      }
    };

    const interval = setInterval(checkScheduledAlarms, 15000);
    return () => clearInterval(interval);
  }, []);

  const openFocusModal = (habit: { id: string; name: string; duration: number }) => {
    const mins = habit.duration && habit.duration > 0 ? habit.duration : 25;
    setActiveFocus((prev) => {
      if (prev && prev.habitId === habit.id) {
        return prev;
      }
      return {
        habitId: habit.id,
        habitName: habit.name,
        totalSeconds: mins * 60,
        secondsLeft: mins * 60,
        isRunning: true,
      };
    });
    setModalOpen(true);
  };

  const closeFocusModal = () => {
    setModalOpen(false);
  };

  const selectDurationMinutes = (minutes: number) => {
    setActiveFocus((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        totalSeconds: minutes * 60,
        secondsLeft: minutes * 60,
        isRunning: true,
      };
    });
  };

  const toggleRunning = () => {
    setActiveFocus((prev) => (prev ? { ...prev, isRunning: !prev.isRunning } : prev));
  };

  const resetTimer = () => {
    setActiveFocus((prev) =>
      prev ? { ...prev, isRunning: false, secondsLeft: prev.totalSeconds } : prev
    );
  };

  const finishNow = async () => {
    if (!activeFocus) return;
    await handleTimerFinished(activeFocus);
  };

  const cancelFocus = () => {
    setActiveFocus(null);
    setModalOpen(false);
  };

  const triggerTestAlarm = async () => {
    const title = String(t('alarm.testTitle', { defaultValue: 'HabitTribe Alarm Testi' }));
    const sub = String(
      t('alarm.testBody', {
        defaultValue: 'Tablet alarm sesi ve yüksek öncelikli bildirim aktif!',
      })
    );
    await startAlarmSound(true);
    await triggerImmediateAlarmNotification(title, sub);
    setAlarmPopup({ title, subtitle: sub });
  };

  const handleDismissAlarm = async () => {
    await stopAlarmSound();
    setAlarmPopup(null);
  };

  return (
    <FocusContext.Provider
      value={{
        activeFocus,
        modalOpen,
        openFocusModal,
        closeFocusModal,
        selectDurationMinutes,
        toggleRunning,
        resetTimer,
        finishNow,
        cancelFocus,
        triggerTestAlarm,
      }}
    >
      {children}

      {/* TAM EKRAN TABLET ALARM UYARISI */}
      <Modal
        visible={Boolean(alarmPopup)}
        transparent
        animationType="fade"
        onRequestClose={handleDismissAlarm}
      >
        <View style={styles.alarmBackdrop}>
          <View
            style={[
              styles.alarmCard,
              { backgroundColor: colors.containerBg, borderColor: '#10b981' },
            ]}
          >
            <View style={styles.alarmIconCircle}>
              <Ionicons name="alarm" size={34} color="#ffffff" />
            </View>
            <Text style={[styles.alarmTitle, { color: colors.text }]}>
              {alarmPopup?.title}
            </Text>
            <Text style={[styles.alarmSubtitle, { color: colors.textMuted }]}>
              {alarmPopup?.subtitle}
            </Text>
            {alarmPopup?.xpText ? (
              <View style={styles.xpPill}>
                <Ionicons name="flash" size={14} color="#10b981" />
                <Text style={styles.xpPillText}>{alarmPopup.xpText}</Text>
              </View>
            ) : null}

            <TouchableOpacity
              style={styles.stopAlarmBtn}
              onPress={handleDismissAlarm}
              activeOpacity={0.85}
            >
              <Ionicons name="volume-mute" size={20} color="#ffffff" />
              <Text style={styles.stopAlarmBtnText}>
                {String(t('alarm.stopBtn', { defaultValue: 'Alarmı Durdur' }))}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </FocusContext.Provider>
  );
}

export function useFocusSession(): FocusContextValue {
  const ctx = useContext(FocusContext);
  if (!ctx) {
    throw new Error('useFocusSession must be used inside FocusProvider');
  }
  return ctx;
}

const styles = StyleSheet.create({
  alarmBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(2, 6, 23, 0.82)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  alarmCard: {
    width: '100%',
    maxWidth: 400,
    borderWidth: 2,
    borderRadius: 24,
    padding: 26,
    alignItems: 'center',
  },
  alarmIconCircle: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: '#10b981',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  alarmTitle: {
    fontSize: 20,
    fontWeight: '800',
    textAlign: 'center',
  },
  alarmSubtitle: {
    fontSize: 14,
    textAlign: 'center',
    marginTop: 6,
    lineHeight: 20,
  },
  xpPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(16, 185, 129, 0.16)',
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 20,
    marginTop: 12,
  },
  xpPillText: {
    color: '#10b981',
    fontSize: 14,
    fontWeight: '800',
  },
  stopAlarmBtn: {
    marginTop: 22,
    width: '100%',
    height: 50,
    borderRadius: 14,
    backgroundColor: '#ef4444',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  stopAlarmBtnText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '800',
  },
});
