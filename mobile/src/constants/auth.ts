let sessionToken = '';

export function setAuthToken(token: string) {
  sessionToken = token;
  if (typeof window !== 'undefined' && window.localStorage) {
    window.localStorage.setItem('habittribe_token', token);
  }
}

export function getAuthToken(): string {
  if (sessionToken) return sessionToken;
  if (typeof window !== 'undefined' && window.localStorage) {
    return window.localStorage.getItem('habittribe_token') || '';
  }
  return '';
}