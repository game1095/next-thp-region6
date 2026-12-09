"use client";

import React, { useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSession, signOut } from "next-auth/react";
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
  FileSpreadsheet,
  Database,
  Globe,
  KeyRound,
  LogOut,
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
          icon: <LayoutGrid size={18} strokeWidth={1.75} />,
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
          icon: <FileText size={18} strokeWidth={1.75} />,
        },
        ...(canAccessRegistry
          ? [
              {
                label: "ทะเบียนเลขที่ออก",
                href: "/documents/registry",
                icon: <BookMarked size={18} strokeWidth={1.75} />,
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
                icon: <CalendarClock size={18} strokeWidth={1.75} />,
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
                icon: <Sparkles size={18} strokeWidth={1.75} />,
              },
              {
                label: "ทำเนียบผู้บริหาร ปข.6",
                href: "/admin/executives",
                icon: <Award size={18} strokeWidth={1.75} />,
              },
            ],
          },
        ]
      : []),
    ...(isAdmin
      ? [
          {
            id: "admin",
            title: "ระบบบริหารจัดการของผู้ดูแล",
            collapsible: true,
            defaultCollapsed: true,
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
                label: "ป๊อปอัปต้อนรับหน้าแรก",
                href: "/admin/popups",
                icon: <Sparkles size={18} strokeWidth={1.75} />,
              },
              {
                label: "ทำเนียบผู้บริหาร ปข.6",
                href: "/admin/executives",
                icon: <Award size={18} strokeWidth={1.75} />,
              },
              {
                label: "ประเภทบันทึกข้อความ & คู่มือ",
                href: "/admin/settings",
                icon: <SlidersHorizontal size={18} strokeWidth={1.75} />,
              },
              {
                label: "ตั้งค่าการอัปโหลดไฟล์",
                href: "/admin/uploads",
                icon: <UploadCloud size={18} strokeWidth={1.75} />,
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
                label: "ประวัติการใช้งาน",
                href: "/admin/logs",
                icon: <History size={18} strokeWidth={1.75} />,
              },
              {
                label: "รายงานและส่งออก",
                href: "/admin/export",
                icon: <FileSpreadsheet size={18} strokeWidth={1.75} />,
                badgeTone: "success" as const,
              },
              {
                label: "โครงสร้างฐานข้อมูล & ติดตั้ง",
                href: "/admin/architecture",
                icon: <Database size={18} strokeWidth={1.75} />,
                badgeTone: "primary" as const,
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
        {/* Top Header: Integrated User Profile */}
        <div
          className={`border-b border-slate-100 dark:border-slate-800 flex items-center transition-all ${
            isMini
              ? "h-14 px-2 justify-center"
              : "h-14 px-3 justify-between gap-2.5 bg-slate-50/50 dark:bg-slate-900/50"
          }`}
        >
          {isMini ? (
            /* Mini Mode: Centered User Avatar with Hover Tooltip */
            <div className="relative group flex justify-center">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-sky-100 to-sky-200 dark:from-sky-950 dark:to-sky-900 text-sky-700 dark:text-sky-300 flex items-center justify-center font-bold text-xs shrink-0 border border-sky-200/60 dark:border-sky-800/60 shadow-2xs cursor-pointer">
                {user?.name?.[0] || user?.username?.[0]?.toUpperCase() || "U"}
              </div>
              {user && (
                <div className="absolute left-full ml-3 top-1/2 -translate-y-1/2 px-3 py-2 rounded-xl bg-slate-900 dark:bg-slate-800 text-white text-xs whitespace-nowrap shadow-2xl opacity-0 group-hover:opacity-100 pointer-events-none transition-all z-50">
                  <p className="font-semibold">{user.name || user.username}</p>
                  <p className="text-[10px] text-slate-400 mt-0.5">
                    {user.department_code
                      ? `ส่วน ${user.department_code}`
                      : user.local_po_name
                        ? user.local_po_name
                        : getRoleLabel(user.role)}
                  </p>
                </div>
              )}
            </div>
          ) : (
            /* Expanded Mode: User Identity & Mobile Close */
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
                          ส่วน {user.department_code}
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

              {isMobile && (
                <button
                  type="button"
                  onClick={onCloseMobile}
                  className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors cursor-pointer shrink-0"
                  aria-label="Close sidebar"
                >
                  <X size={18} strokeWidth={1.75} />
                </button>
              )}
            </>
          )}
        </div>

        {/* Navigation Menu Sections */}
        <div
          className="flex-1 overflow-y-auto overflow-x-hidden px-2 py-3 space-y-3"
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
                    ? "ml-2 pl-2 border-l border-[#e2e8f0]/80 dark:border-slate-800/80"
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
                        className={`flex items-center rounded-[10px] text-xs font-medium transition-all duration-150 cursor-pointer ${
                          isMini
                            ? `w-10 h-10 mx-auto justify-center relative ${
                                isActive
                                  ? "bg-[#e0f2fe]/70 dark:bg-sky-950/70 text-[#0284c7] dark:text-sky-400 font-semibold shadow-2xs border border-sky-200/60 dark:border-sky-800/60"
                                  : "text-[#64748b] dark:text-slate-400 hover:bg-[#f1f5f9] dark:hover:bg-slate-800/60 hover:text-[#0f172a] dark:hover:text-white"
                              }`
                            : `px-2.5 py-2 justify-between gap-2 ${
                                isActive
                                  ? "bg-[#e0f2fe]/80 dark:bg-sky-950/50 text-[#0369a1] dark:text-sky-300 font-semibold"
                                  : "text-[#334155] dark:text-slate-400 hover:bg-[#f1f5f9]/80 dark:hover:bg-slate-800/60 hover:text-[#0f172a] dark:hover:text-slate-200"
                              }`
                        }`}
                      >
                        {/* Active Organic Left Indicator */}
                        {!isMini && isActive && (
                          <div className="w-1 h-4 rounded-full bg-[#0284c7] dark:bg-sky-400 absolute left-1" />
                        )}

                        <div
                          className={`flex items-center gap-2.5 min-w-0 truncate ${!isMini ? "pl-1.5" : ""}`}
                        >
                          <span
                            className={`flex items-center justify-center shrink-0 transition-colors ${
                              isActive
                                ? "text-[#0284c7] dark:text-sky-400"
                                : "text-[#94a3b8] group-hover:text-[#334155] dark:group-hover:text-slate-300"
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
            );

            return (
              <div
                key={section.id}
                className={`space-y-1 ${
                  idx > 0
                    ? isMini
                      ? "pt-2 border-t border-[#f1f5f9] dark:border-slate-800"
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
                      className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-[6px] text-[10.5px] font-bold uppercase tracking-wider transition-all duration-150 cursor-pointer group ${
                        isSectionCollapsed && hasActiveItem
                          ? "bg-[#e0f2fe]/50 dark:bg-sky-950/30 text-[#0369a1] dark:text-sky-300"
                          : "text-[#64748b] dark:text-slate-400 hover:text-[#0f172a] dark:hover:text-slate-200 hover:bg-[#f1f5f9]/75 dark:hover:bg-slate-800/50"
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
                        <ChevronDown
                          size={14}
                          strokeWidth={1.75}
                          className={`text-[#94a3b8] group-hover:text-[#334155] dark:group-hover:text-slate-200 transition-transform duration-200 ${
                            isSectionCollapsed ? "-rotate-90" : "rotate-0"
                          }`}
                        />
                      </span>
                    </button>
                  ) : (
                    <h3 className="px-2.5 py-1 text-[10.5px] font-bold text-[#64748b] dark:text-slate-400 uppercase tracking-wider">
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
                          duration: 0.22,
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
        </div>

        {/* 5. Bottom Utility */}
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
                className={`flex items-center rounded-xl text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-[#e0f2fe]/70 dark:hover:bg-sky-950/50 hover:text-[#0369a1] dark:hover:text-sky-300 border border-transparent hover:border-sky-200/70 dark:hover:border-sky-800/60 transition-colors cursor-pointer ${
                  isMini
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
              className={`flex items-center rounded-xl text-xs font-medium text-slate-600 dark:text-slate-400 hover:bg-white dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white border border-transparent hover:border-slate-200/80 dark:hover:border-slate-700 transition-colors cursor-pointer ${
                isMini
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
              className={`flex items-center rounded-xl text-xs font-medium text-slate-600 dark:text-slate-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 hover:text-rose-600 dark:hover:text-rose-400 transition-colors cursor-pointer ${
                isMini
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
        </div>
      </div>
    );
  };

  return (
    <>
      {/* Desktop Fixed Sidebar with Dynamic Width (Expanded: 240px on lg / 256px on xl+, Collapsed: 72px) */}
      <aside
        className={`hidden lg:block h-screen fixed inset-y-0 left-0 z-30 transition-all duration-300 ease-in-out ${
          collapsed ? "w-[72px]" : "w-60 xl:w-64"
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
