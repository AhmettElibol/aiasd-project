import React, { useEffect, useRef, useState } from 'react';
import {
  Alert,
  AlertButton,
  Animated,
  Modal,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../context/ThemeContext';

interface AlertState {
  visible: boolean;
  title: string;
  message?: string;
  buttons?: AlertButton[];
}

export function HabitAlertHost() {
  const { colors, isDark } = useTheme();
  const { t } = useTranslation();
  const [state, setState] = useState<AlertState>({
    visible: false,
    title: '',
    message: '',
    buttons: undefined,
  });

  const scaleAnim = useRef(new Animated.Value(0.88)).current;
  const opacityAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const origAlert = Alert.alert;
    (Alert as any).alert = (
      title: string,
      message?: string,
      buttons?: AlertButton[]
    ) => {
      setState({
        visible: true,
        title: title || '',
        message,
        buttons,
      });
    };
    return () => {
      Alert.alert = origAlert;
    };
  }, []);

  useEffect(() => {
    if (state.visible) {
      scaleAnim.setValue(0.88);
      opacityAnim.setValue(0);
      Animated.parallel([
        Animated.spring(scaleAnim, {
          toValue: 1,
          friction: 7,
          tension: 65,
          useNativeDriver: true,
        }),
        Animated.timing(opacityAnim, {
          toValue: 1,
          duration: 180,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [state.visible, scaleAnim, opacityAnim]);

  const handleClose = (btn?: AlertButton) => {
    Animated.timing(opacityAnim, {
      toValue: 0,
      duration: 130,
      useNativeDriver: true,
    }).start(() => {
      setState((prev) => ({ ...prev, visible: false }));
      if (btn?.onPress) {
        setTimeout(() => btn.onPress?.(), 40);
      }
    });
  };

  if (!state.visible) return null;

  const partyEmoji = String.fromCodePoint(0x1f389);
  const isCelebration =
    state.title.includes(partyEmoji) ||
    state.title.includes('✓') ||
    state.title.includes('✅');

  const hasDestructive = state.buttons?.some((b) => b.style === 'destructive');
  const isError =
    !isCelebration &&
    !hasDestructive &&
    /hata|error|fehler|erreur|خطأ|gerekli|required|erforderlich|requise|مطلوب/i.test(
      state.title
    );

  const badgeBg = isCelebration
    ? 'rgba(16, 185, 129, 0.16)'
    : hasDestructive || isError
    ? 'rgba(239, 68, 68, 0.15)'
    : 'rgba(99, 102, 241, 0.16)';

  const badgeBorder = isCelebration
    ? 'rgba(16, 185, 129, 0.38)'
    : hasDestructive || isError
    ? 'rgba(239, 68, 68, 0.35)'
    : 'rgba(99, 102, 241, 0.38)';

  const iconName: any = isCelebration
    ? 'sparkles'
    : hasDestructive
    ? 'log-out-outline'
    : isError
    ? 'alert-circle'
    : 'information-circle';

  const iconColor = isCelebration
    ? '#10b981'
    : hasDestructive || isError
    ? '#ef4444'
    : colors.primary;

  const displayTitle = isCelebration
    ? t('common.awesome', 'Harika!')
    : state.title;

  const cleanMessage = state.message
    ? state.message.replace(/^["']|["']$/g, '')
    : '';

  const actionButtons: AlertButton[] =
    state.buttons && state.buttons.length > 0
      ? state.buttons
      : [{ text: t('common.ok', 'Tamam') }];

  return (
    <Modal
      transparent
      visible={state.visible}
      animationType="none"
      statusBarTranslucent
      onRequestClose={() => handleClose()}
    >
      <Animated.View
        style={[
          styles.backdrop,
          {
            opacity: opacityAnim,
            backgroundColor: isDark
              ? 'rgba(3, 7, 18, 0.78)'
              : 'rgba(15, 23, 42, 0.55)',
          },
        ]}
      >
        <Animated.View
          style={[
            styles.dialogCard,
            {
              backgroundColor: colors.containerBg,
              borderColor: colors.border,
              transform: [{ scale: scaleAnim }],
            },
          ]}
        >
          <View
            style={[
              styles.iconRing,
              { backgroundColor: badgeBg, borderColor: badgeBorder },
            ]}
          >
            <Ionicons name={iconName} size={30} color={iconColor} />
          </View>

          <Text style={[styles.title, { color: colors.text }]}>
            {displayTitle}
          </Text>

          {cleanMessage ? (
            <Text style={[styles.message, { color: colors.textMuted }]}>
              {cleanMessage}
            </Text>
          ) : null}

          <View
            style={[
              styles.btnRow,
              actionButtons.length > 1 && styles.btnRowMulti,
            ]}
          >
            {actionButtons.map((btn, index) => {
              const isCancel = btn.style === 'cancel';
              const isDestructive = btn.style === 'destructive';
              const btnLabel =
                btn.text === 'OK'
                  ? t('common.ok', 'Tamam')
                  : btn.text || t('common.ok', 'Tamam');

              return (
                <TouchableOpacity
                  key={index}
                  activeOpacity={0.82}
                  onPress={() => handleClose(btn)}
                  style={[
                    styles.actionBtn,
                    actionButtons.length > 1 && { flex: 1 },
                    isCancel
                      ? {
                          backgroundColor: colors.cardInnerBg,
                          borderWidth: 1,
                          borderColor: colors.border,
                        }
                      : isDestructive
                      ? { backgroundColor: '#ef4444' }
                      : { backgroundColor: colors.primary },
                  ]}
                >
                  <Text
                    style={[
                      styles.actionBtnText,
                      { color: isCancel ? colors.textMuted : '#ffffff' },
                    ]}
                  >
                    {btnLabel}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </Animated.View>
      </Animated.View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 26,
  },
  dialogCard: {
    width: '100%',
    maxWidth: 340,
    borderRadius: 24,
    borderWidth: 1,
    paddingHorizontal: 22,
    paddingTop: 26,
    paddingBottom: 20,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 14 },
    shadowOpacity: 0.28,
    shadowRadius: 24,
    elevation: 14,
  },
  iconRing: {
    width: 62,
    height: 62,
    borderRadius: 20,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  title: {
    fontSize: 20,
    fontWeight: '800',
    textAlign: 'center',
    marginBottom: 6,
  },
  message: {
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
    marginBottom: 20,
  },
  btnRow: {
    width: '100%',
    marginTop: 4,
  },
  btnRowMulti: {
    flexDirection: 'row',
    gap: 10,
  },
  actionBtn: {
    height: 46,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 18,
  },
  actionBtnText: {
    fontSize: 15,
    fontWeight: '700',
  },
});
