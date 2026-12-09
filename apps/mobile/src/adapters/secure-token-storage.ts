import * as SecureStore from "expo-secure-store";
import type { AuthTokens, IAuthTokenStorage } from "@ustorent/shared";

const ACCESS_TOKEN_KEY = "ustorent.jwt.access";
const REFRESH_TOKEN_KEY = "ustorent.jwt.refresh";

/**
 * Мобильный адаптер хранения JWT строго в аппаратном Keychain (iOS) / Keystore (Android)
 * через Expo SecureStore (никакого AsyncStorage для токенов!).
 */
export class ExpoSecureTokenStorage implements IAuthTokenStorage {
  public async getAccessToken(): Promise<string | null> {
    return SecureStore.getItemAsync(ACCESS_TOKEN_KEY);
  }

  public async getRefreshToken(): Promise<string | null> {
    return SecureStore.getItemAsync(REFRESH_TOKEN_KEY);
  }

  public async setTokens(tokens: AuthTokens): Promise<void> {
    await Promise.all([
      SecureStore.setItemAsync(ACCESS_TOKEN_KEY, tokens.accessToken, {
        keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
      }),
      SecureStore.setItemAsync(REFRESH_TOKEN_KEY, tokens.refreshToken, {
        keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
      }),
    ]);
  }

  public async clearTokens(): Promise<void> {
    await Promise.all([
      SecureStore.deleteItemAsync(ACCESS_TOKEN_KEY),
      SecureStore.deleteItemAsync(REFRESH_TOKEN_KEY),
    ]);
  }
}
