import { api } from '@/lib/api';

export interface LoginPayload {
  email: string;
  password: string;
}

export interface LoginResponse {
  token?: string;
  user?: any;
  requiresTwoFactor?: boolean;
  challengeToken?: string;
  emailMasked?: string;
  expiresInSeconds?: number;
}

export const authService = {
  /**
   * Enterprise admin login (returns 2FA challenge or session)
   */
  async login(payload: LoginPayload): Promise<LoginResponse> {
    return api.post<LoginResponse>('/auth/login', payload, { skipAuth: true });
  },

  /**
   * Complete 2FA login with 6-digit Email OTP
   */
  async verifyLogin2fa(challengeToken: string, otp: string): Promise<LoginResponse> {
    return api.post<LoginResponse>(
      '/auth/login/verify-2fa',
      { challengeToken, otp },
      { skipAuth: true }
    );
  },

  /**
   * Resend 2FA Email OTP
   */
  async resendLogin2fa(challengeToken: string): Promise<LoginResponse> {
    return api.post<LoginResponse>(
      '/auth/login/resend-2fa',
      { challengeToken },
      { skipAuth: true }
    );
  },

  /**
   * Request 6-digit Email OTP for Forgot Password
   */
  async forgotPassword(email: string): Promise<{ success: boolean; message: string }> {
    return api.post<{ success: boolean; message: string }>(
      '/auth/forgot-password',
      { email },
      { skipAuth: true }
    );
  },

  /**
   * Verify Email OTP and set new password
   */
  async resetPassword(payload: {
    email: string;
    otp: string;
    newPassword: string;
  }): Promise<{ success: boolean; message: string }> {
    return api.post<{ success: boolean; message: string }>(
      '/auth/reset-password',
      payload,
      { skipAuth: true }
    );
  },

  /**
   * Enterprise admin logout
   */
  async logout(): Promise<void> {
    return api.post<void>('/auth/logout');
  },

  /**
   * Validate token and fetch current authenticated admin user profile
   */
  async getMe(): Promise<any> {
    return api.get<any>('/auth/me');
  },

  /**
   * Security settings (Rate limits, lockout thresholds, max payload)
   */
  async getSecuritySettings(): Promise<any> {
    return api.get<any>('/auth/security-settings');
  },

  async updateSecuritySettings(data: any): Promise<any> {
    return api.patch<any>('/auth/security-settings', data);
  },

  /**
   * Blocked IPs management
   */
  async getBlockedIps(): Promise<any[]> {
    return api.get<any[]>('/auth/blocked-ips');
  },

  async unblockIp(ip: string): Promise<any> {
    return api.post<any>('/auth/unblock-ip', { ip });
  },
};
