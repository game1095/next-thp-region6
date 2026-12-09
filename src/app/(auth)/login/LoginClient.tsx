"use client";

import React, { useRef, useState } from "react";
import { signIn, useSession } from "next-auth/react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  Lock,
  User,
  Eye,
  EyeOff,
  XCircle,
  ArrowRight,
  ArrowLeft,
  ShieldCheck,
  Building2,
  MapPin,
  CheckCircle2,
  KeyRound,
  Loader2,
  Sun,
  Moon,
  LayoutGrid,
  Headphones,
  AlertTriangle,
  Info,
} from "lucide-react";
import { useThemeMode } from "@/providers/AppThemeProvider";
import { sweetAlertToast } from "@/lib/sweetalert";
import { sanitizeCallbackUrl } from "@/lib/sanitize";
import {
  fadeUpVariants,
  dropdownPopVariants,
  smoothTransition,
} from "@/lib/animations";

interface QuickAccount {
  username: string;
  roleLabel: string;
  departmentTag: string;
  icon: React.ElementType;
  /** Matches design.md Notion-style soft department tag tokens */
  tagStyle: string;
  iconBgStyle: string;
}

const QUICK_ACCOUNTS: QuickAccount[] = [
  {
    username: "admin",
    roleLabel: "ผู้ดูแลระบบส่วนกลาง",
    departmentTag: "Admin",
    icon: ShieldCheck,
    tagStyle:
      "bg-[#f3e8ff] text-[#7e22ce] border-[#e9d5ff] dark:bg-purple-950/50 dark:text-purple-300 dark:border-purple-800/70",
    iconBgStyle:
      "bg-[#f3e8ff] text-[#7e22ce] border-[#e9d5ff] dark:bg-purple-950/50 dark:text-purple-300 dark:border-purple-800/70",
  },
  {
    username: "user_rp",
    roleLabel: "เจ้าหน้าที่ส่วน รป.",
    departmentTag: "รป.",
    icon: Building2,
    tagStyle:
      "bg-[#e0f2fe] text-[#0369a1] border-[#bae6fd] dark:bg-sky-950/50 dark:text-sky-300 dark:border-sky-800/70",
    iconBgStyle:
      "bg-[#e0f2fe] text-[#0369a1] border-[#bae6fd] dark:bg-sky-950/50 dark:text-sky-300 dark:border-sky-800/70",
  },
  {
    username: "user_maesod",
    roleLabel: "ปณ.แม่สอด จ.ตาก",
    departmentTag: "ปณ.63110",
    icon: MapPin,
    tagStyle:
      "bg-[#fef3c7] text-[#b45309] border-[#fde68a] dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800/70",
    iconBgStyle:
      "bg-[#fef3c7] text-[#b45309] border-[#fde68a] dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800/70",
  },
];

/** Crisp vector Thailand Post wing mark (matches src/app/icon.svg) */
function ThpWingEmblem({ className = "w-8 h-8" }: { className?: string }) {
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
  const submitBtnRef = useRef<HTMLButtonElement>(null);

  const callbackUrl = sanitizeCallbackUrl(
    searchParams.get("callbackUrl"),
    "/dashboard",
  );
  const showQuickLogin = process.env.NODE_ENV === "development";

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [capsLockOn, setCapsLockOn] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedQuickUser, setSelectedQuickUser] = useState<string | null>(
    null,
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;

    setError(null);
    setLoading(true);

    try {
      const res = await signIn("credentials", {
        redirect: false,
        username: username.trim(),
        password,
      });

      if (res?.error) {
        setError(
          "ชื่อผู้ใช้งานหรือรหัสผ่านไม่ถูกต้อง หรือบัญชีถูกระงับการใช้งาน",
        );
      } else {
        sweetAlertToast("success", "เข้าสู่ระบบสำเร็จ");
        router.push(callbackUrl);
        router.refresh();
      }
    } catch (err) {
      console.error("Login error:", err);
      setError("เกิดข้อผิดพลาดในการเชื่อมต่อเครือข่าย กรุณาลองใหม่อีกครั้ง");
    } finally {
      setLoading(false);
    }
  };

  const handleQuickLogin = (u: string, p: string) => {
    setUsername(u);
    setPassword(p);
    setSelectedQuickUser(u);
    setError(null);
    requestAnimationFrame(() => {
      submitBtnRef.current?.focus();
    });
  };

  const handlePasswordKeyState = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (typeof e.getModifierState === "function") {
      setCapsLockOn(e.getModifierState("CapsLock"));
    }
  };

  return (
    <div className="min-h-dvh relative flex flex-col justify-between bg-[#f8fafc] dark:bg-slate-950 text-[#0f172a] dark:text-slate-100 overflow-x-hidden selection:bg-[#0284c7] selection:text-white transition-colors">
      {/* Paper-Soft Architectural Dot Canvas (design.md Canvas Depth) */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 opacity-[0.42] dark:opacity-[0.16]"
        style={{
          backgroundImage:
            "radial-gradient(circle at 1px 1px, #cbd5e1 1px, transparent 0)",
          backgroundSize: "26px 26px",
        }}
      />

      {/* Restrained Postal Blue Ambient Glows */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed top-[-10rem] left-1/2 -translate-x-1/2 w-[42rem] h-[26rem] rounded-full bg-[#0284c7]/[0.08] dark:bg-sky-500/[0.11] blur-3xl z-0"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed -bottom-44 right-[-6rem] w-[28rem] h-[28rem] rounded-full bg-[#0284c7]/[0.05] dark:bg-sky-400/[0.06] blur-3xl z-0"
      />

      {/* Floating Glass Top Utility Bar (design.md surface-glass) */}
      <header className="relative z-10 w-full max-w-4xl mx-auto px-4 sm:px-6 pt-4 pb-2 flex items-center justify-between gap-3 shrink-0">
        <Link
          href="/"
          className="group inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-[13px] font-medium text-[#334155] dark:text-slate-300 bg-white/85 dark:bg-slate-900/80 backdrop-blur-md border border-[#e2e8f0] dark:border-slate-800 hover:border-[#cbd5e1] dark:hover:border-slate-700 hover:text-[#0f172a] dark:hover:text-white shadow-[0_1px_3px_0_rgba(15,23,42,0.04),0_1px_2px_-1px_rgba(15,23,42,0.02)] transition-all active:scale-[0.98]"
        >
          <ArrowLeft
            size={15}
            strokeWidth={1.75}
            className="text-[#64748b] dark:text-slate-400 transition-transform duration-150 group-hover:-translate-x-0.5"
          />
          <span>กลับสู่หน้าหลัก</span>
        </Link>

        <div className="flex items-center gap-2">
          <a
            href="tel:1545"
            className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-[12px] font-medium text-[#64748b] dark:text-slate-400 bg-white/85 dark:bg-slate-900/80 backdrop-blur-md border border-[#e2e8f0] dark:border-slate-800 hover:border-[#cbd5e1] dark:hover:border-slate-700 hover:text-[#0f172a] dark:hover:text-white shadow-[0_1px_3px_0_rgba(15,23,42,0.04),0_1px_2px_-1px_rgba(15,23,42,0.02)] transition-all"
            title="THP Contact Center 1545"
          >
            <Headphones
              size={14}
              strokeWidth={1.75}
              className="text-[#0284c7] dark:text-sky-400"
            />
            <span>THP 1545</span>
          </a>

          <button
            type="button"
            onClick={toggleTheme}
            className="inline-flex items-center justify-center w-8.5 h-8.5 rounded-full bg-white/85 dark:bg-slate-900/80 backdrop-blur-md border border-[#e2e8f0] dark:border-slate-800 hover:border-[#cbd5e1] dark:hover:border-slate-700 text-[#334155] dark:text-slate-300 hover:text-[#0f172a] dark:hover:text-white shadow-[0_1px_3px_0_rgba(15,23,42,0.04),0_1px_2px_-1px_rgba(15,23,42,0.02)] transition-all cursor-pointer active:scale-[0.96]"
            title={`สลับเป็นโหมด ${mode === "light" ? "มืด (Dark)" : "สว่าง (Light)"}`}
            aria-label="สลับโหมดสี"
          >
            {mode === "dark" ? (
              <Sun size={15} strokeWidth={1.75} className="text-amber-400" />
            ) : (
              <Moon size={15} strokeWidth={1.75} className="text-[#334155]" />
            )}
          </button>
        </div>
      </header>

      {/* Clean Single Centered Login Card (Notion-meets-Linear, design.md v2.0) */}
      <main className="relative z-10 flex-1 w-full flex items-center justify-center px-4 sm:px-6 py-4">
        <motion.div
          variants={fadeUpVariants}
          initial="initial"
          animate="animate"
          transition={smoothTransition}
          className={`w-full ${showQuickLogin ? "max-w-[520px]" : "max-w-[460px]"}`}
        >
          <div className="relative rounded-[20px] overflow-hidden bg-white dark:bg-slate-900 border border-[#e2e8f0] dark:border-slate-800 shadow-[0_25px_50px_-12px_rgba(15,23,42,0.11),0_4px_16px_-4px_rgba(15,23,42,0.04)] dark:shadow-[0_25px_50px_-12px_rgba(0,0,0,0.55)] px-6 py-7 sm:px-9 sm:py-8 transition-colors">
            {/* Subtle Top Postal Blue Hairline */}
            <div
              aria-hidden="true"
              className="absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-[#0284c7]/15 via-[#0284c7] to-[#0284c7]/15"
            />

            {/* Centered Refined Brand Header */}
            <div className="flex flex-col items-center text-center mb-6">
              <div className="w-13 h-13 rounded-[14px] bg-white dark:bg-slate-800 border border-[#e2e8f0] dark:border-slate-700 ring-4 ring-[#f1f5f9] dark:ring-slate-800/60 shadow-[0_4px_12px_-2px_rgba(15,23,42,0.08)] flex items-center justify-center mb-3.5">
                <ThpWingEmblem className="w-9 h-9" />
              </div>

              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#e0f2fe] dark:bg-sky-950/60 border border-[#bae6fd]/90 dark:border-sky-800/60 text-[#0369a1] dark:text-sky-300 text-[11.5px] font-medium mb-2.5">
                <span className="w-1.5 h-1.5 rounded-full bg-[#10b981]" />
                <span>สำนักงานไปรษณีย์เขต 6 · THP Region 6 Hub</span>
              </div>

              <h1 className="text-[23px] sm:text-[24px] font-semibold leading-[1.3] tracking-[-0.2px] text-[#0f172a] dark:text-white">
                เข้าสู่ระบบเจ้าหน้าที่
              </h1>
              <p className="text-[13.5px] leading-[1.5] text-[#64748b] dark:text-slate-400 mt-1 max-w-sm">
                กรุณาระบุชื่อผู้ใช้งานและรหัสผ่านเพื่อเข้าสู่ระบบสารบรรณและบริหารจัดการ
              </p>
            </div>

            {/* Active Session Notice */}
            {session?.user && (
              <div className="mb-5 p-3 rounded-[12px] bg-[#e0f2fe]/55 dark:bg-sky-950/40 border border-[#bae6fd] dark:border-sky-800/70 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-8 h-8 rounded-full bg-[#0284c7] text-white flex items-center justify-center text-xs font-semibold shrink-0 shadow-xs">
                    {session.user.name?.[0] ||
                      session.user.username?.[0]?.toUpperCase() ||
                      "U"}
                  </div>
                  <div className="min-w-0">
                    <p className="text-[11px] text-[#0369a1] dark:text-sky-300 font-medium">
                      กำลังเข้าสู่ระบบในชื่อ
                    </p>
                    <p className="text-[13px] font-semibold text-[#0f172a] dark:text-white truncate">
                      {session.user.name || session.user.username}
                    </p>
                  </div>
                </div>
                <Link
                  href="/dashboard"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[8px] bg-[#0284c7] hover:bg-[#0369a1] text-white text-[12px] font-medium shrink-0 transition-colors shadow-xs"
                >
                  <LayoutGrid size={13.5} strokeWidth={1.75} />
                  <span>ไปแดชบอร์ด</span>
                </Link>
              </div>
            )}

            {/* Animated Error Notification Banner (design.md status-danger) */}
            <AnimatePresence mode="wait">
              {error && (
                <motion.div
                  key="login-error"
                  role="alert"
                  variants={dropdownPopVariants}
                  initial="initial"
                  animate="animate"
                  exit="exit"
                  className="mb-5 px-3.5 py-2.5 rounded-[10px] bg-[#fef2f2] dark:bg-rose-950/40 border border-rose-200/90 dark:border-rose-800/70 text-[13px] text-[#b91c1c] dark:text-rose-300 flex items-center gap-2.5"
                >
                  <XCircle
                    size={17}
                    strokeWidth={1.75}
                    className="shrink-0 text-[#ef4444] dark:text-rose-400"
                  />
                  <span className="leading-[1.4] font-medium">{error}</span>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Credentials Form */}
            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Username Input */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label
                    htmlFor="login-username"
                    className="text-[13px] font-medium text-[#0f172a] dark:text-slate-200"
                  >
                    ชื่อผู้ใช้งาน
                  </label>
                  <span className="text-[11px] font-mono text-[#94a3b8] dark:text-slate-500">
                    Username
                  </span>
                </div>
                <div className="relative group">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#94a3b8] group-focus-within:text-[#0284c7] dark:group-focus-within:text-sky-400 transition-colors">
                    <User size={17} strokeWidth={1.75} />
                  </div>
                  <input
                    id="login-username"
                    name="username"
                    type="text"
                    required
                    autoComplete="username"
                    aria-invalid={Boolean(error)}
                    value={username}
                    onChange={(e) => {
                      const val = e.target.value;
                      setUsername(val);
                      if (error) setError(null);
                      if (selectedQuickUser && selectedQuickUser !== val) {
                        setSelectedQuickUser(null);
                      }
                    }}
                    placeholder="กรอกชื่อผู้ใช้งาน เช่น user_rp หรือรหัสเจ้าหน้าที่"
                    className="w-full h-11 pl-10 pr-4 rounded-[10px] bg-[#f8fafc] dark:bg-slate-800/60 border border-[#e2e8f0] dark:border-slate-700 hover:border-[#cbd5e1] dark:hover:border-slate-600 text-[14.5px] text-[#0f172a] dark:text-white placeholder:text-[#94a3b8] dark:placeholder:text-slate-500 focus:outline-none focus:bg-white dark:focus:bg-slate-800 focus:border-[#0284c7] dark:focus:border-sky-500 focus:ring-[3px] focus:ring-[#0284c7]/20 transition-all"
                  />
                </div>
              </div>

              {/* Password Input */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label
                    htmlFor="login-password"
                    className="text-[13px] font-medium text-[#0f172a] dark:text-slate-200"
                  >
                    รหัสผ่าน
                  </label>
                  <div className="flex items-center gap-2">
                    {capsLockOn && (
                      <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-[4px] bg-[#fffbeb] dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800/70 text-[10.5px] font-medium text-[#b45309] dark:text-amber-300">
                        <AlertTriangle size={11} strokeWidth={2} />
                        <span>Caps Lock เปิดอยู่</span>
                      </span>
                    )}
                    <span className="text-[11px] font-mono text-[#94a3b8] dark:text-slate-500">
                      Password
                    </span>
                  </div>
                </div>
                <div className="relative group">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#94a3b8] group-focus-within:text-[#0284c7] dark:group-focus-within:text-sky-400 transition-colors">
                    <Lock size={17} strokeWidth={1.75} />
                  </div>
                  <input
                    id="login-password"
                    name="password"
                    type={showPassword ? "text" : "password"}
                    required
                    autoComplete="current-password"
                    aria-invalid={Boolean(error)}
                    value={password}
                    onKeyDown={handlePasswordKeyState}
                    onKeyUp={handlePasswordKeyState}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (error) setError(null);
                    }}
                    placeholder="กรอกรหัสผ่านของคุณ"
                    className="w-full h-11 pl-10 pr-11 rounded-[10px] bg-[#f8fafc] dark:bg-slate-800/60 border border-[#e2e8f0] dark:border-slate-700 hover:border-[#cbd5e1] dark:hover:border-slate-600 text-[14.5px] text-[#0f172a] dark:text-white placeholder:text-[#94a3b8] dark:placeholder:text-slate-500 focus:outline-none focus:bg-white dark:focus:bg-slate-800 focus:border-[#0284c7] dark:focus:border-sky-500 focus:ring-[3px] focus:ring-[#0284c7]/20 transition-all"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute inset-y-0 right-1.5 my-auto h-8 w-8 rounded-[6px] flex items-center justify-center text-[#94a3b8] hover:text-[#334155] dark:hover:text-slate-200 hover:bg-[#f1f5f9] dark:hover:bg-slate-700/70 transition-colors cursor-pointer"
                    aria-label={showPassword ? "ซ่อนรหัสผ่าน" : "แสดงรหัสผ่าน"}
                    title={showPassword ? "ซ่อนรหัสผ่าน" : "แสดงรหัสผ่าน"}
                  >
                    {showPassword ? (
                      <EyeOff size={17} strokeWidth={1.75} />
                    ) : (
                      <Eye size={17} strokeWidth={1.75} />
                    )}
                  </button>
                </div>
              </div>

              {/* Primary Submit Button (design.md primary + button-tap) */}
              <div className="pt-1.5">
                <motion.button
                  ref={submitBtnRef}
                  type="submit"
                  disabled={loading}
                  whileTap={{ scale: 0.98 }}
                  className="group w-full h-11 px-4 rounded-[10px] bg-[#0284c7] hover:bg-[#0369a1] active:bg-[#075985] text-white font-medium text-[15px] shadow-[0_1px_2px_rgba(2,132,199,0.22),0_8px_20px_-6px_rgba(2,132,199,0.45)] hover:shadow-[0_10px_24px_-6px_rgba(3,105,161,0.5)] transition-all flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer focus:outline-none focus:ring-[3px] focus:ring-[#0284c7]/30"
                >
                  {loading ? (
                    <>
                      <Loader2
                        size={18}
                        strokeWidth={1.75}
                        className="animate-spin text-white"
                      />
                      <span>กำลังตรวจสอบข้อมูล...</span>
                    </>
                  ) : (
                    <>
                      <span>เข้าสู่ระบบ</span>
                      <ArrowRight
                        size={17}
                        strokeWidth={1.75}
                        className="transition-transform duration-150 group-hover:translate-x-0.5"
                      />
                    </>
                  )}
                </motion.button>
              </div>
            </form>

            {/* Subtle Intranet Support Note */}
            <div className="mt-5 pt-4 border-t border-[#f1f5f9] dark:border-slate-800 flex items-start gap-2 text-[12px] text-[#64748b] dark:text-slate-400">
              <Info
                size={14}
                strokeWidth={1.75}
                className="text-[#94a3b8] shrink-0 mt-0.5"
              />
              <p className="leading-[1.45]">
                หากลืมรหัสผ่านหรือบัญชีถูกระงับการใช้งาน
                กรุณาติดต่อผู้ดูแลระบบส่วนกลาง (ส่วนเทคโนโลยีสารสนเทศฯ ปข.6)
              </p>
            </div>

            {/* Quick Test Accounts Section (Development Only — never rendered in production) */}
            {showQuickLogin && (
              <div className="mt-4 pt-4 border-t border-[#f1f5f9] dark:border-slate-800">
                <div className="flex items-center justify-between gap-2 mb-2.5">
                  <div className="flex items-center gap-1.5 text-[12px] font-semibold text-[#334155] dark:text-slate-300">
                    <KeyRound
                      size={14}
                      strokeWidth={1.75}
                      className="text-[#0284c7] dark:text-sky-400"
                    />
                    <span>บัญชีทดสอบ (โหมดพัฒนา)</span>
                  </div>
                  <span className="inline-flex items-center px-2 py-0.5 rounded-[6px] bg-[#f1f5f9] dark:bg-slate-800 border border-[#e2e8f0] dark:border-slate-700 text-[11px] font-mono text-[#64748b] dark:text-slate-400">
                    รหัสผ่าน: 123456
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {QUICK_ACCOUNTS.map((acc) => {
                    const Icon = acc.icon;
                    const isSelected = selectedQuickUser === acc.username;

                    return (
                      <motion.button
                        key={acc.username}
                        type="button"
                        whileHover={{ y: -2 }}
                        whileTap={{ scale: 0.98 }}
                        transition={{ duration: 0.15 }}
                        onClick={() => handleQuickLogin(acc.username, "123456")}
                        className={`w-full text-left p-2.5 rounded-[10px] border transition-all flex flex-col justify-between gap-1.5 cursor-pointer ${
                          isSelected
                            ? "bg-[#e0f2fe]/55 dark:bg-sky-950/35 border-[#0284c7]/60 dark:border-sky-600/70 shadow-[0_1px_3px_0_rgba(2,132,199,0.08)] ring-2 ring-[#0284c7]/15"
                            : "bg-[#f8fafc] dark:bg-slate-800/40 hover:bg-white dark:hover:bg-slate-800/80 border-[#e2e8f0] dark:border-slate-700/80 hover:border-[#cbd5e1] dark:hover:border-slate-600 hover:shadow-[0_10px_15px_-3px_rgba(15,23,42,0.06),0_4px_6px_-4px_rgba(15,23,42,0.03)]"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1.5">
                          <div
                            className={`w-6.5 h-6.5 rounded-[6px] flex items-center justify-center shrink-0 border ${acc.iconBgStyle}`}
                          >
                            <Icon size={13.5} strokeWidth={1.75} />
                          </div>

                          {isSelected ? (
                            <span className="inline-flex items-center gap-0.5 text-[10px] font-medium text-[#0369a1] dark:text-sky-300">
                              <CheckCircle2 size={12} strokeWidth={2} />
                              <span>เลือกแล้ว</span>
                            </span>
                          ) : (
                            <span
                              className={`inline-flex items-center px-1.5 py-0.5 rounded-[4px] border text-[10px] font-medium leading-none ${acc.tagStyle}`}
                            >
                              {acc.departmentTag}
                            </span>
                          )}
                        </div>

                        <div className="min-w-0">
                          <p className="text-[12.5px] font-semibold text-[#0f172a] dark:text-slate-100 font-mono truncate">
                            {acc.username}
                          </p>
                          <p className="text-[10.5px] text-[#64748b] dark:text-slate-400 truncate mt-0.5">
                            {acc.roleLabel}
                          </p>
                        </div>
                      </motion.button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </motion.div>
      </main>

      {/* Subtle Bottom Copyright */}
      <footer className="relative z-10 w-full max-w-4xl mx-auto px-4 sm:px-6 pb-4 pt-1 text-center shrink-0">
        <p className="text-[11.5px] text-[#94a3b8] dark:text-slate-500">
          © {new Date().getFullYear() + 543} สำนักงานไปรษณีย์เขต 6 · บริษัท
          ไปรษณีย์ไทย จำกัด (Thailand Post Region 6)
        </p>
      </footer>
    </div>
  );
}
