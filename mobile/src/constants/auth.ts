export const API_URL = (
  process.env.EXPO_PUBLIC_API_URL || 'https://aiasd-project-hlx6.onrender.com'
).replace(/\/+$/, '');
export const API_BASE_URL = API_URL;

export interface AuthUser {
  id?: number;
  username: string;
  full_name: string;
  email: string;
  avatar_url?: string | null;
}

let sessionToken = '';
let currentUser: AuthUser | null = null;

export function setAuthToken(token: string) {
  sessionToken = token;
  if (typeof window !== 'undefined' && window.localStorage) {
    if (token) {
      window.localStorage.setItem('habittribe_token', token);
    } else {
      window.localStorage.removeItem('habittribe_token');
    }
  }
}

export function getAuthToken(): string {
  if (sessionToken) return sessionToken;
  if (typeof window !== 'undefined' && window.localStorage) {
    return window.localStorage.getItem('habittribe_token') || '';
  }
  return '';
}

export function setAuthUser(user: AuthUser | null) {
  currentUser = user;
  if (typeof window !== 'undefined' && window.localStorage) {
    if (user) {
      window.localStorage.setItem('habittribe_user', JSON.stringify(user));
    } else {
      window.localStorage.removeItem('habittribe_user');
    }
  }
}

export function getAuthUser(): AuthUser | null {
  if (currentUser) return currentUser;
  if (typeof window !== 'undefined' && window.localStorage) {
    const raw = window.localStorage.getItem('habittribe_user');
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
    avatarUrl.startsWith('file://')
  ) {
    return avatarUrl;
  }
  return `${API_URL}${avatarUrl}`;
}