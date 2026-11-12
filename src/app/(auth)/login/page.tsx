"use client";

import React, { useState, Suspense } from "react";
import { signIn } from "next-auth/react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  Lock,
  User,
  Eye,
  EyeOff,
  AlertCircle,
  ArrowRight,
  ShieldCheck,
  Building2,
  MapPin,
  ArrowLeft,
  Check,
  Loader2,
  KeyRound,
  ShieldAlert,
  Sparkles,
} from "lucide-react";

interface QuickAccount {
  username: string;
  roleLabel: string;
  departmentLabel: string;
  icon: React.ElementType;
  badgeClass: string;
  iconColor: string;
}

const QUICK_ACCOUNTS: QuickAccount[] = [
  {
    username: "admin",
    roleLabel: "ผู้ดูแลระบบส่วนกลาง",
    departmentLabel: "สิทธิ์บริหารระบบทั้งหมด (Admin)",
    icon: ShieldCheck,
    badgeClass:
      "bg-purple-50 text-purple-700 border-purple-200/80 dark:bg-purple-950/40 dark:text-purple-300 dark:border-purple-800/60",
    iconColor: "text-purple-600 dark:text-purple-400",
  },
  {
    username: "user_rp",
    roleLabel: "เจ้าหน้าที่ฝ่ายปฏิบัติการ",
    departmentLabel: "ฝ่าย รป. ปข.6 (ส่วนงานส่วนกลาง)",
    icon: Building2,
    badgeClass:
      "bg-sky-50 text-sky-700 border-sky-200/80 dark:bg-sky-950/40 dark:text-sky-300 dark:border-sky-800/60",
    iconColor: "text-sky-600 dark:text-sky-400",
  },
  {
    username: "user_maesod",
    roleLabel: "ที่ทำการไปรษณีย์แม่สอด",
    departmentLabel: "ปณ.แม่สอด (หน่วยงานปลายทาง)",
    icon: MapPin,
    badgeClass:
      "bg-amber-50 text-amber-700 border-amber-200/80 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800/60",
    iconColor: "text-amber-600 dark:text-amber-400",
  },
];

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const rawCallback = searchParams.get("callbackUrl");
  const callbackUrl =
    rawCallback && rawCallback !== "/" ? rawCallback : "/dashboard";

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedQuickUser, setSelectedQuickUser] = useState<string | null>(
    null,
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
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
  };

  return (
    <div className="min-h-screen relative flex flex-col justify-between bg-[#f8fafc] dark:bg-slate-950 text-slate-900 dark:text-slate-100 overflow-x-hidden selection:bg-sky-500 selection:text-white">
      {/* Ambient Decorative Background Elements */}
      <div
        className="pointer-events-none absolute inset-0 z-0 opacity-40 dark:opacity-20"
        style={{
          backgroundImage: `radial-gradient(circle at 1px 1px, #cbd5e1 1px, transparent 0)`,
          backgroundSize: "32px 32px",
        }}
      />
      {/* Soft Glow Top-Right (Sky) */}
      <div className="pointer-events-none absolute -top-32 -right-32 w-96 h-96 bg-sky-400/10 dark:bg-sky-500/10 rounded-full blur-3xl" />
      {/* Soft Glow Bottom-Left (Thailand Post Red subtle) */}
      <div className="pointer-events-none absolute -bottom-32 -left-32 w-96 h-96 bg-[#da291c]/5 dark:bg-[#da291c]/10 rounded-full blur-3xl" />

      {/* Top Utility Bar */}
      <header className="relative z-10 w-full max-w-6xl mx-auto px-4 sm:px-6 pt-6 sm:pt-8 flex items-center justify-between">
        <Link
          href="/"
          className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-medium text-slate-600 dark:text-slate-400 bg-white/80 dark:bg-slate-900/80 hover:bg-white dark:hover:bg-slate-900 hover:text-slate-900 dark:hover:text-white border border-slate-200/80 dark:border-slate-800 shadow-xs transition-all active:scale-98"
        >
          <ArrowLeft size={14} strokeWidth={2} />
          <span>กลับสู่หน้าหลัก</span>
        </Link>
      </header>

      {/* Centered Login Card */}
      <main className="relative z-10 w-full flex-1 flex items-center justify-center px-4 py-8 sm:py-12">
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
          className="w-full max-w-[460px]"
        >
          {/* Main Card */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-[0_4px_20px_-4px_rgba(15,23,42,0.06),0_20px_35px_-10px_rgba(15,23,42,0.07)] p-7 sm:p-9 transition-colors">
            {/* Brand Header */}
            <div className="text-center mb-7">
              {/* Thailand Post Region 6 Brand Emblem */}
              <div className="inline-flex items-center justify-center mb-3.5">
                <div className="relative group">
                  <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#da291c] via-[#b91c1c] to-[#991b1b] text-white flex items-center justify-center font-bold text-xl shadow-[0_8px_16px_-4px_rgba(218,41,28,0.35)] transition-transform group-hover:scale-105">
                    <span>ปณ.6</span>
                  </div>
                  <div className="absolute -bottom-1 -right-1 w-5 h-5 rounded-md bg-sky-600 text-white flex items-center justify-center text-[10px] font-bold shadow-xs border-2 border-white dark:border-slate-900">
                    6
                  </div>
                </div>
              </div>

              <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                เข้าสู่ระบบ THP Region 6
              </h1>
            </div>

            {/* Error Notification Banner */}
            {error && (
              <motion.div
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                className="mb-5 p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200/90 dark:border-rose-800/70 text-xs text-rose-700 dark:text-rose-300 flex items-start gap-2.5"
              >
                <AlertCircle
                  size={16}
                  strokeWidth={2}
                  className="shrink-0 text-rose-600 dark:text-rose-400 mt-0.5"
                />
                <span className="leading-relaxed font-medium">{error}</span>
              </motion.div>
            )}

            {/* Login Form */}
            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Username Input */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  ชื่อผู้ใช้งาน{" "}
                  <span className="text-slate-400 font-normal">(Username)</span>
                </label>
                <div className="relative group">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400 group-focus-within:text-sky-600 transition-colors">
                    <User size={16} strokeWidth={1.8} />
                  </div>
                  <input
                    type="text"
                    required
                    value={username}
                    onChange={(e) => {
                      setUsername(e.target.value);
                      if (
                        selectedQuickUser &&
                        selectedQuickUser !== e.target.value
                      ) {
                        setSelectedQuickUser(null);
                      }
                    }}
                    placeholder="เช่น admin, user_rp"
                    className="w-full h-11 pl-10 pr-4 bg-slate-50/80 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:bg-white dark:focus:bg-slate-800 focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 transition-all font-sans"
                  />
                </div>
              </div>

              {/* Password Input */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    รหัสผ่าน{" "}
                    <span className="text-slate-400 font-normal">
                      (Password)
                    </span>
                  </label>
                </div>
                <div className="relative group">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400 group-focus-within:text-sky-600 transition-colors">
                    <Lock size={16} strokeWidth={1.8} />
                  </div>
                  <input
                    type={showPassword ? "text" : "password"}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="กรอกรหัสผ่าน"
                    className="w-full h-11 pl-10 pr-11 bg-slate-50/80 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:bg-white dark:focus:bg-slate-800 focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 transition-all font-sans"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    tabIndex={-1}
                    className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors cursor-pointer"
                    aria-label={showPassword ? "ซ่อนรหัสผ่าน" : "แสดงรหัสผ่าน"}
                  >
                    {showPassword ? (
                      <EyeOff size={16} strokeWidth={1.8} />
                    ) : (
                      <Eye size={16} strokeWidth={1.8} />
                    )}
                  </button>
                </div>
              </div>

              {/* Submit CTA Button */}
              <div className="pt-2">
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full h-11 px-4 bg-sky-600 hover:bg-sky-700 active:bg-sky-800 text-white font-medium text-sm rounded-xl transition-all flex items-center justify-center gap-2 shadow-sm hover:shadow active:scale-[0.99] disabled:opacity-60 cursor-pointer"
                >
                  {loading ? (
                    <>
                      <Loader2 size={16} className="animate-spin text-white" />
                      <span>กำลังเข้าสู่ระบบ...</span>
                    </>
                  ) : (
                    <>
                      <span>เข้าสู่ระบบ</span>
                      <ArrowRight size={15} strokeWidth={2} />
                    </>
                  )}
                </button>
              </div>
            </form>

            {/* Quick Test Accounts (Notion-style interactive card) */}
            <div className="mt-7 pt-6 border-t border-slate-100 dark:border-slate-800/80">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300">
                  <KeyRound
                    size={13}
                    strokeWidth={2}
                    className="text-sky-600"
                  />
                  <span>บัญชีทดสอบในระบบ</span>
                </div>
                <span className="text-[11px] text-slate-400 font-mono">
                  รหัสผ่าน: 123456
                </span>
              </div>

              <div className="space-y-2">
                {QUICK_ACCOUNTS.map((acc) => {
                  const Icon = acc.icon;
                  const isSelected = selectedQuickUser === acc.username;

                  return (
                    <button
                      key={acc.username}
                      type="button"
                      onClick={() => handleQuickLogin(acc.username, "123456")}
                      className={`w-full text-left p-2.5 rounded-xl border transition-all flex items-center justify-between gap-3 cursor-pointer ${
                        isSelected
                          ? "bg-sky-50/80 dark:bg-sky-950/30 border-sky-300 dark:border-sky-700 shadow-xs ring-1 ring-sky-500/20"
                          : "bg-slate-50/60 dark:bg-slate-800/40 hover:bg-slate-100/80 dark:hover:bg-slate-800 border-slate-200/80 dark:border-slate-700/80 hover:border-slate-300"
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div
                          className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 border ${acc.badgeClass}`}
                        >
                          <Icon
                            size={14}
                            strokeWidth={2}
                            className={acc.iconColor}
                          />
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs font-semibold text-slate-900 dark:text-slate-100 font-mono">
                              {acc.username}
                            </span>
                            <span className="text-[11px] text-slate-600 dark:text-slate-400 truncate">
                              ({acc.roleLabel})
                            </span>
                          </div>
                          <p className="text-[10px] text-slate-400 dark:text-slate-500 truncate">
                            {acc.departmentLabel}
                          </p>
                        </div>
                      </div>

                      <div className="shrink-0">
                        {isSelected ? (
                          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-sky-600 dark:text-sky-400 bg-sky-100/60 dark:bg-sky-900/60 px-2 py-0.5 rounded-md">
                            <Check size={11} strokeWidth={2.5} />
                            <span>เลือกแล้ว</span>
                          </span>
                        ) : (
                          <span className="text-[11px] text-slate-400 hover:text-slate-600 dark:hover:text-slate-300">
                            คลิกเพื่อกรอก
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </motion.div>
      </main>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-[#f8fafc] dark:bg-slate-950 text-slate-400 text-sm">
          <Loader2 size={24} className="animate-spin text-sky-600 mr-2" />
          <span>กำลังโหลดระบบเข้าสู่ระบบ...</span>
        </div>
      }
    >
      <LoginForm />
    </Suspense>
  );
}
