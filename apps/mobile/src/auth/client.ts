import { expoClient } from '@better-auth/expo/client';
import { createAuthClient } from 'better-auth/react';
import * as SecureStore from 'expo-secure-store';

import { getApiEnv, type ApiEnv } from '../api/env.ts';

export const AUTH_STORAGE_PREFIX = 'sequence.auth';
export const AUTH_BASE_PATH = '/api/auth';
export const AUTH_SECURE_STORE_KEYS = [
  `${AUTH_STORAGE_PREFIX}_cookie`,
  `${AUTH_STORAGE_PREFIX}_session_data`,
] as const;

export const secureStoreSessionStorage = {
  getItem: (key: string) => SecureStore.getItem(key),
  getItemAsync: (key: string) => SecureStore.getItemAsync(key),
  setItem: (key: string, value: string) => SecureStore.setItem(key, value),
  setItemAsync: (key: string, value: string) =>
    SecureStore.setItemAsync(key, value),
};

export function getAuthBaseURL(env: ApiEnv = getApiEnv()) {
  return `${env.apiUrl.replace(/\/+$/, '')}${AUTH_BASE_PATH}`;
}

export function createAuthClientConfig(env: ApiEnv = getApiEnv()) {
  return {
    baseURL: getAuthBaseURL(env),
    plugins: [
      expoClient({
        scheme: 'sequence',
        storage: secureStoreSessionStorage,
        storagePrefix: AUTH_STORAGE_PREFIX,
      }),
    ],
  };
}

export const authClient = createAuthClient(createAuthClientConfig());

export const { useSession, signIn, signUp, signOut, getCookie } = authClient;
