"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSession, signOut } from "next-auth/react";
import {
  LayoutGrid,
  FileText,
  Megaphone,
  BookOpen,
  Phone,
  Users,
  Building2,
  Trash2,
  SlidersHorizontal,
  Sparkles,
  History,
  FileSpreadsheet,
  Globe,
  KeyRound,
  LogOut,
  X,
  PanelLeftClose,
  PanelLeftOpen,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

interface ManagementSidebarProps {
  mobileOpen: boolean;
  onCloseMobile: () => void;
  collapsed?: boolean;
  onToggleCollapse?: () => void;
  adminBadges?: {
    trashCount?: number;
  };
  onOpenChangePassword?: () => void;
}

interface MenuItem {
  label: string;
  href: string;
  icon: React.ReactNode;
  badge?: string;
  badgeTone?: "primary" | "warning" | "success";
  showMiniDot?: boolean;
}

interface MenuSection {
  title: string;
  items: MenuItem[];
}

export default function ManagementSidebar({
  mobileOpen,
  onCloseMobile,
  collapsed = false,
  onToggleCollapse,
  adminBadges,
  onOpenChangePassword,
}: ManagementSidebarProps) {
  const pathname = usePathname();
  const { data: session } = useSession();
  const [hoveredNavTooltip, setHoveredNavTooltip] = useState<{
    label: string;
    badge?: string;
    badgeToneClass: string;
    top: number;
    left: number;
  } | null>(null);

  const activeNavTooltip = collapsed ? hoveredNavTooltip : null;

  const user = session?.user;
  const isAdmin = user?.role === "admin";
  const canAccessNews = user?.role !== "local_po_user";

  // Keyboard shortcut Ctrl+B / Cmd+B to toggle sidebar
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "b") {
        e.preventDefault();
        onToggleCollapse?.();
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onToggleCollapse]);

  const menuSections: MenuSection[] = [
    {
      title: "ภาพรวมระบบ",
      items: [
        {
          label: "แดชบอร์ดบริหารงาน",
          href: "/dashboard",
          icon: <LayoutGrid size={18} strokeWidth={1.75} />,
        },
      ],
    },
    {
      title: "งานสารบรรณ",
      items: [
        {
          label: "บันทึกข้อความและคำสั่ง",
          href: "/documents",
          icon: <FileText size={18} strokeWidth={1.75} />,
        },
      ],
    },
    {
      title: "คลังข้อมูล & บริการ",
      items: [
        ...(canAccessNews
          ? [
            {
              label: "ข่าวประชาสัมพันธ์",
              href: "/news",
              icon: <Megaphone size={18} strokeWidth={1.75} />,
            },
          ]
          : []),
        {
          label: "ระบบงานและคู่มือ",
          href: "/systems",
          icon: <BookOpen size={18} strokeWidth={1.75} />,
        },
        {
          label: "จัดการหมายเลขโทรศัพท์",
          href: "/contacts",
          icon: <Phone size={18} strokeWidth={1.75} />,
        },
      ],
    },
    ...(isAdmin
      ? [
        {
          title: "ระบบบริหารจัดการของผู้ดูแล",
          items: [
            {
              label: "ผู้ใช้งานและสิทธิ์",
              href: "/admin/users",
              icon: <Users size={18} strokeWidth={1.75} />,
            },
            {
              label: "ส่วนงานและที่ทำการ ปข.6",
              href: "/admin/departments",
              icon: <Building2 size={18} strokeWidth={1.75} />,
            },
            {
              label: "ถังขยะและพื้นที่จัดเก็บ",
              href: "/admin/trash",
              icon: <Trash2 size={18} strokeWidth={1.75} />,
              badge:
                adminBadges?.trashCount && adminBadges.trashCount > 0
                  ? String(adminBadges.trashCount)
                  : undefined,
              badgeTone: "warning" as const,
              showMiniDot: Boolean(
                adminBadges?.trashCount && adminBadges.trashCount > 0,
              ),
            },
            {
              label: "ปรับแต่งและควบคุมระบบ",
              href: "/admin/settings",
              icon: <SlidersHorizontal size={18} strokeWidth={1.75} />,
            },
            {
              label: "ป๊อปอัปต้อนรับหน้าแรก",
              href: "/admin/popups",
              icon: <Sparkles size={18} strokeWidth={1.75} />,
            },
            {
              label: "ประวัติการใช้งาน",
              href: "/admin/logs",
              icon: <History size={18} strokeWidth={1.75} />,
            },
            {
              label: "รายงานและส่งออก",
              href: "/admin/export",
              icon: <FileSpreadsheet size={18} strokeWidth={1.75} />,
              badge: "Excel",
              badgeTone: "success" as const,
            },
          ],
        },
      ]
      : []),
  ];

  const getRoleLabel = (role?: string | null) => {
    switch (role) {
      case "admin":
        return "ผู้ดูแลระบบส่วนกลาง";
      case "department_user":
        return "เจ้าหน้าที่ส่วนงาน";
      case "local_po_user":
        return "เจ้าหน้าที่ ปณ. ปลายทาง";
      default:
        return "ผู้ใช้งานระบบ";
    }
  };

  const renderSidebarInner = (isMobile = false) => {
    const isMini = collapsed && !isMobile;

    return (
      <div className="flex flex-col h-full bg-white dark:bg-slate-900 border-r border-slate-200/90 dark:border-slate-800 transition-colors select-none">
        {/* Top Header: Integrated User Profile & Collapse Control */}
        <div
          className={`border-b border-slate-100 dark:border-slate-800 flex items-center transition-all ${isMini
            ? "h-14 px-2 justify-center"
            : "h-14 px-3 justify-between gap-2.5 bg-slate-50/50 dark:bg-slate-900/50"
            }`}
        >
          {isMini ? (
            /* Mini Mode: Expand Toggle Button */
            <button
              type="button"
              onClick={onToggleCollapse}
              className="w-9 h-9 rounded-xl flex items-center justify-center text-slate-400 hover:text-sky-600 hover:bg-sky-50 dark:hover:bg-sky-950/40 transition-colors cursor-pointer"
              title="ขยายแถบเมนู (Ctrl+B)"
              aria-label="Expand sidebar"
            >
              <PanelLeftOpen size={18} strokeWidth={1.75} />
            </button>
          ) : (
            /* Expanded Mode: User Identity & Action Control */
            <>
              <div className="flex items-center gap-2.5 min-w-0 flex-1">
                <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-sky-100 to-sky-200 dark:from-sky-950 dark:to-sky-900 text-sky-700 dark:text-sky-300 flex items-center justify-center font-bold text-xs shrink-0 border border-sky-200/80 dark:border-sky-800/80 shadow-2xs">
                  {user?.name?.[0] || user?.username?.[0]?.toUpperCase() || "U"}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-xs text-slate-800 dark:text-slate-100 truncate leading-snug">
                    {user?.name || user?.username || "ผู้ใช้งานระบบ"}
                  </p>
                  <div className="flex items-center gap-1.5 mt-0.5">
                    <span className="text-[10px] font-medium text-slate-500 dark:text-slate-400 truncate">
                      {user?.department_code ? (
                        <span className="text-sky-700 dark:text-sky-400 font-semibold">
                          ฝ่าย {user.department_code}
                        </span>
                      ) : user?.local_po_name ? (
                        <span className="text-amber-700 dark:text-amber-400 font-semibold">
                          {user.local_po_name}
                        </span>
                      ) : user ? (
                        getRoleLabel(user.role)
                      ) : (
                        "ผู้ใช้งาน"
                      )}
                    </span>
                    <span className="text-slate-300 dark:text-slate-700">
                      •
                    </span>
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0 animate-pulse" />
                    <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-medium shrink-0">
                      พร้อมใช้งาน
                    </span>
                  </div>
                </div>
              </div>

              {/* Action: Mobile Close or Desktop Collapse */}
              {isMobile ? (
                <button
                  type="button"
                  onClick={onCloseMobile}
                  className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors cursor-pointer shrink-0"
                  aria-label="Close sidebar"
                >
                  <X size={18} strokeWidth={1.75} />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onToggleCollapse}
                  className="hidden lg:flex p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors cursor-pointer shrink-0"
                  title="ย่อแถบเมนู (Ctrl+B)"
                  aria-label="Collapse sidebar"
                >
                  <PanelLeftClose size={16} strokeWidth={1.75} />
                </button>
              )}
            </>
          )}
        </div>

        {/* In Mini mode only: User avatar directly under the top control */}
        {isMini && user && (
          <div className="py-2.5 flex justify-center border-b border-slate-100 dark:border-slate-800">
            <div className="relative group flex justify-center">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-sky-100 to-sky-200 dark:from-sky-950 dark:to-sky-900 text-sky-700 dark:text-sky-300 flex items-center justify-center font-bold text-xs shrink-0 border border-sky-200/60 dark:border-sky-800/60 shadow-2xs cursor-pointer">
                {user.name?.[0] || user.username[0]?.toUpperCase()}
              </div>
              <div className="absolute left-full ml-3 px-3 py-2 rounded-xl bg-slate-900 dark:bg-slate-800 text-white text-xs whitespace-nowrap shadow-2xl opacity-0 group-hover:opacity-100 pointer-events-none transition-all z-50">
                <p className="font-semibold">{user.name || user.username}</p>
                <p className="text-[10px] text-slate-400 mt-0.5">
                  {user.department_code
                    ? `ฝ่าย ${user.department_code}`
                    : user.local_po_name
                      ? user.local_po_name
                      : getRoleLabel(user.role)}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Navigation Menu Sections */}
        <div
          className="flex-1 overflow-y-auto overflow-x-hidden px-2 py-3 space-y-4"
          onScroll={() => {
            if (hoveredNavTooltip) setHoveredNavTooltip(null);
          }}
        >
          {menuSections.map((section, idx) => (
            <div
              key={section.title}
              className={`space-y-0.5 ${idx > 0
                ? isMini
                  ? "pt-2 border-t border-slate-100 dark:border-slate-800"
                  : "pt-3 border-t border-slate-100/80 dark:border-slate-800/60"
                : ""
                }`}
            >
              {!isMini && (
                <h3 className="px-3 text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-1">
                  {section.title}
                </h3>
              )}

              <div className="space-y-0.5">
                {section.items.map((item) => {
                  const isActive =
                    pathname === item.href ||
                    (item.href !== "/dashboard" &&
                      item.href !== "/documents" &&
                      pathname.startsWith(`${item.href}/`));

                  const badgeToneClass =
                    item.badgeTone === "warning"
                      ? "bg-amber-50 text-amber-700 border border-amber-200/80 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800/70"
                      : item.badgeTone === "success"
                        ? "bg-emerald-50 text-emerald-700 border border-emerald-200/80 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800/70"
                        : "bg-sky-100 text-sky-700 border border-sky-200/60 dark:bg-sky-950/60 dark:text-sky-300 dark:border-sky-800/60";

                  const miniTooltipBadgeClass =
                    item.badgeTone === "warning"
                      ? "bg-amber-500 text-white"
                      : item.badgeTone === "success"
                        ? "bg-emerald-500 text-white"
                        : "bg-sky-500 text-white";

                  return (
                    <div
                      key={item.href}
                      className="relative group"
                      onMouseEnter={(e) => {
                        if (!isMini) return;
                        const rect = e.currentTarget.getBoundingClientRect();
                        setHoveredNavTooltip({
                          label: item.label,
                          badge: item.badge,
                          badgeToneClass: miniTooltipBadgeClass,
                          top: rect.top + rect.height / 2,
                          left: rect.right + 12,
                        });
                      }}
                      onMouseLeave={() => {
                        if (isMini) setHoveredNavTooltip(null);
                      }}
                    >
                      <Link
                        href={item.href}
                        onClick={() => {
                          setHoveredNavTooltip(null);
                          if (isMobile) onCloseMobile();
                        }}
                        onFocus={(e) => {
                          if (!isMini) return;
                          const rect =
                            e.currentTarget.parentElement?.getBoundingClientRect() ??
                            e.currentTarget.getBoundingClientRect();
                          setHoveredNavTooltip({
                            label: item.label,
                            badge: item.badge,
                            badgeToneClass: miniTooltipBadgeClass,
                            top: rect.top + rect.height / 2,
                            left: rect.right + 12,
                          });
                        }}
                        onBlur={() => {
                          if (isMini) setHoveredNavTooltip(null);
                        }}
                        className={`flex items-center rounded-xl text-xs font-medium transition-all cursor-pointer ${isMini
                          ? `w-10 h-10 mx-auto justify-center relative ${isActive
                            ? "bg-sky-50 dark:bg-sky-950/70 text-sky-600 dark:text-sky-400 font-semibold shadow-xs border border-sky-200/60 dark:border-sky-800/60"
                            : "text-slate-500 dark:text-slate-400 hover:bg-slate-100/80 dark:hover:bg-slate-800/60 hover:text-slate-900 dark:hover:text-white"
                          }`
                          : `px-3 py-2 justify-between gap-2 ${isActive
                            ? "bg-sky-50/90 dark:bg-sky-950/50 text-sky-700 dark:text-sky-300 font-semibold"
                            : "text-slate-600 dark:text-slate-400 hover:bg-slate-100/70 dark:hover:bg-slate-800/60 hover:text-slate-900 dark:hover:text-slate-200"
                          }`
                          }`}
                      >
                        {/* Active Organic Left Indicator */}
                        {!isMini && isActive && (
                          <div className="w-1 h-4 rounded-full bg-sky-600 dark:bg-sky-400 absolute left-1" />
                        )}

                        <div
                          className={`flex items-center gap-2.5 min-w-0 truncate ${!isMini ? "pl-1.5" : ""}`}
                        >
                          <span
                            className={`flex items-center justify-center shrink-0 transition-colors ${isActive
                              ? "text-sky-600 dark:text-sky-400"
                              : "text-slate-400 group-hover:text-slate-600 dark:group-hover:text-slate-300"
                              }`}
                          >
                            {item.icon}
                          </span>
                          {!isMini && (
                            <span className="truncate">{item.label}</span>
                          )}
                        </div>

                        {isMini && item.showMiniDot && (
                          <span className="w-2 h-2 rounded-full bg-amber-500 ring-2 ring-white dark:ring-slate-900 absolute top-1.5 right-1.5" />
                        )}

                        {!isMini && item.badge && (
                          <span
                            className={`text-[10px] font-mono px-1.5 py-0.5 rounded-full font-semibold shrink-0 leading-none ${badgeToneClass}`}
                          >
                            {item.badge}
                          </span>
                        )}
                      </Link>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        {/* 5. Bottom Utility & Expand Toggle */}
        <div
          className={`border-t border-slate-100 dark:border-slate-800 bg-slate-50/40 dark:bg-slate-800/20 ${isMini ? "p-2 space-y-1" : "p-3 space-y-1"}`}
        >
          {/* Change Own Password Button (local_po_user & department_user) */}
          {onOpenChangePassword && (
            <div className="relative group">
              <button
                type="button"
                onClick={() => {
                  if (isMobile) onCloseMobile();
                  onOpenChangePassword();
                }}
                className={`flex items-center rounded-xl text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-[#e0f2fe]/70 dark:hover:bg-sky-950/50 hover:text-[#0369a1] dark:hover:text-sky-300 border border-transparent hover:border-sky-200/70 dark:hover:border-sky-800/60 transition-colors cursor-pointer ${isMini
                  ? "w-10 h-10 mx-auto justify-center"
                  : "w-full px-3 py-2 justify-between"
                  }`}
              >
                <div className="flex items-center gap-2">
                  <KeyRound
                    size={16}
                    strokeWidth={1.75}
                    className="text-slate-400 group-hover:text-[#0284c7] dark:group-hover:text-sky-400 transition-colors"
                  />
                  {!isMini && <span>เปลี่ยนรหัสผ่าน</span>}
                </div>
              </button>
              {isMini && (
                <div className="absolute left-full ml-3 top-1/2 -translate-y-1/2 px-2.5 py-1.5 rounded-lg bg-slate-900 dark:bg-slate-800 text-white text-xs font-medium whitespace-nowrap shadow-xl opacity-0 group-hover:opacity-100 pointer-events-none transition-all z-50">
                  เปลี่ยนรหัสผ่าน
                </div>
              )}
            </div>
          )}

          {/* Landing Page Link */}
          <div className="relative group">
            <Link
              href="/"
              onClick={isMobile ? onCloseMobile : undefined}
              className={`flex items-center rounded-xl text-xs font-medium text-slate-600 dark:text-slate-400 hover:bg-white dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white border border-transparent hover:border-slate-200/80 dark:hover:border-slate-700 transition-colors cursor-pointer ${isMini
                ? "w-10 h-10 mx-auto justify-center"
                : "px-3 py-2 justify-between"
                }`}
            >
              <div className="flex items-center gap-2">
                <Globe
                  size={16}
                  strokeWidth={1.75}
                  className="text-slate-400 group-hover:text-sky-600 transition-colors"
                />
                {!isMini && <span>หน้าแรก</span>}
              </div>
              {!isMini && (
                <span className="text-[10px] text-slate-400 group-hover:text-slate-600">
                  ↗
                </span>
              )}
            </Link>
            {isMini && (
              <div className="absolute left-full ml-3 top-1/2 -translate-y-1/2 px-2.5 py-1.5 rounded-lg bg-slate-900 dark:bg-slate-800 text-white text-xs font-medium whitespace-nowrap shadow-xl opacity-0 group-hover:opacity-100 pointer-events-none transition-all z-50">
                หน้าแรก
              </div>
            )}
          </div>

          {/* Sign Out Button */}
          <div className="relative group">
            <button
              type="button"
              onClick={() => signOut({ callbackUrl: "/login" })}
              className={`flex items-center rounded-xl text-xs font-medium text-slate-600 dark:text-slate-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 hover:text-rose-600 dark:hover:text-rose-400 transition-colors cursor-pointer ${isMini
                ? "w-10 h-10 mx-auto justify-center"
                : "w-full px-3 py-2 justify-between"
                }`}
            >
              <div className="flex items-center gap-2">
                <LogOut
                  size={16}
                  strokeWidth={1.75}
                  className="text-slate-400 group-hover:text-rose-600 transition-colors"
                />
                {!isMini && <span>ออกจากระบบ</span>}
              </div>
            </button>
            {isMini && (
              <div className="absolute left-full ml-3 top-1/2 -translate-y-1/2 px-2.5 py-1.5 rounded-lg bg-slate-900 dark:bg-slate-800 text-white text-xs font-medium whitespace-nowrap shadow-xl opacity-0 group-hover:opacity-100 pointer-events-none transition-all z-50">
                ออกจากระบบ
              </div>
            )}
          </div>

          {/* Expand/Collapse Toggle Button in Mini mode */}
          {isMini && (
            <div className="relative group pt-1">
              <button
                type="button"
                onClick={onToggleCollapse}
                className="w-10 h-10 mx-auto rounded-xl flex items-center justify-center text-slate-400 hover:text-sky-600 hover:bg-sky-50 dark:hover:bg-sky-950/40 transition-colors cursor-pointer"
                title="ขยายแถบเมนู (Ctrl+B)"
              >
                <PanelLeftOpen size={16} strokeWidth={1.75} />
              </button>
              <div className="absolute left-full ml-3 top-1/2 -translate-y-1/2 px-2.5 py-1.5 rounded-lg bg-slate-900 dark:bg-slate-800 text-white text-xs font-medium whitespace-nowrap shadow-xl opacity-0 group-hover:opacity-100 pointer-events-none transition-all z-50">
                ขยายแถบเมนู (Ctrl+B)
              </div>
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <>
      {/* Desktop Fixed Sidebar with Dynamic Width (Expanded: 240px on lg / 256px on xl+, Collapsed: 72px) */}
      <aside
        className={`hidden lg:block h-screen fixed inset-y-0 left-0 z-30 transition-all duration-300 ease-in-out ${collapsed ? "w-[72px]" : "w-60 xl:w-64"
          }`}
      >
        {renderSidebarInner(false)}
      </aside>

      {/* Fixed Floating Tooltip for Mini Mode Navigation Items (rendered outside scroll container to prevent horizontal scrollbar and clipping) */}
      {activeNavTooltip && (
        <div
          style={{
            top: activeNavTooltip.top,
            left: activeNavTooltip.left,
          }}
          className="hidden lg:flex fixed -translate-y-1/2 px-2.5 py-1.5 rounded-lg bg-slate-900 dark:bg-slate-800 text-white text-xs font-medium whitespace-nowrap shadow-xl pointer-events-none z-50 items-center gap-1.5"
        >
          <span>{activeNavTooltip.label}</span>
          {activeNavTooltip.badge && (
            <span
              className={`px-1.5 py-0.5 rounded text-[10px] font-mono font-semibold leading-none ${activeNavTooltip.badgeToneClass}`}
            >
              {activeNavTooltip.badge}
            </span>
          )}
        </div>
      )}

      {/* Mobile Drawer Overlay with Spring Transition */}
      <AnimatePresence>
        {mobileOpen && (
          <div className="lg:hidden fixed inset-0 z-50 flex">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs"
              onClick={onCloseMobile}
            />
            <motion.div
              initial={{ x: -280 }}
              animate={{ x: 0 }}
              exit={{ x: -280 }}
              transition={{ type: "spring", stiffness: 400, damping: 30 }}
              className="relative w-64 max-w-[85vw] h-full shadow-2xl z-10"
            >
              {renderSidebarInner(true)}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
