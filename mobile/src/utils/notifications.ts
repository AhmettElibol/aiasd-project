import { Platform, Vibration } from 'react-native';

let activeSound: any = null;

export async function startAlarmSound(loop = true): Promise<void> {
  try {
    await stopAlarmSound();
    const { Audio } = await import('expo-av');
    await Audio.setAudioModeAsync({
      allowsRecordingIOS: false,
      playsInSilentModeIOS: true,
      staysActiveInBackground: true,
      shouldDuckAndroid: false,
    });
    const alarmAsset = require('../../assets/sounds/alarm_chime.wav');
    const { sound } = await Audio.Sound.createAsync(alarmAsset, {
      shouldPlay: true,
      isLooping: loop,
      volume: 1.0,
    });
    activeSound = sound;
    if (Platform.OS !== 'web') {
      Vibration.vibrate([0, 600, 400, 600], loop);
    }
  } catch {
    if (Platform.OS !== 'web') {
      Vibration.vibrate([0, 700, 400, 700], false);
    }
  }
}

export async function stopAlarmSound(): Promise<void> {
  try {
    if (Platform.OS !== 'web') {
      Vibration.cancel();
    }
    if (activeSound) {
      await activeSound.stopAsync();
      await activeSound.unloadAsync();
      activeSound = null;
    }
  } catch {
    activeSound = null;
  }
}

export async function ensureNotificationChannel(): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  try {
    const Notifications = await import('expo-notifications');
    Notifications.setNotificationHandler({
      handleNotification: async () => ({
        shouldShowBanner: true,
        shouldShowList: true,
        shouldPlaySound: true,
        shouldSetBadge: false,
      }),
    });

    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;
    if (existingStatus !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }
    if (finalStatus !== 'granted') return false;

    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('habit-alarms-max', {
        name: 'HabitTribe Alarms',
        importance: Notifications.AndroidImportance.MAX,
        vibrationPattern: [0, 600, 300, 600],
        lightColor: '#6366f1',
        sound: 'default',
        enableVibrate: true,
      });
    }
    return true;
  } catch {
    return false;
  }
}

export async function triggerImmediateAlarmNotification(
  title: string,
  body: string
): Promise<void> {
  if (Platform.OS === 'web') return;
  try {
    const ok = await ensureNotificationChannel();
    if (!ok) return;
    const Notifications = await import('expo-notifications');
    await Notifications.scheduleNotificationAsync({
      content: {
        title,
        body,
        sound: 'default',
        priority: Notifications.AndroidNotificationPriority.MAX,
      },
      trigger: null,
    });
  } catch {
    // Sessizce yoksay
  }
}

export async function scheduleHabitReminder(
  habitId: string,
  title: string,
  timeStr: string
): Promise<boolean> {
  if (!timeStr || !/^([01]\d|2[0-3]):([0-5]\d)$/.test(timeStr.trim())) {
    return false;
  }
  if (Platform.OS === 'web') return false;

  try {
    const ok = await ensureNotificationChannel();
    if (!ok) return false;

    const Notifications = await import('expo-notifications');
    await cancelHabitReminder(habitId);

    const [hourStr, minuteStr] = timeStr.trim().split(':');
    const hour = Number(hourStr);
    const minute = Number(minuteStr);

    await Notifications.scheduleNotificationAsync({
      identifier: `habit-reminder-${habitId}`,
      content: {
        title: `HabitTribe Alarm ? ${timeStr.trim()}`,
        body: title,
        sound: 'default',
        priority: Notifications.AndroidNotificationPriority.MAX,
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DAILY,
        hour,
        minute,
        channelId: 'habit-alarms-max',
      },
    });
    return true;
  } catch {
    return false;
  }
}

export async function cancelHabitReminder(habitId: string): Promise<void> {
  if (Platform.OS === 'web') return;
  try {
    const Notifications = await import('expo-notifications');
    await Notifications.cancelScheduledNotificationAsync(`habit-reminder-${habitId}`);
  } catch {
    // Sessizce yoksay
  }
}
