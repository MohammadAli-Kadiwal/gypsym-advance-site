/**
 * Centralized API Client Configuration for Public Web Application
 * Environment-driven with strict runtime validation.
 */

export const getApiBaseUrl = (): string => {
  // 1. In browser runtime, inspect current host
  if (typeof window !== 'undefined' && window.location?.hostname) {
    const currentHost = window.location.hostname;
    const protocol = window.location.protocol === 'https:' ? 'https:' : 'http:';

    // If accessing from local machine or private LAN
    if (
      currentHost === 'localhost' ||
      currentHost === '127.0.0.1' ||
      currentHost === '[::1]' ||
      currentHost.startsWith('192.168.') ||
      currentHost.startsWith('10.') ||
      currentHost.startsWith('172.') ||
      currentHost.endsWith('.local')
    ) {
      const apiPort = process.env.NEXT_PUBLIC_API_PORT || '4000';
      return `${protocol}//${currentHost}:${apiPort}/api/v1`;
    }

    // If on production domain, always use same-origin to avoid cross-origin CORS preflight & www/apex redirects
    if (currentHost.includes('gypsym.com')) {
      return `${protocol}//${currentHost}/api/v1`;
    }
  }

  // 2. Server-side (SSR / Node.js runtime)
  const envUrl = process.env.INTERNAL_API_URL || process.env.NEXT_PUBLIC_API_URL;
  if (envUrl && !envUrl.includes('api.gypsym.com')) {
    return envUrl.replace('localhost', '127.0.0.1').replace(/\/+$/, '');
  }

  // Safe default for local / production SSR execution
  const fallbackPort = process.env.NODE_ENV === 'production' ? '3004' : '4000';
  return `http://127.0.0.1:${fallbackPort}/api/v1`;
};

export const API_CONFIG = {
  get baseURL() {
    return getApiBaseUrl();
  },
  timeout: {
    default: 15000, // 15 seconds for general public API calls
    upload: 60000,  // 60 seconds for inquiries with attachments
    download: 30000,
  },
  headers: {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
  },
  withCredentials: true,
} as const;
