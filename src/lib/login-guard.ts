/**
 * Login security guard utilities:
 * - Strict input length bounds (prevents oversized bcrypt DoS payloads)
 * - Timing-attack neutralization via constant-time dummy bcrypt hash
 * - Per-username rate limiting (intranet-safe: shared office NAT IPs won't lock out colleagues)
 */

export const MAX_USERNAME_LENGTH = 64;
export const MAX_PASSWORD_LENGTH = 128;
export const LOGIN_WINDOW_MS = 10 * 60 * 1000; // 10 minutes
export const LOGIN_MAX_ATTEMPTS = 10;

// Valid bcrypt($2b$10) hash of a random unmatchable secret used to equalize
// response timing when a username does not exist or is deactivated.
export const DUMMY_BCRYPT_HASH =
  "$2b$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy";

export interface LoginAttemptRecord {
  count: number;
  resetAt: number;
}

export interface LoginRateLimitStatus {
  allowed: boolean;
  retryAfterSeconds: number;
  remainingAttempts: number;
}

const globalLoginStore = globalThis as unknown as {
  __thpLoginAttempts?: Map<string, LoginAttemptRecord>;
};

function getAttemptMap(): Map<string, LoginAttemptRecord> {
  if (!globalLoginStore.__thpLoginAttempts) {
    globalLoginStore.__thpLoginAttempts = new Map();
  }
  return globalLoginStore.__thpLoginAttempts;
}

/**
 * Validates raw username & password bounds before touching DB or bcrypt.
 */
export function validateLoginCredentialLengths(
  username: string | undefined | null,
  password: string | undefined | null,
): { valid: boolean; trimmedUsername: string; password: string } {
  const trimmedUsername = (username ?? "").trim();
  const safePassword = password ?? "";
  if (
    trimmedUsername.length === 0 ||
    trimmedUsername.length > MAX_USERNAME_LENGTH ||
    safePassword.length === 0 ||
    safePassword.length > MAX_PASSWORD_LENGTH
  ) {
    return { valid: false, trimmedUsername, password: "" };
  }
  return { valid: true, trimmedUsername, password: safePassword };
}

export function checkUsernameLoginRateLimit(
  usernameKey: string,
  now: number = Date.now(),
): LoginRateLimitStatus {
  const map = getAttemptMap();
  const rec = map.get(usernameKey);
  if (!rec || now > rec.resetAt) {
    if (rec) map.delete(usernameKey);
    return {
      allowed: true,
      retryAfterSeconds: 0,
      remainingAttempts: LOGIN_MAX_ATTEMPTS,
    };
  }

  if (rec.count >= LOGIN_MAX_ATTEMPTS) {
    return {
      allowed: false,
      retryAfterSeconds: Math.max(1, Math.ceil((rec.resetAt - now) / 1000)),
      remainingAttempts: 0,
    };
  }

  return {
    allowed: true,
    retryAfterSeconds: 0,
    remainingAttempts: Math.max(0, LOGIN_MAX_ATTEMPTS - rec.count),
  };
}

export function recordFailedUsernameLogin(
  usernameKey: string,
  now: number = Date.now(),
): LoginRateLimitStatus {
  const map = getAttemptMap();
  const rec = map.get(usernameKey);
  if (!rec || now > rec.resetAt) {
    map.set(usernameKey, { count: 1, resetAt: now + LOGIN_WINDOW_MS });
  } else {
    rec.count += 1;
  }

  if (map.size > 5000) {
    for (const [key, val] of map.entries()) {
      if (now > val.resetAt) map.delete(key);
    }
  }

  return checkUsernameLoginRateLimit(usernameKey, now);
}

export function clearUsernameLoginAttempts(usernameKey: string): void {
  getAttemptMap().delete(usernameKey);
}

export function formatRateLimitErrorCode(retryAfterSeconds: number): string {
  const mins = Math.max(1, Math.ceil(retryAfterSeconds / 60));
  return `RATE_LIMITED:${mins}`;
}

export function parseLoginErrorMessage(rawError?: string | null): {
  message: string;
  isRateLimited: boolean;
} {
  if (!rawError) {
    return {
      message: "ชื่อผู้ใช้งานหรือรหัสผ่านไม่ถูกต้อง หรือบัญชีถูกระงับการใช้งาน",
      isRateLimited: false,
    };
  }
  const rateMatch = rawError.match(/^RATE_LIMITED:(\d+)$/);
  if (rateMatch) {
    const mins = Number(rateMatch[1]) || 1;
    return {
      message: `ลองเข้าสู่ระบบไม่สำเร็จหลายครั้ง กรุณารอประมาณ ${mins} นาทีแล้วลองใหม่อีกครั้ง`,
      isRateLimited: true,
    };
  }
  return {
    message: "ชื่อผู้ใช้งานหรือรหัสผ่านไม่ถูกต้อง หรือบัญชีถูกระงับการใช้งาน",
    isRateLimited: false,
  };
}

