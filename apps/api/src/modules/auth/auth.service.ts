import { Injectable, Logger, UnauthorizedException, BadRequestException, HttpException, HttpStatus } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../../database/prisma.service';
import { EmailService } from '../email/email.service';
import * as crypto from 'crypto';
import * as util from 'util';

const scryptAsync = util.promisify(crypto.scrypt);

export interface LoginDto {
  email: string;
  password: string;
}

export interface TwoFactorChallengeResponse {
  requiresTwoFactor: true;
  challengeToken: string;
  emailMasked: string;
  expiresInSeconds: number;
}

export interface AuthResponse {
  token: string;
  expiresAt: string;
  user: {
    id: string;
    email: string;
    firstName: string;
    lastName: string;
    name: string;
    role: string;
    permissions: string[];
  };
}

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  // In-memory rate limiting and brute force tracking: key -> { count, lockedUntil }
  private readonly failedAttempts = new Map<string, { count: number; lockedUntil: number }>();

  // In-memory cache for fast session verification and WAN DB resilience
  private readonly sessionCache = new Map<string, { user: any; expiresAt: number }>();

  /**
   * Helper to retry DB operations against transient network/connection dropouts
   */
  private async executeWithRetry<T>(fn: () => Promise<T>, retries = 2, delayMs = 300): Promise<T> {
    let lastError: any;
    for (let attempt = 0; attempt <= retries; attempt++) {
      try {
        return await fn();
      } catch (err: any) {
        lastError = err;
        const msg = String(err?.message || '').toLowerCase();
        const isConnError =
          msg.includes("can't reach database server") ||
          msg.includes('connection') ||
          msg.includes('timeout') ||
          msg.includes('econnrefused') ||
          msg.includes('socket') ||
          msg.includes('closed') ||
          msg.includes('connection_limit');

        if (!isConnError || attempt === retries) {
          throw err;
        }
        this.logger.warn(`Database connection retry attempt ${attempt + 1}/${retries}...`);
        await new Promise((resolve) => setTimeout(resolve, delayMs * (attempt + 1)));
      }
    }
    throw lastError;
  }

  constructor(
    private readonly prisma: PrismaService,
    private readonly configService: ConfigService,
    private readonly emailService: EmailService,
  ) {}

  private getJwtSecret(): string {
    const secret =
      this.configService.get<string>('auth.jwtAccessSecret') ||
      process.env.JWT_ACCESS_SECRET ||
      process.env.JWT_SECRET;
    if (!secret || secret.length < 32) {
      throw new Error(
        'FATAL: JWT_ACCESS_SECRET must be configured in environment variables and be at least 32 characters long.'
      );
    }
    return secret;
  }

  /**
   * Sign HS256 JWT Token using Node.js crypto.
   */
  private signJwt(payload: any): string {
    const secret = this.getJwtSecret();
    const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
    const body = Buffer.from(JSON.stringify(payload)).toString('base64url');
    const signature = crypto.createHmac('sha256', secret).update(`${header}.${body}`).digest('base64url');
    return `${header}.${body}.${signature}`;
  }

  /**
   * Verify and decode HS256 JWT Token.
   */
  private verifyJwt<T = any>(token: string): T | null {
    try {
      const parts = token.split('.');
      if (parts.length !== 3) return null;
      const headerB64 = parts[0]!;
      const bodyB64 = parts[1]!;
      const signature = parts[2]!;
      const secret = this.getJwtSecret();
      const expectedSig = crypto.createHmac('sha256', secret).update(`${headerB64}.${bodyB64}`).digest('base64url');
      if (signature !== expectedSig) return null;

      const payload = JSON.parse(Buffer.from(bodyB64, 'base64url').toString('utf8'));
      if (payload.exp && Date.now() >= payload.exp * 1000) {
        return null; // expired
      }
      return payload as T;
    } catch {
      return null;
    }
  }

  /**
   * Secure password verification using asynchronous scrypt.
   */
  private async verifyPassword(password: string, hash: string): Promise<boolean> {
    if (!password || !hash) return false;
    const parts = hash.split(':');
    if (parts.length === 3 && parts[0] === 'scrypt') {
      const salt = parts[1]!;
      const keyHex = parts[2]!;
      try {
        const derivedKey = (await scryptAsync(password, salt, 64)) as Buffer;
        return crypto.timingSafeEqual(Buffer.from(keyHex, 'hex'), derivedKey);
      } catch {
        return false;
      }
    }
    return false;
  }

  private async hashPassword(password: string): Promise<string> {
    const salt = crypto.randomBytes(16).toString('hex');
    const derivedKey = (await scryptAsync(password, salt, 64)) as Buffer;
    return `scrypt:${salt}:${derivedKey.toString('hex')}`;
  }

  private hashOtpCode(challengeId: string, otp: string): string {
    return crypto.createHash('sha256').update(`${challengeId}:${otp.trim()}`).digest('hex');
  }

  private verifyOtpHash(challengeId: string, otp: string, expectedHash: string): boolean {
    try {
      const actualHash = this.hashOtpCode(challengeId, otp);
      return crypto.timingSafeEqual(Buffer.from(actualHash, 'hex'), Buffer.from(expectedHash, 'hex'));
    } catch {
      return false;
    }
  }

  private maskEmail(email: string): string {
    const [local, domain] = email.split('@');
    if (!local || !domain) return '***';
    const visible = local.slice(0, Math.min(2, local.length));
    return `${visible}${'*'.repeat(Math.max(2, local.length - visible.length))}@${domain}`;
  }

  private generateSixDigitOtp(): string {
    return String(crypto.randomInt(100000, 1000000));
  }

  private async sendOtpEmail(
    email: string,
    firstName: string,
    otp: string,
    purpose: 'LOGIN_2FA' | 'FORGOT_PASSWORD',
  ): Promise<void> {
    const isReset = purpose === 'FORGOT_PASSWORD';
    const subject = isReset
      ? 'Gypsym Admin — Password Reset Verification Code (OTP)'
      : 'Gypsym Admin — Two-Factor Login Verification Code (OTP)';
    const heading = isReset ? 'Password Reset Verification' : 'Two-Factor Login Verification';
    const intro = isReset
      ? 'We received a request to reset your Gypsym Admin Workstation password. Use the 6-digit verification code below to complete your password reset:'
      : 'Use the 6-digit verification code below to complete your sign-in to the Gypsym Admin Workstation:';

    const html = `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 520px; margin: 0 auto; padding: 32px 24px; background: #ffffff; border: 1px solid #e2e8f0; border-radius: 16px;">
        <div style="font-size: 12px; font-weight: 700; letter-spacing: 0.12em; text-transform: uppercase; color: #64748b; margin-bottom: 8px;">Gypsym Enterprise Security</div>
        <h1 style="font-size: 22px; font-weight: 800; color: #0f172a; margin: 0 0 12px;">${heading}</h1>
        <p style="font-size: 14px; line-height: 1.6; color: #334155; margin: 0 0 24px;">Hello ${firstName || 'Administrator'},<br/><br/>${intro}</p>
        <div style="background: #0f172a; color: #ffffff; font-family: monospace; font-size: 32px; font-weight: 800; letter-spacing: 0.35em; text-align: center; padding: 18px 24px; border-radius: 12px; margin-bottom: 24px;">
          ${otp}
        </div>
        <p style="font-size: 12px; line-height: 1.6; color: #64748b; margin: 0;">
          This code expires in <strong>10 minutes</strong> and can only be used once. If you did not request this code, please ignore this email or contact your system administrator immediately.
        </p>
      </div>
    `;

    const text = `${heading}\n\nYour 6-digit OTP code is: ${otp}\n\nThis code expires in 10 minutes.`;

    await this.emailService.sendGenericEmail({
      to: email,
      subject,
      html,
      text,
    });
  }

  /**
   * Fetch dynamic security and brute-force protection configuration from database
   */
  async getSecurityConfig(): Promise<{
    maxFailedAttempts: number;
    lockoutDurationMinutes: number;
    sessionExpiryDays: number;
    ipBlockEnabled: boolean;
  }> {
    try {
      const setting = await this.prisma.siteSetting.findUnique({
        where: { key: 'security:auth_protection' },
      });
      const val = setting?.value as any;
      return {
        maxFailedAttempts: Math.max(1, Number(val?.maxFailedAttempts) || 5),
        lockoutDurationMinutes: Math.max(1, Number(val?.lockoutDurationMinutes) || 15),
        sessionExpiryDays: Math.max(1, Number(val?.sessionExpiryDays) || 7),
        ipBlockEnabled: val?.ipBlockEnabled !== false,
      };
    } catch {
      return {
        maxFailedAttempts: 5,
        lockoutDurationMinutes: 15,
        sessionExpiryDays: 7,
        ipBlockEnabled: true,
      };
    }
  }

  /**
   * Save dynamic security and brute-force protection configuration to database
   */
  async updateSecurityConfig(data: any) {
    const config = {
      maxFailedAttempts: Math.max(1, Number(data.maxFailedAttempts) || 5),
      lockoutDurationMinutes: Math.max(1, Number(data.lockoutDurationMinutes) || 15),
      sessionExpiryDays: Math.max(1, Number(data.sessionExpiryDays) || 7),
      ipBlockEnabled: data.ipBlockEnabled !== false,
    };

    const existing = await this.prisma.siteSetting.findUnique({
      where: { key: 'security:auth_protection' },
    });

    if (existing) {
      await this.prisma.siteSetting.update({
        where: { key: 'security:auth_protection' },
        data: { value: config, category: 'security', isPublic: false },
      });
    } else {
      await this.prisma.siteSetting.create({
        data: {
          key: 'security:auth_protection',
          category: 'security',
          value: config,
          isPublic: false,
        },
      });
    }

    this.logger.log(`Security configuration updated: maxAttempts=${config.maxFailedAttempts}, lockoutMinutes=${config.lockoutDurationMinutes}, sessionDays=${config.sessionExpiryDays}`);
    return config;
  }

  /**
   * Retrieve list of currently locked out IP addresses
   */
  getBlockedIps(): Array<{ ip: string; failedCount: number; lockedUntil: string; remainingMinutes: number }> {
    const now = Date.now();
    const result: Array<{ ip: string; failedCount: number; lockedUntil: string; remainingMinutes: number }> = [];

    for (const [key, record] of this.failedAttempts.entries()) {
      if (key.startsWith('ip_') && record.lockedUntil > now) {
        const ip = key.replace('ip_', '');
        const remainingMinutes = Math.ceil((record.lockedUntil - now) / (60 * 1000));
        result.push({
          ip,
          failedCount: record.count,
          lockedUntil: new Date(record.lockedUntil).toISOString(),
          remainingMinutes,
        });
      }
    }
    return result;
  }

  /**
   * Administrator action to unblock a specific IP address
   */
  unblockIp(ip: string): boolean {
    const cleanIp = (ip ? ip.split(',')[0] || 'unknown_ip' : 'unknown_ip').trim();
    const key = `ip_${cleanIp}`;
    const deleted = this.failedAttempts.delete(key);
    this.logger.log(`[Security Action] Administrator unblocked IP address: ${cleanIp}`);
    return deleted;
  }

  private recordFailedAttempt(ip: string, maxAttempts: number, lockoutMinutes: number) {
    const now = Date.now();
    const cleanIp = (ip ? ip.split(',')[0] || 'unknown_ip' : 'unknown_ip').trim();
    const key = `ip_${cleanIp}`;

    const record = this.failedAttempts.get(key) || { count: 0, lockedUntil: 0 };
    record.count += 1;
    if (record.count >= maxAttempts) {
      record.lockedUntil = now + lockoutMinutes * 60 * 1000;
      this.logger.warn(`[Security Alert] IP ${cleanIp} exceeded ${maxAttempts} failed login attempts. Blocked for ${lockoutMinutes} minutes.`);
    }
    this.failedAttempts.set(key, record);
    return record.count;
  }

  /**
   * Authenticate user with Email & Password, then issue an Email OTP 2FA challenge.
   */
  async login(
    dto: LoginDto,
    meta?: { ipAddress?: string; userAgent?: string }
  ): Promise<TwoFactorChallengeResponse> {
    const email = (dto.email || '').trim().toLowerCase();
    const password = dto.password || '';
    const rawIp = meta?.ipAddress || 'unknown_ip';
    const clientIp = (rawIp.split(',')[0] || 'unknown_ip').trim();
    const ipKey = `ip_${clientIp}`;

    const security = await this.getSecurityConfig();

    // 1. Check IP brute-force lockout
    if (security.ipBlockEnabled) {
      const ipRecord = this.failedAttempts.get(ipKey);
      if (ipRecord && ipRecord.lockedUntil > Date.now()) {
        const remainingMinutes = Math.ceil((ipRecord.lockedUntil - Date.now()) / (60 * 1000));
        throw new HttpException(
          `Security Alert: Your IP address (${clientIp}) has been temporarily blocked due to ${security.maxFailedAttempts} consecutive failed password attempts. Access is locked for ${remainingMinutes} more minute(s). Please try again later or contact your administrator.`,
          HttpStatus.TOO_MANY_REQUESTS
        );
      }
    }

    if (!email || !password) {
      throw new BadRequestException('Email and password are required.');
    }

    const user = await this.prisma.user.findFirst({
      where: {
        email: { equals: email, mode: 'insensitive' },
        deletedAt: null,
      },
      include: {
        userRoles: {
          include: {
            role: {
              include: {
                rolePermissions: {
                  include: {
                    permission: true,
                  },
                },
              },
            },
          },
        },
      },
    });

    if (!user) {
      const currentFailures = this.recordFailedAttempt(clientIp, security.maxFailedAttempts, security.lockoutDurationMinutes);
      const remaining = Math.max(0, security.maxFailedAttempts - currentFailures);
      this.logger.warn(`Failed login attempt: User not found for email ${email} from IP ${clientIp} (${currentFailures}/${security.maxFailedAttempts})`);

      await this.prisma.auditLog
        .create({
          data: {
            actorEmail: email,
            actorRole: 'ANONYMOUS',
            action: 'LOGIN_FAILED',
            resourceType: 'User',
            resourceId: email,
            ipAddress: clientIp,
            userAgent: meta?.userAgent || null,
          },
        })
        .catch(() => null);

      throw new UnauthorizedException(
        remaining > 0
          ? `Invalid email or password. You have ${remaining} attempt(s) remaining before your IP is blocked.`
          : `Invalid email or password. Your IP has been temporarily blocked for ${security.lockoutDurationMinutes} minutes.`
      );
    }

    if (!user.isActive) {
      this.logger.warn(`Failed login attempt: Inactive account for email ${email} from IP ${clientIp}`);
      throw new UnauthorizedException('Account has been deactivated. Please contact support.');
    }

    const isPasswordValid = await this.verifyPassword(password, user.passwordHash);
    if (!isPasswordValid) {
      const currentFailures = this.recordFailedAttempt(clientIp, security.maxFailedAttempts, security.lockoutDurationMinutes);
      const remaining = Math.max(0, security.maxFailedAttempts - currentFailures);
      this.logger.warn(`Failed login attempt: Incorrect password for email ${email} from IP ${clientIp} (${currentFailures}/${security.maxFailedAttempts})`);

      await this.prisma.auditLog
        .create({
          data: {
            actorId: user.id,
            actorEmail: user.email,
            actorRole: user.userRoles[0]?.role.key || 'UNKNOWN',
            action: 'LOGIN_FAILED_BAD_PASSWORD',
            resourceType: 'User',
            resourceId: user.id,
            ipAddress: clientIp,
            userAgent: meta?.userAgent || null,
          },
        })
        .catch(() => null);

      throw new UnauthorizedException(
        remaining > 0
          ? `Invalid email or password. You have ${remaining} attempt(s) remaining before your IP is blocked.`
          : `Invalid email or password. Your IP has been temporarily blocked for ${security.lockoutDurationMinutes} minutes.`
      );
    }

    // Success: clear failed attempts for this IP address
    this.failedAttempts.delete(ipKey);

    // Issue Email 2FA OTP challenge before granting a session
    return this.createAndSendTwoFactorChallenge(user, clientIp);
  }

  private async createAndSendTwoFactorChallenge(
    user: { id: string; email: string; firstName: string },
    clientIp: string,
  ): Promise<TwoFactorChallengeResponse> {
    const now = new Date();
    const ttlSeconds = 600; // 10 minutes
    const expiresAt = new Date(now.getTime() + ttlSeconds * 1000);
    const challengeId = crypto.randomUUID();
    const otp = this.generateSixDigitOtp();
    const codeHash = this.hashOtpCode(challengeId, otp);

    // Invalidate previous unconsumed LOGIN_2FA challenges for this user
    await this.prisma.adminOtpChallenge.updateMany({
      where: {
        userId: user.id,
        purpose: 'LOGIN_2FA',
        consumedAt: null,
      },
      data: { consumedAt: now },
    });

    await this.prisma.adminOtpChallenge.create({
      data: {
        id: challengeId,
        userId: user.id,
        purpose: 'LOGIN_2FA',
        codeHash,
        expiresAt,
        ipAddress: clientIp,
      },
    });

    await this.sendOtpEmail(user.email, user.firstName, otp, 'LOGIN_2FA');

    const challengeToken = this.signJwt({
      sub: user.id,
      challengeId,
      purpose: 'LOGIN_2FA',
      exp: Math.floor(expiresAt.getTime() / 1000),
      iat: Math.floor(now.getTime() / 1000),
    });

    return {
      requiresTwoFactor: true,
      challengeToken,
      emailMasked: this.maskEmail(user.email),
      expiresInSeconds: ttlSeconds,
    };
  }

  /**
   * Verify 6-digit Email 2FA OTP and create authenticated Admin Session.
   */
  async verifyLogin2fa(
    challengeToken: string,
    otp: string,
    meta?: { ipAddress?: string; userAgent?: string }
  ): Promise<AuthResponse & { sessionExpiryDays: number }> {
    if (!challengeToken || !otp) {
      throw new BadRequestException('Verification token and 6-digit OTP code are required.');
    }

    const decoded = this.verifyJwt<{ sub: string; challengeId: string; purpose: string }>(challengeToken);
    if (!decoded || decoded.purpose !== 'LOGIN_2FA' || !decoded.challengeId) {
      throw new UnauthorizedException('Your 2FA verification session has expired. Please sign in again.');
    }

    const challenge = await this.prisma.adminOtpChallenge.findUnique({
      where: { id: decoded.challengeId },
    });

    if (!challenge || challenge.userId !== decoded.sub || challenge.purpose !== 'LOGIN_2FA') {
      throw new UnauthorizedException('Invalid 2FA verification challenge.');
    }

    if (challenge.consumedAt) {
      throw new UnauthorizedException('This verification code has already been used. Please sign in again.');
    }

    if (challenge.expiresAt.getTime() <= Date.now()) {
      throw new UnauthorizedException('Your 2FA verification code has expired. Please request a new code.');
    }

    if (challenge.attempts >= 5) {
      throw new HttpException(
        'Too many invalid OTP attempts. Please sign in again to request a new verification code.',
        HttpStatus.TOO_MANY_REQUESTS
      );
    }

    const cleanOtp = otp.trim();
    if (!this.verifyOtpHash(challenge.id, cleanOtp, challenge.codeHash)) {
      const nextAttempts = challenge.attempts + 1;
      await this.prisma.adminOtpChallenge.update({
        where: { id: challenge.id },
        data: {
          attempts: nextAttempts,
          ...(nextAttempts >= 5 ? { consumedAt: new Date() } : {}),
        },
      });
      const remaining = Math.max(0, 5 - nextAttempts);
      throw new UnauthorizedException(
        remaining > 0
          ? `Invalid 6-digit OTP code. ${remaining} attempt(s) remaining.`
          : 'Too many invalid OTP attempts. Please sign in again.'
      );
    }

    await this.prisma.adminOtpChallenge.update({
      where: { id: challenge.id },
      data: { consumedAt: new Date() },
    });

    const user = await this.prisma.user.findFirst({
      where: { id: decoded.sub, deletedAt: null, isActive: true },
      include: {
        userRoles: {
          include: {
            role: {
              include: {
                rolePermissions: {
                  include: { permission: true },
                },
              },
            },
          },
        },
      },
    });

    if (!user) {
      throw new UnauthorizedException('Account is unavailable or deactivated.');
    }

    return this.createSessionForUser(user, meta);
  }

  /**
   * Resend a fresh 6-digit 2FA OTP to the user's email with a 30s cooldown.
   */
  async resendLogin2fa(
    challengeToken: string,
    meta?: { ipAddress?: string; userAgent?: string }
  ): Promise<TwoFactorChallengeResponse> {
    if (!challengeToken) {
      throw new BadRequestException('Verification token is required.');
    }

    const decoded = this.verifyJwt<{ sub: string; challengeId: string; purpose: string }>(challengeToken);
    if (!decoded || decoded.purpose !== 'LOGIN_2FA' || !decoded.challengeId) {
      throw new UnauthorizedException('Your 2FA session has expired. Please sign in again.');
    }

    const existing = await this.prisma.adminOtpChallenge.findUnique({
      where: { id: decoded.challengeId },
    });

    if (existing && Date.now() - existing.createdAt.getTime() < 30000) {
      const waitSec = Math.ceil((30000 - (Date.now() - existing.createdAt.getTime())) / 1000);
      throw new HttpException(`Please wait ${waitSec}s before requesting another OTP code.`, HttpStatus.TOO_MANY_REQUESTS);
    }

    const user = await this.prisma.user.findFirst({
      where: { id: decoded.sub, deletedAt: null, isActive: true },
      select: { id: true, email: true, firstName: true },
    });

    if (!user) {
      throw new UnauthorizedException('Account is unavailable.');
    }

    const rawIp = meta?.ipAddress || 'unknown_ip';
    const clientIp = (rawIp.split(',')[0] || 'unknown_ip').trim();
    return this.createAndSendTwoFactorChallenge(user, clientIp);
  }

  /**
   * Request a 6-digit OTP on email for Forgot Password.
   */
  async requestPasswordReset(
    emailRaw: string,
    meta?: { ipAddress?: string; userAgent?: string }
  ): Promise<{ success: boolean; message: string }> {
    const email = (emailRaw || '').trim().toLowerCase();
    if (!email) {
      throw new BadRequestException('Email address is required.');
    }

    const rawIp = meta?.ipAddress || 'unknown_ip';
    const clientIp = (rawIp.split(',')[0] || 'unknown_ip').trim();

    const user = await this.prisma.user.findFirst({
      where: {
        email: { equals: email, mode: 'insensitive' },
        deletedAt: null,
        isActive: true,
      },
      select: { id: true, email: true, firstName: true },
    });

    // Enumeration-safe generic response
    const genericMsg = 'If an active administrator account matches that email, a 6-digit verification code has been sent.';
    if (!user) {
      return { success: true, message: genericMsg };
    }

    // Cooldown check (30s)
    const recent = await this.prisma.adminOtpChallenge.findFirst({
      where: { userId: user.id, purpose: 'FORGOT_PASSWORD', consumedAt: null },
      orderBy: { createdAt: 'desc' },
    });
    if (recent && Date.now() - recent.createdAt.getTime() < 30000) {
      return { success: true, message: genericMsg };
    }

    const now = new Date();
    const expiresAt = new Date(now.getTime() + 10 * 60 * 1000);
    const challengeId = crypto.randomUUID();
    const otp = this.generateSixDigitOtp();

    await this.prisma.adminOtpChallenge.updateMany({
      where: { userId: user.id, purpose: 'FORGOT_PASSWORD', consumedAt: null },
      data: { consumedAt: now },
    });

    await this.prisma.adminOtpChallenge.create({
      data: {
        id: challengeId,
        userId: user.id,
        purpose: 'FORGOT_PASSWORD',
        codeHash: this.hashOtpCode(challengeId, otp),
        expiresAt,
        ipAddress: clientIp,
      },
    });

    await this.sendOtpEmail(user.email, user.firstName, otp, 'FORGOT_PASSWORD');

    return { success: true, message: genericMsg };
  }

  /**
   * Verify Forgot Password OTP and update password, revoking active sessions.
   */
  async resetPasswordWithOtp(
    dto: { email: string; otp: string; newPassword: string },
    meta?: { ipAddress?: string; userAgent?: string }
  ): Promise<{ success: boolean; message: string }> {
    const email = (dto.email || '').trim().toLowerCase();
    const otp = (dto.otp || '').trim();
    const newPassword = dto.newPassword || '';

    if (!email || !otp || !newPassword) {
      throw new BadRequestException('Email, 6-digit OTP code, and new password are required.');
    }

    if (newPassword.length < 8) {
      throw new BadRequestException('New password must be at least 8 characters long.');
    }

    const user = await this.prisma.user.findFirst({
      where: {
        email: { equals: email, mode: 'insensitive' },
        deletedAt: null,
        isActive: true,
      },
      include: { userRoles: { include: { role: true } } },
    });

    if (!user) {
      throw new UnauthorizedException('Invalid email or verification code.');
    }

    const challenge = await this.prisma.adminOtpChallenge.findFirst({
      where: {
        userId: user.id,
        purpose: 'FORGOT_PASSWORD',
        consumedAt: null,
      },
      orderBy: { createdAt: 'desc' },
    });

    if (!challenge || challenge.expiresAt.getTime() <= Date.now()) {
      throw new UnauthorizedException('Verification code is invalid or has expired. Please request a new code.');
    }

    if (challenge.attempts >= 5) {
      throw new HttpException('Too many invalid OTP attempts. Please request a new code.', HttpStatus.TOO_MANY_REQUESTS);
    }

    if (!this.verifyOtpHash(challenge.id, otp, challenge.codeHash)) {
      const nextAttempts = challenge.attempts + 1;
      await this.prisma.adminOtpChallenge.update({
        where: { id: challenge.id },
        data: {
          attempts: nextAttempts,
          ...(nextAttempts >= 5 ? { consumedAt: new Date() } : {}),
        },
      });
      const remaining = Math.max(0, 5 - nextAttempts);
      throw new UnauthorizedException(
        remaining > 0
          ? `Invalid 6-digit OTP code. ${remaining} attempt(s) remaining.`
          : 'Too many invalid OTP attempts. Please request a new code.'
      );
    }

    const passwordHash = await this.hashPassword(newPassword);
    const now = new Date();
    const rawIp = meta?.ipAddress || 'unknown_ip';
    const clientIp = (rawIp.split(',')[0] || 'unknown_ip').trim();

    await this.prisma.$transaction([
      this.prisma.adminOtpChallenge.update({
        where: { id: challenge.id },
        data: { consumedAt: now },
      }),
      this.prisma.user.update({
        where: { id: user.id },
        data: { passwordHash },
      }),
      this.prisma.session.updateMany({
        where: { userId: user.id, isRevoked: false },
        data: { isRevoked: true },
      }),
    ]);

    this.sessionCache.clear();
    this.failedAttempts.delete(`ip_${clientIp}`);

    await this.prisma.auditLog
      .create({
        data: {
          actorId: user.id,
          actorEmail: user.email,
          actorRole: user.userRoles[0]?.role.key || 'ADMIN',
          action: 'PASSWORD_RESET_2FA',
          resourceType: 'User',
          resourceId: user.id,
          ipAddress: clientIp,
          userAgent: meta?.userAgent || null,
        },
      })
      .catch(() => null);

    return {
      success: true,
      message: 'Password updated successfully. Please sign in with your new password.',
    };
  }

  private async createSessionForUser(
    user: any,
    meta?: { ipAddress?: string; userAgent?: string }
  ): Promise<AuthResponse & { sessionExpiryDays: number }> {
    const security = await this.getSecurityConfig();
    const rawIp = meta?.ipAddress || 'unknown_ip';
    const clientIp = (rawIp.split(',')[0] || 'unknown_ip').trim();

    // Determine configured session expiry from security settings (default 7 days)
    const sessionDays = security.sessionExpiryDays || 7;
    const expiryMs = sessionDays * 24 * 60 * 60 * 1000;
    const expiresAt = new Date(Date.now() + expiryMs);

    const jti = crypto.randomUUID();
    const familyId = crypto.randomUUID();
    const tokenHash = crypto.createHash('sha256').update(`${jti}-${user.id}-${Date.now()}`).digest('hex');

    // Persist session in PostgreSQL database
    const session = await this.prisma.session.create({
      data: {
        userId: user.id,
        jti,
        familyId,
        tokenHash,
        ipAddress: meta?.ipAddress || null,
        userAgent: meta?.userAgent || null,
        expiresAt,
        isRevoked: false,
      },
    });

    // Update lastLoginAt
    await this.prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });

    const primaryRole = user.userRoles[0]?.role.key || 'SUPER_ADMIN';

    // Record audit log for successful login
    await this.prisma.auditLog
      .create({
        data: {
          actorId: user.id,
          actorEmail: user.email,
          actorRole: primaryRole,
          action: 'LOGIN_SUCCESS',
          resourceType: 'Session',
          resourceId: session.id,
          ipAddress: clientIp,
          userAgent: meta?.userAgent || null,
        },
      })
      .catch(() => null);
    const permissions = Array.from(
      new Set<string>(
        user.userRoles.flatMap((ur: any) =>
          ur.role.rolePermissions.map((rp: any) => rp.permission.key as string)
        )
      )
    );

    // If SUPER_ADMIN, ensure wildcard '*' permission
    if (primaryRole === 'SUPER_ADMIN' && !permissions.includes('*')) {
      permissions.unshift('*');
    }

    const jwtPayload = {
      sub: user.id,
      email: user.email,
      role: primaryRole,
      sessionId: session.id,
      jti,
      exp: Math.floor(expiresAt.getTime() / 1000),
      iat: Math.floor(Date.now() / 1000),
    };

    const token = this.signJwt(jwtPayload);

    this.logger.log(`User ${user.email} authenticated successfully. Session expires at ${expiresAt.toISOString()}`);

    return {
      token,
      expiresAt: expiresAt.toISOString(),
      user: {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        name: `${user.firstName} ${user.lastName}`.trim() || 'Admin',
        role: primaryRole,
        permissions,
      },
      sessionExpiryDays: sessionDays,
    };
  }

  /**
   * Validate session token from Bearer header or cookie.
   */
  async validateSession(token: string): Promise<AuthResponse['user']> {
    if (!token) {
      throw new UnauthorizedException('Authentication token is missing.');
    }

    const payload = this.verifyJwt<{
      sub: string;
      email: string;
      role: string;
      sessionId: string;
      jti: string;
      exp: number;
    }>(token);

    if (!payload || !payload.sub || !payload.sessionId) {
      throw new UnauthorizedException('Authentication token is invalid or expired.');
    }

    // 1. Check in-memory session cache for fast sub-millisecond response and WAN resilience
    const cached = this.sessionCache.get(payload.sessionId);
    if (cached && Date.now() < cached.expiresAt) {
      return cached.user;
    }

    // 2. Check session in database with automatic retry
    const session = await this.executeWithRetry(() =>
      this.prisma.session.findUnique({
        where: { id: payload.sessionId },
      })
    );

    if (!session || session.isRevoked || session.expiresAt.getTime() <= Date.now()) {
      this.sessionCache.delete(payload.sessionId);
      throw new UnauthorizedException('Session has expired or was revoked. Please log in again.');
    }

    const user = await this.executeWithRetry(() =>
      this.prisma.user.findUnique({
        where: { id: payload.sub },
        include: {
          userRoles: {
            include: {
              role: {
                include: {
                  rolePermissions: {
                    include: {
                      permission: true,
                    },
                  },
                },
              },
            },
          },
        },
      })
    );

    if (!user || !user.isActive || user.deletedAt) {
      this.sessionCache.delete(payload.sessionId);
      throw new UnauthorizedException('User account is invalid or suspended.');
    }

    const primaryRole = user.userRoles[0]?.role.key || 'SUPER_ADMIN';
    const permissions = Array.from(
      new Set<string>(
        user.userRoles.flatMap((ur: any) =>
          ur.role.rolePermissions.map((rp: any) => rp.permission.key as string)
        )
      )
    );

    if (primaryRole === 'SUPER_ADMIN' && !permissions.includes('*')) {
      permissions.unshift('*');
    }

    const validatedUser = {
      id: user.id,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      name: `${user.firstName} ${user.lastName}`.trim() || 'Admin',
      role: primaryRole,
      permissions,
    };

    // Cache valid session for 20 seconds to prevent hammering remote PostgreSQL on consecutive calls
    this.sessionCache.set(payload.sessionId, {
      user: validatedUser,
      expiresAt: Date.now() + 20 * 1000,
    });

    return validatedUser;
  }

  /**
   * Terminate active session in database.
   */
  async logout(token: string): Promise<{ success: boolean; message: string }> {
    if (!token) return { success: true, message: 'Logged out successfully.' };

    const payload = this.verifyJwt<{ sessionId: string }>(token);
    if (payload?.sessionId) {
      this.sessionCache.delete(payload.sessionId);
      await this.prisma.session
        .update({
          where: { id: payload.sessionId },
          data: { isRevoked: true },
        })
        .catch(() => null);
    }

    return { success: true, message: 'Logged out successfully.' };
  }
}
