export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

/**
 * Outbound Port хранения JWT-токенов:
 * - На Web: используется Cookie-сессия (HttpOnly; Secure; SameSite=Lax), клиентский JS не читает токены.
 * - На Mobile (Expo): адаптер поверх Expo SecureStore (Keychain / Android Keystore).
 */
export interface IAuthTokenStorage {
  getAccessToken(): Promise<string | null>;
  getRefreshToken(): Promise<string | null>;
  setTokens(tokens: AuthTokens): Promise<void>;
  clearTokens(): Promise<void>;
}
