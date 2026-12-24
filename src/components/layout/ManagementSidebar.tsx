"use client";

import React, { useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSession } from "next-auth/react";
import {
  LayoutGrid,
  FileText,
  BookMarked,
  CalendarClock,
  Megaphone,
  BookOpen,
  Phone,
  Users,
  Building2,
  Trash2,
  SlidersHorizontal,
  UploadCloud,
  Sparkles,
  Award,
  History,
  FileSearch,
  BellRing,
  KeyRound,
  X,
  ChevronDown,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

interface ManagementSidebarProps {
  mobileOpen: boolean;
  onCloseMobile: () => void;
  collapsed?: boolean;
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
  id: string;
  title: string;
  collapsible?: boolean;
  defaultCollapsed?: boolean;
  items: MenuItem[];
}

const SIDEBAR_SECTIONS_STORAGE_KEY = "thp_sidebar_collapsed_sections_v1";
const EMPTY_SUBSCRIBE = () => () => {};

/** Notion-style soft department tag tokens from design.md v2.0 */
const DEPT_AVATAR_STYLES: Record<string, string> = {
  "รป.":
    "bg-[#e0f2fe] text-[#0369a1] border-[#bae6fd] dark:bg-sky-950/70 dark:text-sky-300 dark:border-sky-800/70",
  "ทข.":
    "bg-[#f3e8ff] text-[#7e22ce] border-[#e9d5ff] dark:bg-purple-950/70 dark:text-purple-300 dark:border-purple-800/70",
  "ตล.":
    "bg-[#fce7f3] text-[#be185d] border-[#fbcfe8] dark:bg-pink-950/70 dark:text-pink-300 dark:border-pink-800/70",
  "อบ.":
    "bg-[#ffedd5] text-[#c2410c] border-[#fed7aa] dark:bg-orange-950/70 dark:text-orange-300 dark:border-orange-800/70",
  "บค.":
    "bg-[#ccfbf1] text-[#0f766e] border-[#99f6e4] dark:bg-teal-950/70 dark:text-teal-300 dark:border-teal-800/70",
  "ทพ.":
    "bg-[#dcfce7] text-[#15803d] border-[#bbf7d0] dark:bg-emerald-950/70 dark:text-emerald-300 dark:border-emerald-800/70",
  "กง.":
    "bg-[#fef3c7] text-[#b45309] border-[#fde68a] dark:bg-amber-950/70 dark:text-amber-300 dark:border-amber-800/70",
};

/** Crisp vector Thailand Post wing mark (matches src/app/icon.svg) */
function ThpWingMark({ className = "w-5 h-5" }: { className?: string }) {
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

function readStoredSectionState(): Record<string, boolean> {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(SIDEBAR_SECTIONS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      return parsed as Record<string, boolean>;
    }
  } catch {
    // Ignore localStorage / JSON errors
  }
  return {};
}

export default function ManagementSidebar({
  mobileOpen,
  onCloseMobile,
  collapsed = false,
  adminBadges,
  onOpenChangePassword,
}: ManagementSidebarProps) {
  const pathname = usePathname();
  const { data: session } = useSession();
  const isHydrated = useSyncExternalStore(
    EMPTY_SUBSCRIBE,
    () => true,
    () => false,
  );
  const [sectionOverrides, setSectionOverrides] = useState<
    Record<string, boolean>
  >({});
  const [hoveredNavTooltip, setHoveredNavTooltip] = useState<{
    label: string;
    subLabel?: string;
    badge?: string;
    badgeToneClass: string;
    top: number;
    left: number;
  } | null>(null);

  const activeNavTooltip = collapsed ? hoveredNavTooltip : null;

  const isItemActive = (href: string) =>
    pathname === href ||
    (href !== "/dashboard" &&
      href !== "/documents" &&
      pathname.startsWith(`${href}/`));

  const toggleSection = (sectionId: string, currentlyCollapsed: boolean) => {
    const nextCollapsed = !currentlyCollapsed;
    const base = isHydrated ? readStoredSectionState() : {};
    const merged = {
      ...base,
      ...sectionOverrides,
      [sectionId]: nextCollapsed,
    };
    setSectionOverrides(merged);
    try {
      window.localStorage.setItem(
        SIDEBAR_SECTIONS_STORAGE_KEY,
        JSON.stringify(merged),
      );
    } catch {
      // Ignore localStorage errors
    }
  };

  const user = session?.user;
  const isAdmin = user?.role === "admin";
  const isDepartmentUser = user?.role === "department_user";
  const isLocalPoUser = user?.role === "local_po_user";
  const canAccessNews = !isLocalPoUser;
  const canAccessRegistry = isAdmin || isDepartmentUser;
  const canTrackDocuments =
    user?.role === "admin" || isDepartmentUser || isLocalPoUser;

  const menuSections: MenuSection[] = [
    {
      id: "overview",
      title: "ภาพรวมระบบ",
      collapsible: false,
      items: [
        {
          label: "แดชบอร์ดบริหารงาน",
          href: "/dashboard",
          icon: <LayoutGrid size={17} strokeWidth={1.75} />,
        },
      ],
    },
    {
      id: "documents",
      title: "งานสารบรรณ",
      collapsible: true,
      defaultCollapsed: false,
      items: [
        {
          label: "บันทึกข้อความและคำสั่ง",
          href: "/documents",
          icon: <FileText size={17} strokeWidth={1.75} />,
        },
        ...(canAccessRegistry
          ? [
              {
                label: "ทะเบียนเลขที่ออก",
                href: "/documents/registry",
                icon: <BookMarked size={17} strokeWidth={1.75} />,
              },
            ]
          : []),
        ...(canTrackDocuments
          ? [
              {
                label: isLocalPoUser
                  ? "ปฏิทินงานที่ต้องส่ง"
                  : "ปฏิทินติดตามกำหนดส่งงาน",
                href: "/documents/tracking",
                icon: <CalendarClock size={17} strokeWidth={1.75} />,
              },
            ]
          : []),
      ],
    },
    {
      id: "resources",
      title: "คลังข้อมูล & บริการ",
      collapsible: true,
      defaultCollapsed: false,
      items: [
        ...(canAccessNews
          ? [
              {
                label: "ข่าวประชาสัมพันธ์",
                href: "/news",
                icon: <Megaphone size={17} strokeWidth={1.75} />,
              },
            ]
          : []),
        {
          label: "ระบบงานและคู่มือ",
          href: "/systems",
          icon: <BookOpen size={17} strokeWidth={1.75} />,
        },
        {
          label: "จัดการหมายเลขโทรศัพท์",
          href: "/contacts",
          icon: <Phone size={17} strokeWidth={1.75} />,
        },
      ],
    },
    ...(isDepartmentUser
      ? [
          {
            id: "dept-landing",
            title: "จัดการเนื้อหาหน้าแรก",
            collapsible: true,
            defaultCollapsed: false,
            items: [
              {
                label: "ป๊อปอัปต้อนรับหน้าแรก",
                href: "/admin/popups",
                icon: <Sparkles size={17} strokeWidth={1.75} />,
              },
              {
                label: "ทำเนียบผู้บริหาร ปข.6",
                href: "/admin/executives",
                icon: <Award size={17} strokeWidth={1.75} />,
              },
            ],
          },
        ]
      : []),
    ...(isAdmin
      ? [
          {
            id: "admin",
            title: "ระบบผู้ดูแล",
            collapsible: true,
            defaultCollapsed: true,
            items: [
              {
                label: "ผู้ใช้งานและสิทธิ์",
                href: "/admin/users",
                icon: <Users size={17} strokeWidth={1.75} />,
              },
              {
                label: "ส่วนงานและที่ทำการ ปข.6",
                href: "/admin/departments",
                icon: <Building2 size={17} strokeWidth={1.75} />,
              },
              {
                label: "ป๊อปอัปต้อนรับหน้าแรก",
                href: "/admin/popups",
                icon: <Sparkles size={17} strokeWidth={1.75} />,
              },
              {
                label: "ทำเนียบผู้บริหาร ปข.6",
                href: "/admin/executives",
                icon: <Award size={17} strokeWidth={1.75} />,
              },
              {
                label: "ประเภทบันทึกข้อความ & คู่มือ",
                href: "/admin/settings",
                icon: <SlidersHorizontal size={17} strokeWidth={1.75} />,
              },
              {
                label: "ตั้งค่าการอัปโหลดไฟล์",
                href: "/admin/uploads",
                icon: <UploadCloud size={17} strokeWidth={1.75} />,
              },
              {
                label: "ถังขยะและพื้นที่จัดเก็บ",
                href: "/admin/trash",
                icon: <Trash2 size={17} strokeWidth={1.75} />,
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
                label: "ประวัติการใช้งาน",
                href: "/admin/logs",
                icon: <History size={17} strokeWidth={1.75} />,
              },
              {
                label: "ดัชนีค้นหาไฟล์ PDF",
                href: "/admin/search-index",
                icon: <FileSearch size={17} strokeWidth={1.75} />,
                badgeTone: "primary" as const,
              },
              {
                label: "ศูนย์การแจ้งเตือน",
                href: "/admin/notifications",
                icon: <BellRing size={17} strokeWidth={1.75} />,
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

  const userSubtitle = user?.department_code
    ? `ส่วน ${user.department_code}`
    : user?.local_po_name
      ? user.local_po_name
      : user
        ? getRoleLabel(user.role)
        : "ผู้ใช้งาน";

  const avatarToneClass =
    (user?.department_code && DEPT_AVATAR_STYLES[user.department_code]) ||
    (isAdmin
      ? "bg-[#e0f2fe] text-[#0369a1] border-[#bae6fd] dark:bg-sky-950/70 dark:text-sky-300 dark:border-sky-800/70"
      : "bg-[#f1f5f9] text-[#334155] border-[#e2e8f0] dark:bg-slate-800 dark:text-slate-200 dark:border-slate-700");

  const showFloatingTooltip = (
    e: React.MouseEvent<HTMLElement> | React.FocusEvent<HTMLElement>,
    payload: {
      label: string;
      subLabel?: string;
      badge?: string;
      badgeToneClass?: string;
    },
  ) => {
    const rect = e.currentTarget.getBoundingClientRect();
    setHoveredNavTooltip({
      label: payload.label,
      subLabel: payload.subLabel,
      badge: payload.badge,
      badgeToneClass: payload.badgeToneClass || "bg-[#0284c7] text-white",
      top: rect.top + rect.height / 2,
      left: rect.right + 12,
    });
  };

  const renderSidebarInner = (isMobile = false) => {
    const isMini = collapsed && !isMobile;
    const activePillLayoutId = isMobile
      ? "sidebar-active-pill-mobile"
      : "sidebar-active-pill-desktop";
    const activeBarLayoutId = isMobile
      ? "sidebar-active-bar-mobile"
      : "sidebar-active-bar-desktop";

    return (
      <div className="relative flex flex-col h-full bg-white dark:bg-slate-900 border-r border-[#e2e8f0] dark:border-slate-800 shadow-[1px_0_3px_0_rgba(15,23,42,0.03)] transition-colors select-none">
        {/* Crisp 2px Postal Blue Top Accent Rule */}
        <div
          aria-hidden="true"
          className="absolute inset-x-0 top-0 h-[2px] bg-[#0284c7] z-20"
        />

        {/* 1. Workspace Brand Header (THP Region 6 Hub) */}
        <div
          className={`h-14 border-b border-[#f1f5f9] dark:border-slate-800/90 flex items-center shrink-0 transition-all ${
            isMini ? "px-2 justify-center" : "px-3.5 justify-between gap-2"
          }`}
        >
          <Link
            href="/dashboard"
            onClick={isMobile ? onCloseMobile : undefined}
            onMouseEnter={(e) => {
              if (!isMini) return;
              showFloatingTooltip(e, {
                label: "สำนักงานไปรษณีย์เขต 6",
                subLabel: "THP Region 6 Hub",
              });
            }}
            onMouseLeave={() => {
              if (isMini) setHoveredNavTooltip(null);
            }}
            className="group flex items-center gap-2.5 min-w-0 focus:outline-none"
          >
            <div className="w-8.5 h-8.5 rounded-[10px] bg-[#f8fafc] dark:bg-slate-800 border border-[#e2e8f0] dark:border-slate-700 shadow-[0_1px_2px_0_rgba(15,23,42,0.04)] group-hover:border-[#0284c7]/50 group-hover:shadow-[0_2px_8px_-2px_rgba(2,132,199,0.22)] flex items-center justify-center shrink-0 transition-all duration-200">
              <ThpWingMark className="w-5.5 h-5.5 transition-transform duration-200 group-hover:scale-105" />
            </div>

            {!isMini && (
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="font-semibold text-[13.5px] tracking-[-0.015em] text-[#0f172a] dark:text-white truncate leading-tight">
                    ไปรษณีย์เขต 6
                  </span>
                  <span className="font-mono text-[9.5px] font-semibold px-1.5 py-0.5 rounded-[4px] bg-[#e0f2fe] dark:bg-sky-950/70 text-[#0369a1] dark:text-sky-300 leading-none shrink-0">
                    HUB
                  </span>
                </div>
                <p className="text-[10.5px] font-mono text-[#94a3b8] dark:text-slate-500 truncate mt-0.5 leading-none">
                  Region 6 Backoffice
                </p>
              </div>
            )}
          </Link>

          {isMobile && (
            <button
              type="button"
              onClick={onCloseMobile}
              className="p-1.5 text-[#94a3b8] hover:text-[#0f172a] dark:hover:text-white hover:bg-[#f1f5f9] dark:hover:bg-slate-800 rounded-[8px] transition-colors cursor-pointer shrink-0"
              aria-label="ปิดแถบเมนู"
            >
              <X size={17} strokeWidth={1.75} />
            </button>
          )}
        </div>

        {/* 2. Navigation Menu Sections with Spring-Gliding Active Pill */}
        <nav
          aria-label="เมนูหลักระบบหลังบ้าน"
          className="flex-1 overflow-y-auto overflow-x-hidden px-2.5 py-3 space-y-3"
          onScroll={() => {
            if (hoveredNavTooltip) setHoveredNavTooltip(null);
          }}
        >
          {menuSections.map((section, idx) => {
            const storedSections = isHydrated ? readStoredSectionState() : {};
            const hasExplicitPreference =
              Object.prototype.hasOwnProperty.call(
                sectionOverrides,
                section.id,
              ) ||
              Object.prototype.hasOwnProperty.call(storedSections, section.id);
            const hasActiveItem = section.items.some((item) =>
              isItemActive(item.href),
            );
            const sectionBadgeItem = section.items.find((item) => item.badge);

            const isSectionCollapsed =
              !isMini &&
              Boolean(section.collapsible) &&
              (hasExplicitPreference
                ? (sectionOverrides[section.id] ?? storedSections[section.id])
                : Boolean(section.defaultCollapsed) && !hasActiveItem);

            const renderMenuItems = () => (
              <div
                className={`space-y-0.5 ${
                  !isMini && section.collapsible
                    ? "ml-2.5 pl-2 border-l border-[#e2e8f0] dark:border-slate-800"
                    : ""
                }`}
              >
                {section.items.map((item) => {
                  const isActive = isItemActive(item.href);

                  const badgeToneClass =
                    item.badgeTone === "warning"
                      ? "bg-[#fffbeb] text-[#d97706] border border-amber-200/80 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800/70"
                      : item.badgeTone === "success"
                        ? "bg-[#ecfdf5] text-[#059669] border border-emerald-200/80 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800/70"
                        : "bg-[#e0f2fe] text-[#0369a1] border border-sky-200/60 dark:bg-sky-950/60 dark:text-sky-300 dark:border-sky-800/60";

                  const miniTooltipBadgeClass =
                    item.badgeTone === "warning"
                      ? "bg-amber-500 text-white"
                      : item.badgeTone === "success"
                        ? "bg-emerald-500 text-white"
                        : "bg-[#0284c7] text-white";

                  return (
                    <div
                      key={item.href}
                      className="relative group"
                      onMouseEnter={(e) => {
                        if (!isMini) return;
                        showFloatingTooltip(e, {
                          label: item.label,
                          badge: item.badge,
                          badgeToneClass: miniTooltipBadgeClass,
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
                          showFloatingTooltip(e, {
                            label: item.label,
                            badge: item.badge,
                            badgeToneClass: miniTooltipBadgeClass,
                          });
                        }}
                        onBlur={() => {
                          if (isMini) setHoveredNavTooltip(null);
                        }}
                        className={`relative flex items-center rounded-[10px] text-[12.5px] font-medium transition-colors duration-150 cursor-pointer ${
                          isMini
                            ? `w-10 h-10 mx-auto justify-center ${
                                isActive
                                  ? "text-[#0284c7] dark:text-sky-300 font-semibold"
                                  : "text-[#64748b] dark:text-slate-400 hover:bg-[#f1f5f9] dark:hover:bg-slate-800/70 hover:text-[#0f172a] dark:hover:text-white"
                              }`
                            : `px-2.5 py-2 justify-between gap-2 ${
                                isActive
                                  ? "text-[#0369a1] dark:text-sky-300 font-semibold"
                                  : "text-[#334155] dark:text-slate-400 hover:bg-[#f8fafc] dark:hover:bg-slate-800/60 hover:text-[#0f172a] dark:hover:text-slate-100"
                              }`
                        }`}
                      >
                        {/* Liquid Spring Active Pill (design.md spring physics) */}
                        {isActive && (
                          <motion.span
                            layoutId={activePillLayoutId}
                            transition={{
                              type: "spring",
                              stiffness: 420,
                              damping: 32,
                            }}
                            aria-hidden="true"
                            className="absolute inset-0 rounded-[10px] bg-[#e0f2fe]/80 dark:bg-sky-950/65 border border-[#bae6fd]/80 dark:border-sky-800/70 shadow-[0_1px_2px_0_rgba(2,132,199,0.08)]"
                          />
                        )}

                        {/* Sliding Left Accent Rail (Expanded Mode) */}
                        {!isMini && isActive && (
                          <motion.span
                            layoutId={activeBarLayoutId}
                            transition={{
                              type: "spring",
                              stiffness: 420,
                              damping: 32,
                            }}
                            aria-hidden="true"
                            className="absolute left-1 top-1/2 -translate-y-1/2 w-[3px] h-4 rounded-full bg-[#0284c7] dark:bg-sky-400 z-10"
                          />
                        )}

                        <div
                          className={`relative z-10 flex items-center gap-2.5 min-w-0 truncate transition-transform duration-150 ${
                            !isMini
                              ? "pl-1.5 group-hover:translate-x-[2px]"
                              : ""
                          }`}
                        >
                          <span
                            className={`flex items-center justify-center shrink-0 transition-colors ${
                              isActive
                                ? "text-[#0284c7] dark:text-sky-400"
                                : "text-[#94a3b8] group-hover:text-[#0284c7] dark:group-hover:text-sky-400"
                            }`}
                          >
                            {item.icon}
                          </span>
                          {!isMini && (
                            <span className="truncate">{item.label}</span>
                          )}
                        </div>

                        {isMini && item.showMiniDot && (
                          <span className="w-2 h-2 rounded-full bg-[#f59e0b] ring-2 ring-white dark:ring-slate-900 absolute top-1.5 right-1.5 z-10" />
                        )}

                        {!isMini && item.badge && (
                          <span
                            className={`relative z-10 text-[10px] font-mono px-1.5 py-0.5 rounded-full font-semibold shrink-0 leading-none ${badgeToneClass}`}
                          >
                            {item.badge}
                          </span>
                        )}
                      </Link>
                    </div>
                  );
                })}
              </div>
            );

            return (
              <div
                key={section.id}
                className={`space-y-1 ${
                  idx > 0
                    ? isMini
                      ? "pt-2.5 border-t border-[#f1f5f9] dark:border-slate-800/80"
                      : "pt-2.5 border-t border-[#f1f5f9] dark:border-slate-800/70"
                    : ""
                }`}
              >
                {!isMini &&
                  (section.collapsible ? (
                    <button
                      type="button"
                      onClick={() =>
                        toggleSection(section.id, isSectionCollapsed)
                      }
                      aria-expanded={!isSectionCollapsed}
                      aria-controls={`sidebar-section-${section.id}`}
                      className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-[7px] text-[10.5px] font-semibold uppercase tracking-[0.04em] transition-colors duration-150 cursor-pointer group ${
                        isSectionCollapsed && hasActiveItem
                          ? "bg-[#e0f2fe]/55 dark:bg-sky-950/35 text-[#0369a1] dark:text-sky-300"
                          : "text-[#64748b] dark:text-slate-400 hover:text-[#0f172a] dark:hover:text-slate-200 hover:bg-[#f8fafc] dark:hover:bg-slate-800/50"
                      }`}
                    >
                      <span className="flex items-center gap-1.5 min-w-0 truncate">
                        {isSectionCollapsed && hasActiveItem && (
                          <span className="w-1.5 h-1.5 rounded-full bg-[#0284c7] dark:bg-sky-400 shrink-0" />
                        )}
                        <span className="truncate">{section.title}</span>
                      </span>
                      <span className="flex items-center gap-1.5 shrink-0">
                        {isSectionCollapsed && sectionBadgeItem?.badge && (
                          <span className="text-[10px] font-mono px-1.5 py-0.5 rounded-full font-semibold leading-none bg-[#fffbeb] text-[#d97706] border border-amber-200/80 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800/70">
                            {sectionBadgeItem.badge}
                          </span>
                        )}
                        {isSectionCollapsed && !sectionBadgeItem?.badge && (
                          <span className="font-mono text-[10px] text-[#94a3b8] dark:text-slate-500">
                            {section.items.length}
                          </span>
                        )}
                        <ChevronDown
                          size={13.5}
                          strokeWidth={1.75}
                          className={`text-[#94a3b8] group-hover:text-[#334155] dark:group-hover:text-slate-200 transition-transform duration-200 ${
                            isSectionCollapsed ? "-rotate-90" : "rotate-0"
                          }`}
                        />
                      </span>
                    </button>
                  ) : (
                    <h3 className="px-2.5 py-1 text-[10.5px] font-semibold text-[#64748b] dark:text-slate-400 uppercase tracking-[0.04em]">
                      {section.title}
                    </h3>
                  ))}

                {isMini || !section.collapsible ? (
                  renderMenuItems()
                ) : (
                  <AnimatePresence initial={false}>
                    {!isSectionCollapsed && (
                      <motion.div
                        id={`sidebar-section-${section.id}`}
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{
                          duration: 0.2,
                          ease: [0.16, 1, 0.3, 1],
                        }}
                        className="overflow-hidden"
                      >
                        <div className="pt-0.5">{renderMenuItems()}</div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                )}
              </div>
            );
          })}
        </nav>

        {/* 3. Elevated User Identity Dock */}
        <div
          className={`shrink-0 border-t border-[#e2e8f0] dark:border-slate-800 bg-[#f8fafc]/80 dark:bg-slate-900/80 ${
            isMini ? "p-2 space-y-1.5" : "p-3"
          }`}
        >
          {isMini ? (
            /* Mini Mode: Change Password Icon + User Avatar */
            <>
              {onOpenChangePassword && (
                <button
                  type="button"
                  onClick={onOpenChangePassword}
                  onMouseEnter={(e) =>
                    showFloatingTooltip(e, { label: "เปลี่ยนรหัสผ่าน" })
                  }
                  onMouseLeave={() => setHoveredNavTooltip(null)}
                  aria-label="เปลี่ยนรหัสผ่าน"
                  className="w-10 h-9 mx-auto rounded-[8px] flex items-center justify-center text-[#64748b] dark:text-slate-400 hover:bg-[#e0f2fe]/70 dark:hover:bg-sky-950/60 hover:text-[#0284c7] dark:hover:text-sky-400 transition-colors cursor-pointer"
                >
                  <KeyRound size={16} strokeWidth={1.75} />
                </button>
              )}

              <div className="flex justify-center">
                <div
                  onMouseEnter={(e) =>
                    showFloatingTooltip(e, {
                      label: user?.name || user?.username || "ผู้ใช้งานระบบ",
                      subLabel: userSubtitle,
                    })
                  }
                  onMouseLeave={() => setHoveredNavTooltip(null)}
                  className={`relative w-9 h-9 rounded-[9px] border flex items-center justify-center font-semibold text-xs cursor-default ${avatarToneClass}`}
                >
                  {user?.name?.[0] || user?.username?.[0]?.toUpperCase() || "U"}
                  <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-[#10b981] ring-2 ring-[#f8fafc] dark:ring-slate-900" />
                </div>
              </div>
            </>
          ) : (
            /* Expanded Mode: Crisp User Dock Card with Change Password shortcut */
            <div className="flex items-center gap-2.5 p-2 rounded-[10px] bg-white dark:bg-slate-800/70 border border-[#e2e8f0] dark:border-slate-700/80 shadow-[0_1px_2px_0_rgba(15,23,42,0.03)]">
              <div
                className={`relative w-8.5 h-8.5 rounded-[8px] border flex items-center justify-center font-semibold text-xs shrink-0 ${avatarToneClass}`}
              >
                {user?.name?.[0] || user?.username?.[0]?.toUpperCase() || "U"}
                <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-[#10b981] ring-2 ring-white dark:ring-slate-800" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="font-semibold text-[12px] text-[#0f172a] dark:text-slate-100 truncate leading-snug">
                  {user?.name || user?.username || "ผู้ใช้งานระบบ"}
                </p>
                <p className="text-[10.5px] text-[#64748b] dark:text-slate-400 truncate mt-0.5 leading-none">
                  {userSubtitle}
                </p>
              </div>
              {onOpenChangePassword && (
                <button
                  type="button"
                  onClick={() => {
                    if (isMobile) onCloseMobile();
                    onOpenChangePassword();
                  }}
                  title="เปลี่ยนรหัสผ่าน"
                  aria-label="เปลี่ยนรหัสผ่าน"
                  className="w-7.5 h-7.5 rounded-[7px] flex items-center justify-center text-[#64748b] hover:text-[#0284c7] dark:hover:text-sky-400 hover:bg-[#e0f2fe]/70 dark:hover:bg-sky-950/60 border border-transparent hover:border-sky-200/70 dark:hover:border-sky-800/60 transition-colors cursor-pointer shrink-0"
                >
                  <KeyRound size={14.5} strokeWidth={1.75} />
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <>
      {/* Desktop Fixed Sidebar (Expanded: 240px on lg / 256px on xl+, Collapsed: 72px) */}
      <aside
        className={`hidden lg:block h-screen fixed inset-y-0 left-0 z-30 transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
          collapsed ? "w-[72px]" : "w-60 xl:w-64"
        }`}
      >
        {renderSidebarInner(false)}
      </aside>

      {/* Spring Floating Tooltip for Mini Mode Navigation Items */}
      <AnimatePresence>
        {activeNavTooltip && (
          <motion.div
            key={`${activeNavTooltip.label}-${activeNavTooltip.top}`}
            initial={{ opacity: 0, x: -4, scale: 0.96 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0, x: -4, scale: 0.96 }}
            transition={{ duration: 0.14 }}
            style={{
              top: activeNavTooltip.top,
              left: activeNavTooltip.left,
            }}
            className="hidden lg:flex fixed -translate-y-1/2 px-2.5 py-1.5 rounded-[8px] bg-[#0f172a] dark:bg-slate-800 border border-slate-700/70 text-white text-xs font-medium whitespace-nowrap shadow-[0_12px_28px_0_rgba(15,23,42,0.22)] pointer-events-none z-50 items-center gap-2"
          >
            <div className="flex flex-col">
              <span className="leading-snug">{activeNavTooltip.label}</span>
              {activeNavTooltip.subLabel && (
                <span className="text-[10px] text-slate-400 leading-tight">
                  {activeNavTooltip.subLabel}
                </span>
              )}
            </div>
            {activeNavTooltip.badge && (
              <span
                className={`px-1.5 py-0.5 rounded-full text-[10px] font-mono font-semibold leading-none ${activeNavTooltip.badgeToneClass}`}
              >
                {activeNavTooltip.badge}
              </span>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Mobile Drawer Overlay with Spring Transition */}
      <AnimatePresence>
        {mobileOpen && (
          <div className="lg:hidden fixed inset-0 z-50 flex">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
              className="fixed inset-0 bg-[#0f172a]/55 backdrop-blur-[2px]"
              onClick={onCloseMobile}
            />
            <motion.div
              initial={{ x: -280 }}
              animate={{ x: 0 }}
              exit={{ x: -280 }}
              transition={{ type: "spring", stiffness: 420, damping: 32 }}
              className="relative w-64 max-w-[85vw] h-full shadow-[0_25px_50px_-12px_rgba(15,23,42,0.35)] z-10"
            >
              {renderSidebarInner(true)}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
