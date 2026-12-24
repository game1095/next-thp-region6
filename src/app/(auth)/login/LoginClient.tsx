"use client";

import React, {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import Image from "next/image";
import { signIn, useSession } from "next-auth/react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  Eye,
  EyeOff,
  XCircle,
  ArrowRight,
  ArrowLeft,
  CheckCircle2,
  Loader2,
  Sun,
  Moon,
  LayoutGrid,
  AlertTriangle,
  Clock3,
} from "lucide-react";
import { useThemeMode } from "@/providers/AppThemeProvider";
import { sweetAlertToast } from "@/lib/sweetalert";
import { sanitizeCallbackUrl } from "@/lib/sanitize";
import {
  MAX_PASSWORD_LENGTH,
  MAX_USERNAME_LENGTH,
  parseLoginErrorMessage,
} from "@/lib/login-guard";
import { dropdownPopVariants } from "@/lib/animations";

const REMEMBERED_USERNAME_KEY = "thp_region6_remembered_username_v1";
const REMEMBERED_USERNAME_EVENT = "thp_region6_remembered_username_sync";

function subscribeRememberedUsername(onChange: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const onStorage = (e: StorageEvent) => {
    if (e.key === REMEMBERED_USERNAME_KEY) onChange();
  };
  window.addEventListener("storage", onStorage);
  window.addEventListener(REMEMBERED_USERNAME_EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(REMEMBERED_USERNAME_EVENT, onChange);
  };
}

function getRememberedUsernameSnapshot(): string {
  if (typeof window === "undefined") return "";
  try {
    return (window.localStorage.getItem(REMEMBERED_USERNAME_KEY) || "").trim();
  } catch {
    return "";
  }
}

function getRememberedUsernameServerSnapshot(): string {
  return "";
}

function saveRememberedUsername(value: string): void {
  if (typeof window === "undefined") return;
  try {
    const clean = value.trim();
    if (clean) {
      window.localStorage.setItem(REMEMBERED_USERNAME_KEY, clean);
    } else {
      window.localStorage.removeItem(REMEMBERED_USERNAME_KEY);
    }
    window.dispatchEvent(new Event(REMEMBERED_USERNAME_EVENT));
  } catch {
    // Ignore private mode / storage quota restrictions
  }
}

const DEV_QUICK_ACCOUNTS = [
  { username: "admin", label: "Admin" },
  { username: "user_rp", label: "ส่วน รป." },
  { username: "user_maesod", label: "ปณ.แม่สอด" },
] as const;

/** Crisp vector Thailand Post wing mark (matches src/app/icon.svg) */
function ThpWingEmblem({ className = "w-6 h-6" }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 64 64"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M62 22 Q45.6 29.5 41.9 42.1 L35.8 31.8 L38.7 28.4 Z"
        fill="#C7C7C9"
      />
      <path d="M2 22 L36.1 32.1 L41.9 42.1 Z" fill="#9EA0A2" />
      <path d="M34.2 22 L62 22 L38.6 28.6 Z" fill="#FA381E" />
      <path
        d="M2 22 L34.4 22 L38.8 28.7 C39.9 30.4 38.7 32.7 36.2 32.2 Z"
        fill="#15226B"
      />
    </svg>
  );
}

export default function LoginClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { data: session } = useSession();
  const { mode, toggleTheme } = useThemeMode();

  const usernameInputRef = useRef<HTMLInputElement>(null);
  const passwordInputRef = useRef<HTMLInputElement>(null);
  const submitBtnRef = useRef<HTMLButtonElement>(null);

  const callbackUrl = sanitizeCallbackUrl(
    searchParams.get("callbackUrl"),
    "/dashboard",
  );
  const showQuickLogin = process.env.NODE_ENV === "development";

  const rememberedUsername = useSyncExternalStore(
    subscribeRememberedUsername,
    getRememberedUsernameSnapshot,
    getRememberedUsernameServerSnapshot,
  );

  const [usernameOverride, setUsernameOverride] = useState<string | null>(null);
  const [rememberOverride, setRememberOverride] = useState<boolean | null>(
    null,
  );
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [capsLockOn, setCapsLockOn] = useState(false);
  const [submitState, setSubmitState] = useState<
    "idle" | "loading" | "success"
  >("idle");
  const [errorState, setErrorState] = useState<{
    message: string;
    isRateLimited: boolean;
    shakeKey: number;
  } | null>(null);

  const username =
    usernameOverride !== null ? usernameOverride : rememberedUsername;
  const rememberUsername =
    rememberOverride !== null ? rememberOverride : Boolean(rememberedUsername);

  // Prefetch destination route & smart auto-focus for instant keyboard entry
  useEffect(() => {
    router.prefetch(callbackUrl);

    if (rememberedUsername) {
      passwordInputRef.current?.focus();
    } else {
      usernameInputRef.current?.focus();
    }
  }, [router, callbackUrl, rememberedUsername]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitState !== "idle") return;

    const cleanUser = username.trim();
    if (!cleanUser) {
      setErrorState((prev) => ({
        message: "กรุณากรอกชื่อผู้ใช้งาน",
        isRateLimited: false,
        shakeKey: (prev?.shakeKey ?? 0) + 1,
      }));
      usernameInputRef.current?.focus();
      return;
    }
    if (!password) {
      setErrorState((prev) => ({
        message: "กรุณากรอกรหัสผ่าน",
        isRateLimited: false,
        shakeKey: (prev?.shakeKey ?? 0) + 1,
      }));
      passwordInputRef.current?.focus();
      return;
    }

    setErrorState(null);
    setSubmitState("loading");

    try {
      const res = await signIn("credentials", {
        redirect: false,
        username: cleanUser,
        password,
      });

      if (res?.error) {
        const parsed = parseLoginErrorMessage(res.error);
        setErrorState((prev) => ({
          message: parsed.message,
          isRateLimited: parsed.isRateLimited,
          shakeKey: (prev?.shakeKey ?? 0) + 1,
        }));
        setSubmitState("idle");
        if (!parsed.isRateLimited) {
          passwordInputRef.current?.focus();
          passwordInputRef.current?.select();
        }
      } else {
        saveRememberedUsername(rememberUsername ? cleanUser : "");
        setSubmitState("success");
        sweetAlertToast("success", "เข้าสู่ระบบสำเร็จ");
        router.replace(callbackUrl);
        router.refresh();
      }
    } catch (err) {
      console.error("Login error:", err);
      setErrorState((prev) => ({
        message: "เกิดข้อผิดพลาดในการเชื่อมต่อเครือข่าย กรุณาลองใหม่อีกครั้ง",
        isRateLimited: false,
        shakeKey: (prev?.shakeKey ?? 0) + 1,
      }));
      setSubmitState("idle");
    }
  };

  const handleQuickLogin = (u: string) => {
    setUsernameOverride(u);
    setPassword("123456");
    setErrorState(null);
    requestAnimationFrame(() => {
      submitBtnRef.current?.focus();
    });
  };

  const handlePasswordKeyState = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (typeof e.getModifierState === "function") {
      setCapsLockOn(e.getModifierState("CapsLock"));
    }
  };

  const isBusy = submitState !== "idle";

  return (
    <div className="min-h-dvh w-full bg-white dark:bg-slate-950 text-[#0f172a] dark:text-slate-100 grid grid-cols-1 lg:grid-cols-12 selection:bg-[#0284c7] selection:text-white transition-colors">
      {/* ================================================================= */}
      {/* LEFT CANVAS (58% on Desktop): Real Region 6 Architectural Artwork */}
      {/* ================================================================= */}
      <aside className="hidden lg:block lg:col-span-7 p-3.5 xl:p-4 bg-white dark:bg-slate-950">
        <div className="relative w-full h-full min-h-[calc(100dvh-2rem)] rounded-[20px] overflow-hidden bg-[#0f172a] border border-[#e2e8f0] dark:border-slate-800">
          <Image
            src="/images/hero.webp"
            alt="สำนักงานไปรษณีย์เขต 6 นครสวรรค์"
            fill
            priority
            sizes="(min-width: 1024px) 58vw, 100vw"
            className="object-cover object-center"
          />

          {/* Subtle bottom editorial scrim ONLY — keeps sky, flag, and building crystal clear */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0f172a]/85 via-[#0f172a]/15 to-[#0f172a]/20"
          />

          {/* Top-Left Brand Lockup */}
          <div className="absolute top-6 left-7 right-7 flex items-center justify-between">
            <Link
              href="/"
              className="inline-flex items-center gap-2.5 group focus:outline-none"
            >
              <span className="w-9 h-9 rounded-[9px] bg-white/95 shadow-sm flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-105">
                <ThpWingEmblem className="w-6 h-6" />
              </span>
              <div className="drop-shadow-[0_1px_2px_rgba(15,23,42,0.55)]">
                <p className="text-[14px] font-semibold text-white leading-tight tracking-[-0.01em]">
                  สำนักงานไปรษณีย์เขต 6
                </p>
                <p className="text-[10.5px] font-mono text-white/80 tracking-wide">
                  THAILAND POST · REGION 6
                </p>
              </div>
            </Link>
          </div>

          {/* Bottom Editorial Caption (zero feature boxes, zero decorative pills) */}
          <div className="absolute bottom-7 left-7 right-7 flex items-end justify-between gap-6">
            <div className="max-w-md space-y-2.5">
              <div className="w-9 h-[2.5px] bg-[#fa381e] rounded-full" />
              <h2 className="text-[26px] xl:text-[30px] font-semibold leading-[1.22] tracking-[-0.02em] text-white drop-shadow-[0_2px_10px_rgba(15,23,42,0.45)]">
                ระบบงานสารบรรณ
                <br />
                และบริหารจัดการภายใน
              </h2>
              <p className="text-[13px] leading-[1.55] text-white/80">
                นครสวรรค์ · ครอบคลุมที่ทำการไปรษณีย์ในสังกัดเขต 6 ทั้ง 8 จังหวัด
              </p>
            </div>

            <div className="hidden xl:flex flex-col items-end text-right font-mono text-[11px] text-white/75 shrink-0">
              <span>NAKHON SAWAN HQ</span>
              <a
                href="tel:1545"
                className="text-white/90 hover:text-white transition-colors mt-0.5"
              >
                THP 1545
              </a>
            </div>
          </div>
        </div>
      </aside>

      {/* ================================================================= */}
      {/* RIGHT CANVAS (42% on Desktop): Pure Editorial Form — Zero Clutter */}
      {/* ================================================================= */}
      <section className="lg:col-span-5 flex flex-col justify-between min-h-dvh px-6 sm:px-10 lg:px-12 xl:px-16 py-6 bg-white dark:bg-slate-950">
        {/* Quiet Top Navigation */}
        <header className="w-full max-w-[380px] mx-auto lg:max-w-none flex items-center justify-between">
          <Link
            href="/"
            className="group inline-flex items-center gap-1.5 text-[13px] font-medium text-[#64748b] dark:text-slate-400 hover:text-[#0f172a] dark:hover:text-white transition-colors"
          >
            <ArrowLeft
              size={15}
              strokeWidth={1.75}
              className="transition-transform duration-150 group-hover:-translate-x-0.5"
            />
            <span>กลับหน้าหลัก</span>
          </Link>

          <button
            type="button"
            onClick={toggleTheme}
            className="w-8 h-8 rounded-[8px] flex items-center justify-center text-[#64748b] dark:text-slate-400 hover:text-[#0f172a] dark:hover:text-white hover:bg-[#f1f5f9] dark:hover:bg-slate-800 transition-colors cursor-pointer"
            title={`สลับเป็นโหมด ${mode === "light" ? "มืด" : "สว่าง"}`}
            aria-label="สลับโหมดสี"
          >
            {mode === "dark" ? (
              <Sun size={16} strokeWidth={1.75} className="text-amber-400" />
            ) : (
              <Moon size={16} strokeWidth={1.75} />
            )}
          </button>
        </header>

        {/* Direct-on-Canvas Form (No redundant card-inside-card) */}
        <main className="flex-1 flex items-center justify-center py-8">
          <motion.div
            key={errorState?.shakeKey ?? 0}
            animate={errorState ? { x: [0, -6, 6, -4, 4, 0] } : { x: 0 }}
            transition={{ duration: 0.3 }}
            className="w-full max-w-[368px]"
          >
            {/* Mobile Compact Building Banner */}
            <div className="lg:hidden relative h-32 w-full rounded-[14px] overflow-hidden mb-6 border border-[#e2e8f0] dark:border-slate-800">
              <Image
                src="/images/hero.webp"
                alt="สำนักงานไปรษณีย์เขต 6"
                fill
                priority
                sizes="100vw"
                className="object-cover object-center"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0f172a]/75 via-[#0f172a]/15 to-transparent" />
              <div className="absolute bottom-3 left-3.5 flex items-center gap-2">
                <span className="w-7 h-7 rounded-[7px] bg-white/95 flex items-center justify-center">
                  <ThpWingEmblem className="w-5 h-5" />
                </span>
                <span className="text-[13px] font-semibold text-white">
                  สำนักงานไปรษณีย์เขต 6
                </span>
              </div>
            </div>

            {/* Clean Typographic Header */}
            <div className="mb-7">
              <h1 className="text-[28px] font-semibold leading-[1.2] tracking-[-0.025em] text-[#0f172a] dark:text-white">
                เข้าสู่ระบบ
              </h1>
              <p className="text-[13.5px] leading-[1.55] text-[#64748b] dark:text-slate-400 mt-1.5">
                กรอกชื่อผู้ใช้งานและรหัสผ่านสำหรับเจ้าหน้าที่ ปข.6
              </p>
            </div>

            {/* Active Session Notice */}
            {session?.user && (
              <div className="mb-5 px-3.5 py-2.5 rounded-[10px] bg-[#f8fafc] dark:bg-slate-900 border border-[#e2e8f0] dark:border-slate-800 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-[11px] text-[#64748b] dark:text-slate-400">
                    เข้าสู่ระบบอยู่แล้วในชื่อ
                  </p>
                  <p className="text-[13px] font-semibold text-[#0f172a] dark:text-white truncate">
                    {session.user.name || session.user.username}
                  </p>
                </div>
                <Link
                  href={callbackUrl}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[8px] bg-[#0f172a] dark:bg-sky-600 hover:bg-slate-800 text-white text-[12px] font-medium shrink-0 transition-colors"
                >
                  <LayoutGrid size={13} strokeWidth={1.75} />
                  <span>แดชบอร์ด</span>
                </Link>
              </div>
            )}

            {/* Error / Cooldown Alert */}
            <AnimatePresence mode="wait">
              {errorState && (
                <motion.div
                  key={`err-${errorState.isRateLimited ? "rate" : "auth"}`}
                  role="alert"
                  variants={dropdownPopVariants}
                  initial="initial"
                  animate="animate"
                  exit="exit"
                  className={`mb-5 px-3.5 py-2.5 rounded-[10px] border text-[12.5px] flex items-start gap-2.5 ${
                    errorState.isRateLimited
                      ? "bg-[#fffbeb] dark:bg-amber-950/40 border-amber-200 dark:border-amber-800/70 text-[#b45309] dark:text-amber-300"
                      : "bg-[#fef2f2] dark:bg-rose-950/40 border-rose-200/90 dark:border-rose-800/70 text-[#b91c1c] dark:text-rose-300"
                  }`}
                >
                  {errorState.isRateLimited ? (
                    <Clock3
                      size={16}
                      strokeWidth={1.75}
                      className="shrink-0 mt-0.5 text-[#f59e0b]"
                    />
                  ) : (
                    <XCircle
                      size={16}
                      strokeWidth={1.75}
                      className="shrink-0 mt-0.5 text-[#ef4444]"
                    />
                  )}
                  <span className="leading-[1.45] font-medium">
                    {errorState.message}
                  </span>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Form */}
            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              <div>
                <label
                  htmlFor="login-username"
                  className="block text-[13px] font-medium text-[#0f172a] dark:text-slate-200 mb-1.5"
                >
                  ชื่อผู้ใช้งาน
                </label>
                <input
                  ref={usernameInputRef}
                  id="login-username"
                  name="username"
                  type="text"
                  required
                  maxLength={MAX_USERNAME_LENGTH}
                  autoComplete="username"
                  autoCapitalize="none"
                  autoCorrect="off"
                  spellCheck={false}
                  enterKeyHint="next"
                  aria-invalid={Boolean(errorState)}
                  value={username}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && username.trim() && !password) {
                      e.preventDefault();
                      passwordInputRef.current?.focus();
                    }
                  }}
                  onChange={(e) => {
                    setUsernameOverride(e.target.value);
                    if (errorState) setErrorState(null);
                  }}
                  placeholder="เช่น user_rp หรือรหัสเจ้าหน้าที่"
                  className="w-full h-11 px-3.5 rounded-[10px] bg-white dark:bg-slate-900 border border-[#cbd5e1] dark:border-slate-700 hover:border-[#94a3b8] dark:hover:border-slate-600 text-[14.5px] text-[#0f172a] dark:text-white placeholder:text-[#94a3b8] dark:placeholder:text-slate-500 focus:outline-none focus:border-[#0284c7] dark:focus:border-sky-500 focus:ring-3 focus:ring-[#0284c7]/15 transition-all"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label
                    htmlFor="login-password"
                    className="text-[13px] font-medium text-[#0f172a] dark:text-slate-200"
                  >
                    รหัสผ่าน
                  </label>
                  {capsLockOn && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#d97706] dark:text-amber-400">
                      <AlertTriangle size={12} strokeWidth={2} />
                      <span>Caps Lock เปิดอยู่</span>
                    </span>
                  )}
                </div>
                <div className="relative">
                  <input
                    ref={passwordInputRef}
                    id="login-password"
                    name="password"
                    type={showPassword ? "text" : "password"}
                    required
                    maxLength={MAX_PASSWORD_LENGTH}
                    autoComplete="current-password"
                    enterKeyHint="go"
                    aria-invalid={Boolean(errorState)}
                    value={password}
                    onKeyDown={handlePasswordKeyState}
                    onKeyUp={handlePasswordKeyState}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (errorState) setErrorState(null);
                    }}
                    placeholder="กรอกรหัสผ่าน"
                    className="w-full h-11 pl-3.5 pr-11 rounded-[10px] bg-white dark:bg-slate-900 border border-[#cbd5e1] dark:border-slate-700 hover:border-[#94a3b8] dark:hover:border-slate-600 text-[14.5px] text-[#0f172a] dark:text-white placeholder:text-[#94a3b8] dark:placeholder:text-slate-500 focus:outline-none focus:border-[#0284c7] dark:focus:border-sky-500 focus:ring-3 focus:ring-[#0284c7]/15 transition-all"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute inset-y-0 right-1.5 my-auto h-8 w-8 rounded-[7px] flex items-center justify-center text-[#94a3b8] hover:text-[#334155] dark:hover:text-slate-200 hover:bg-[#f1f5f9] dark:hover:bg-slate-800 transition-colors cursor-pointer"
                    aria-label={showPassword ? "ซ่อนรหัสผ่าน" : "แสดงรหัสผ่าน"}
                  >
                    {showPassword ? (
                      <EyeOff size={16} strokeWidth={1.75} />
                    ) : (
                      <Eye size={16} strokeWidth={1.75} />
                    )}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between pt-0.5">
                <label className="inline-flex items-center gap-2 text-[12.5px] text-[#475569] dark:text-slate-400 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={rememberUsername}
                    onChange={(e) => {
                      const checked = e.target.checked;
                      setRememberOverride(checked);
                      if (!checked) saveRememberedUsername("");
                    }}
                    className="h-3.5 w-3.5 rounded border-[#cbd5e1] dark:border-slate-600 text-[#0284c7] focus:ring-[#0284c7]/30 cursor-pointer"
                  />
                  <span>จำชื่อผู้ใช้งานไว้ในเครื่องนี้</span>
                </label>
              </div>

              <div className="pt-2">
                <motion.button
                  ref={submitBtnRef}
                  type="submit"
                  disabled={isBusy}
                  whileTap={{ scale: 0.985 }}
                  className={`group w-full h-11 px-4 rounded-[10px] font-medium text-[14.5px] transition-colors flex items-center justify-center gap-2 disabled:opacity-75 disabled:cursor-not-allowed cursor-pointer focus:outline-none focus:ring-3 ${
                    submitState === "success"
                      ? "bg-[#10b981] text-white focus:ring-emerald-500/25"
                      : "bg-[#0284c7] hover:bg-[#0369a1] active:bg-[#075985] text-white focus:ring-[#0284c7]/25"
                  }`}
                >
                  {submitState === "loading" ? (
                    <>
                      <Loader2
                        size={17}
                        strokeWidth={2}
                        className="animate-spin"
                      />
                      <span>กำลังตรวจสอบ...</span>
                    </>
                  ) : submitState === "success" ? (
                    <>
                      <CheckCircle2 size={17} strokeWidth={2} />
                      <span>เข้าสู่ระบบสำเร็จ</span>
                    </>
                  ) : (
                    <>
                      <span>เข้าสู่ระบบ</span>
                      <ArrowRight
                        size={16}
                        strokeWidth={1.75}
                        className="transition-transform duration-150 group-hover:translate-x-0.5"
                      />
                    </>
                  )}
                </motion.button>
              </div>
            </form>

            {/* Quiet Support Note */}
            <p className="mt-6 text-[12px] text-[#64748b] dark:text-slate-400">
              ลืมรหัสผ่านหรือบัญชีถูกระงับ ติดต่อผู้ดูแลระบบส่วนกลาง (ส่วน รป.
              ปข.6)
            </p>

            {/* Minimal Dev-Only Account Fill Row (Never rendered in production) */}
            {showQuickLogin && (
              <div className="mt-6 pt-5 border-t border-[#f1f5f9] dark:border-slate-800/80 flex flex-wrap items-center gap-2 text-[11.5px]">
                <span className="text-[#94a3b8] font-mono">Dev:</span>
                {DEV_QUICK_ACCOUNTS.map((acc) => (
                  <button
                    key={acc.username}
                    type="button"
                    onClick={() => handleQuickLogin(acc.username)}
                    className={`px-2.5 py-1 rounded-[6px] border font-mono transition-colors cursor-pointer ${
                      username === acc.username
                        ? "border-[#0284c7] bg-[#e0f2fe]/60 dark:bg-sky-950/60 text-[#0369a1] dark:text-sky-300"
                        : "border-[#e2e8f0] dark:border-slate-800 text-[#475569] dark:text-slate-300 hover:border-[#cbd5e1] hover:bg-[#f8fafc] dark:hover:bg-slate-900"
                    }`}
                  >
                    {acc.username}{" "}
                    <span className="font-sans text-[#94a3b8]">
                      ({acc.label})
                    </span>
                  </button>
                ))}
              </div>
            )}
          </motion.div>
        </main>

        {/* Quiet Footer */}
        <footer className="w-full max-w-[380px] mx-auto lg:max-w-none flex items-center justify-between text-[11px] text-[#94a3b8] dark:text-slate-500">
          <span>© {new Date().getFullYear() + 543} ฮ.ฮูก</span>
          <span className="font-mono">เขต 6</span>
        </footer>
      </section>
    </div>
  );
}
