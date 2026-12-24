import assert from "node:assert/strict";
import bcrypt from "bcrypt";
import {
  checkUsernameLoginRateLimit,
  clearUsernameLoginAttempts,
  DUMMY_BCRYPT_HASH,
  formatRateLimitErrorCode,
  LOGIN_MAX_ATTEMPTS,
  LOGIN_WINDOW_MS,
  MAX_PASSWORD_LENGTH,
  MAX_USERNAME_LENGTH,
  parseLoginErrorMessage,
  recordFailedUsernameLogin,
  validateLoginCredentialLengths,
} from "../src/lib/login-guard";

async function runTests() {
  let passed = 0;

  // 1. Credential length bounds prevent oversized DoS payloads
  {
    const ok = validateLoginCredentialLengths("  user_rp  ", "secret123");
    assert.equal(ok.valid, true);
    assert.equal(ok.trimmedUsername, "user_rp");

    assert.equal(validateLoginCredentialLengths("", "secret").valid, false);
    assert.equal(validateLoginCredentialLengths("user_rp", "").valid, false);
    assert.equal(
      validateLoginCredentialLengths("a".repeat(MAX_USERNAME_LENGTH + 1), "ok")
        .valid,
      false
    );
    assert.equal(
      validateLoginCredentialLengths("user", "p".repeat(MAX_PASSWORD_LENGTH + 1))
        .valid,
      false
    );
    passed++;
  }

  // 2. Per-username rate limiting, cooldown expiry, and clear-on-success
  {
    const key = `test_user_${Date.now()}`;
    const start = 1_700_000_000_000;

    for (let i = 1; i < LOGIN_MAX_ATTEMPTS; i++) {
      const status = recordFailedUsernameLogin(key, start + i * 1000);
      assert.equal(status.allowed, true);
      assert.equal(status.remainingAttempts, LOGIN_MAX_ATTEMPTS - i);
    }

    const locked = recordFailedUsernameLogin(key, start + 20_000);
    assert.equal(locked.allowed, false);
    assert.ok(locked.retryAfterSeconds > 0);

    // After window passes, account unlocks automatically
    const unlocked = checkUsernameLoginRateLimit(
      key,
      start + LOGIN_WINDOW_MS + 60_000
    );
    assert.equal(unlocked.allowed, true);
    assert.equal(unlocked.remainingAttempts, LOGIN_MAX_ATTEMPTS);

    // Clear resets immediately
    recordFailedUsernameLogin(key, start + LOGIN_WINDOW_MS + 61_000);
    clearUsernameLoginAttempts(key);
    assert.equal(
      checkUsernameLoginRateLimit(key, start + LOGIN_WINDOW_MS + 62_000)
        .remainingAttempts,
      LOGIN_MAX_ATTEMPTS
    );
    passed++;
  }

  // 3. Rate-limit error parsing vs generic credential error
  {
    const code = formatRateLimitErrorCode(420);
    assert.equal(code, "RATE_LIMITED:7");

    const parsedRate = parseLoginErrorMessage(code);
    assert.equal(parsedRate.isRateLimited, true);
    assert.ok(parsedRate.message.includes("7 นาที"));

    const parsedGeneric = parseLoginErrorMessage("CredentialsSignin");
    assert.equal(parsedGeneric.isRateLimited, false);
    assert.ok(parsedGeneric.message.includes("ไม่ถูกต้อง"));
    passed++;
  }

  // 4. Dummy bcrypt hash is valid & constant-time safe
  {
    const matched = await bcrypt.compare("wrong-password-123", DUMMY_BCRYPT_HASH);
    assert.equal(matched, false);
    passed++;
  }

  console.log(`✅ All ${passed} Login Security & Guard tests passed!`);
}

runTests().catch((err) => {
  console.error("❌ Login security test failed:", err);
  process.exit(1);
});

