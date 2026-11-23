import React from 'react';
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../context/ThemeContext';
import { useFocusSession } from '../context/FocusContext';

export interface FocusHabitTarget {
  id: string;
  name: string;
  duration: number;
}

const PRESET_MINUTES = [1, 15, 25, 45, 60];

export function FocusTimerModal() {
  const { colors, isDark } = useTheme();
  const { t } = useTranslation();
  const {
    activeFocus,
    modalOpen,
    closeFocusModal,
    selectDurationMinutes,
    toggleRunning,
    resetTimer,
    finishNow,
  } = useFocusSession();

  if (!activeFocus) return null;

  const mins = Math.floor(activeFocus.secondsLeft / 60);
  const secs = activeFocus.secondsLeft % 60;
  const formattedClock = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  const progressPct =
    activeFocus.totalSeconds > 0
      ? Math.min(
          100,
          Math.max(
            0,
            Math.round(
              ((activeFocus.totalSeconds - activeFocus.secondsLeft) /
                activeFocus.totalSeconds) *
                100
            )
          )
        )
      : 0;

  return (
    <Modal
      visible={modalOpen}
      transparent
      animationType="fade"
      onRequestClose={closeFocusModal}
    >
      <View style={styles.backdrop}>
        <View
          style={[
            styles.modalCard,
            { backgroundColor: colors.containerBg, borderColor: colors.border },
          ]}
        >
          <View style={styles.headerRow}>
            <View style={styles.titleGroup}>
              <View style={[styles.iconBadge, { backgroundColor: colors.primary }]}>
                <Ionicons name="timer-outline" size={18} color="#ffffff" />
              </View>
              <Text style={[styles.modalTitle, { color: colors.text }]}>
                {String(t('focusTimer.title', { defaultValue: 'Odak Zamanlayıcısı' }))}
              </Text>
            </View>

            <TouchableOpacity
              style={[styles.closeBtn, { backgroundColor: colors.badgeBg }]}
              onPress={closeFocusModal}
              activeOpacity={0.75}
            >
              <Ionicons name="chevron-down" size={20} color={colors.text} />
            </TouchableOpacity>
          </View>

          <Text style={[styles.habitName, { color: colors.text }]} numberOfLines={2}>
            {activeFocus.habitName}
          </Text>

          <Text style={[styles.minimizeHint, { color: colors.textMuted }]}>
            {String(
              t('focusTimer.minimizeHint', {
                defaultValue:
                  'Pencereyi kapattığında kart ön plana çıkar ve saymaya devam eder.',
              })
            )}
          </Text>

          <View style={styles.presetsRow}>
            {PRESET_MINUTES.map((m) => {
              const selected = activeFocus.totalSeconds === m * 60;
              return (
                <TouchableOpacity
                  key={m}
                  style={[
                    styles.presetPill,
                    {
                      backgroundColor: selected ? colors.primary : colors.cardInnerBg,
                      borderColor: selected ? colors.primary : colors.border,
                    },
                  ]}
                  onPress={() => selectDurationMinutes(m)}
                  activeOpacity={0.75}
                >
                  <Text
                    style={[
                      styles.presetText,
                      { color: selected ? '#ffffff' : colors.textMuted },
                    ]}
                  >
                    {m} {String(t('focusTimer.min', { defaultValue: 'dk' }))}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <View
            style={[
              styles.clockBox,
              {
                backgroundColor: isDark ? 'rgba(99, 102, 241, 0.1)' : '#f8fafc',
                borderColor: colors.border,
              },
            ]}
          >
            <Text style={[styles.clockText, { color: colors.text }]}>
              {formattedClock}
            </Text>

            <View
              style={[
                styles.progressBg,
                { backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : '#e2e8f0' },
              ]}
            >
              <View
                style={[
                  styles.progressFill,
                  {
                    backgroundColor: colors.primary,
                    width: `${progressPct}%`,
                  },
                ]}
              />
            </View>
          </View>

          <View style={styles.controlsColumn}>
            <TouchableOpacity
              style={[
                styles.primaryActionBtn,
                {
                  backgroundColor: activeFocus.isRunning ? '#f59e0b' : colors.primary,
                },
              ]}
              onPress={toggleRunning}
              activeOpacity={0.85}
            >
              <Ionicons
                name={activeFocus.isRunning ? 'pause' : 'play'}
                size={18}
                color="#ffffff"
              />
              <Text style={styles.primaryActionText}>
                {activeFocus.isRunning
                  ? String(t('focusTimer.pause', { defaultValue: 'Duraklat' }))
                  : String(t('focusTimer.start', { defaultValue: 'Başlat' }))}
              </Text>
            </TouchableOpacity>

            <View style={styles.secondaryControlsRow}>
              <TouchableOpacity
                style={[
                  styles.secondaryBtn,
                  { backgroundColor: colors.cardInnerBg, borderColor: colors.border },
                ]}
                onPress={resetTimer}
                activeOpacity={0.8}
              >
                <Ionicons name="refresh" size={16} color={colors.textMuted} />
                <Text style={[styles.secondaryBtnText, { color: colors.textMuted }]}>
                  {String(t('focusTimer.reset', { defaultValue: 'Sıfırla' }))}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.secondaryBtn,
                  {
                    backgroundColor: 'rgba(16, 185, 129, 0.14)',
                    borderColor: 'rgba(16, 185, 129, 0.35)',
                  },
                ]}
                onPress={finishNow}
                activeOpacity={0.8}
              >
                <Ionicons name="checkmark-done" size={16} color="#10b981" />
                <Text style={[styles.secondaryBtnText, { color: '#10b981' }]}>
                  {String(t('focusTimer.finishNow', { defaultValue: 'Erken Bitir' }))}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(2, 6, 23, 0.72)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalCard: {
    width: '100%',
    maxWidth: 420,
    borderWidth: 1,
    borderRadius: 20,
    padding: 22,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  titleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  iconBadge: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: '800',
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  habitName: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 4,
  },
  minimizeHint: {
    fontSize: 12,
    marginBottom: 14,
  },
  presetsRow: {
    flexDirection: 'row',
    gap: 6,
    marginBottom: 16,
  },
  presetPill: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
  },
  presetText: {
    fontSize: 11,
    fontWeight: '700',
  },
  clockBox: {
    borderWidth: 1,
    borderRadius: 16,
    paddingVertical: 22,
    paddingHorizontal: 18,
    alignItems: 'center',
    marginBottom: 16,
  },
  clockText: {
    fontSize: 48,
    fontWeight: '800',
    letterSpacing: 2,
    fontVariant: ['tabular-nums'],
    marginBottom: 14,
  },
  progressBg: {
    width: '100%',
    height: 8,
    borderRadius: 10,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 10,
  },
  controlsColumn: {
    gap: 10,
  },
  primaryActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    height: 46,
    borderRadius: 12,
  },
  primaryActionText: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '700',
  },
  secondaryControlsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  secondaryBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    height: 42,
    borderRadius: 11,
    borderWidth: 1,
  },
  secondaryBtnText: {
    fontSize: 13,
    fontWeight: '700',
  },
});
