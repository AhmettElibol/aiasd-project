import AsyncStorage from '@react-native-async-storage/async-storage';

export const API_URL = (
  process.env.EXPO_PUBLIC_API_URL || 'https://aiasd-project-hlx6.onrender.com'
).replace(/\/+$/, '');
export const API_BASE_URL = API_URL;
export const PRIVACY_POLICY_URL = `${API_URL}/privacy`;

const TOKEN_KEY = 'habittribe_token';
const USER_KEY = 'habittribe_user';
const PRIVACY_KEY = 'habittribe_privacy_accepted';
const AI_CONSENT_KEY = 'habittribe_ai_consent';

export interface AuthUser {
  id?: number;
  username: string;
  full_name: string;
  email: string;
  avatar_url?: string | null;
}

let sessionToken = '';
let currentUser: AuthUser | null = null;
let privacyAcceptedCache = false;
let aiConsentAcceptedCache = false;
let hydrated = false;

export async function hydrateAuthStorage(): Promise<void> {
  if (hydrated) return;
  try {
    const entries = await AsyncStorage.multiGet([
      TOKEN_KEY,
      USER_KEY,
      PRIVACY_KEY,
      AI_CONSENT_KEY,
    ]);
    for (const [key, val] of entries) {
      if (!val) continue;
      if (key === TOKEN_KEY) sessionToken = val;
      if (key === USER_KEY) {
        try {
          currentUser = JSON.parse(val) as AuthUser;
        } catch {}
      }
      if (key === PRIVACY_KEY && val === 'true') privacyAcceptedCache = true;
      if (key === AI_CONSENT_KEY && val === 'true') aiConsentAcceptedCache = true;
    }
  } catch {
    if (typeof window !== 'undefined' && window.localStorage) {
      sessionToken = window.localStorage.getItem(TOKEN_KEY) || '';
      privacyAcceptedCache = window.localStorage.getItem(PRIVACY_KEY) === 'true';
      aiConsentAcceptedCache = window.localStorage.getItem(AI_CONSENT_KEY) === 'true';
    }
  } finally {
    hydrated = true;
  }
}

export function setAuthToken(token: string) {
  sessionToken = token;
  if (typeof window !== 'undefined' && window.localStorage) {
    if (token) window.localStorage.setItem(TOKEN_KEY, token);
    else window.localStorage.removeItem(TOKEN_KEY);
  }
  if (token) {
    AsyncStorage.setItem(TOKEN_KEY, token).catch(() => {});
  } else {
    AsyncStorage.removeItem(TOKEN_KEY).catch(() => {});
  }
}

export function getAuthToken(): string {
  if (sessionToken) return sessionToken;
  if (typeof window !== 'undefined' && window.localStorage) {
    return window.localStorage.getItem(TOKEN_KEY) || '';
  }
  return '';
}

export function setAuthUser(user: AuthUser | null) {
  currentUser = user;
  if (typeof window !== 'undefined' && window.localStorage) {
    if (user) window.localStorage.setItem(USER_KEY, JSON.stringify(user));
    else window.localStorage.removeItem(USER_KEY);
  }
  if (user) {
    AsyncStorage.setItem(USER_KEY, JSON.stringify(user)).catch(() => {});
  } else {
    AsyncStorage.removeItem(USER_KEY).catch(() => {});
  }
}

export function getAuthUser(): AuthUser | null {
  if (currentUser) return currentUser;
  if (typeof window !== 'undefined' && window.localStorage) {
    const raw = window.localStorage.getItem(USER_KEY);
    if (raw) {
      try {
        currentUser = JSON.parse(raw) as AuthUser;
        return currentUser;
      } catch {
        return null;
      }
    }
  }
  return null;
}

export function isPrivacyAccepted(): boolean {
  if (privacyAcceptedCache) return true;
  if (typeof window !== 'undefined' && window.localStorage) {
    return window.localStorage.getItem(PRIVACY_KEY) === 'true';
  }
  return false;
}

export function setPrivacyAccepted(accepted: boolean) {
  privacyAcceptedCache = accepted;
  if (typeof window !== 'undefined' && window.localStorage) {
    if (accepted) window.localStorage.setItem(PRIVACY_KEY, 'true');
    else window.localStorage.removeItem(PRIVACY_KEY);
  }
  if (accepted) {
    AsyncStorage.setItem(PRIVACY_KEY, 'true').catch(() => {});
  } else {
    AsyncStorage.removeItem(PRIVACY_KEY).catch(() => {});
  }
}

export function isAiConsentAccepted(): boolean {
  if (aiConsentAcceptedCache) return true;
  if (typeof window !== 'undefined' && window.localStorage) {
    return window.localStorage.getItem(AI_CONSENT_KEY) === 'true';
  }
  return false;
}

export function setAiConsentAccepted(accepted: boolean) {
  aiConsentAcceptedCache = accepted;
  if (typeof window !== 'undefined' && window.localStorage) {
    if (accepted) window.localStorage.setItem(AI_CONSENT_KEY, 'true');
    else window.localStorage.removeItem(AI_CONSENT_KEY);
  }
  if (accepted) {
    AsyncStorage.setItem(AI_CONSENT_KEY, 'true').catch(() => {});
  } else {
    AsyncStorage.removeItem(AI_CONSENT_KEY).catch(() => {});
  }
}

export const getUser = getAuthUser;
export const setUser = setAuthUser;

export function clearAuth() {
  setAuthToken('');
  setAuthUser(null);
}

export function resolveAvatarUri(avatarUrl?: string | null): string | null {
  if (!avatarUrl) return null;
  if (
    avatarUrl.startsWith('http://') ||
    avatarUrl.startsWith('https://') ||
    avatarUrl.startsWith('file://') ||
    avatarUrl.startsWith('data:')
  ) {
    return avatarUrl;
  }
  return `${API_URL}${avatarUrl}`;
}
