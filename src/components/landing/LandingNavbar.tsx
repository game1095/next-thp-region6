"use client";

import React, { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { signOut, useSession } from "next-auth/react";
import { useQueryClient } from "@tanstack/react-query";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  AlertTriangle,
  ArrowRight,
  Bell,
  CheckCircle2,
  ChevronDown,
  Clock3,
  LayoutDashboard,
  LogOut,
  Menu,
  X,
} from "lucide-react";
import { getOfficeContacts } from "@/actions/contacts";
import { contactsQueryKey } from "@/hooks/useContacts";
import { getPublicExecutives } from "@/actions/executives";
import { executivesQueryKey } from "@/hooks/useExecutives";
import { getMyNotificationsAction } from "@/actions/notifications";
import type {
  NotificationFeedPayload,
  NotificationItem,
} from "@/lib/notification-types";
import { TactileIcon, type TactileIconName } from "./TactileIcon";
import { getTactileDeptStyle } from "./tactileTheme";

const PhoneDirectoryModal = dynamic(() => import("./PhoneDirectoryModal"), {
  ssr: false,
});
const ExecutiveDirectoryModal = dynamic(
  () => import("./ExecutiveDirectoryModal"),
  {
    ssr: false,
  },
);
import {
  dispatchExpandSection,
  getLandingSectionPrefsServerSnapshot,
  getLandingSectionPrefsSnapshot,
  parseLandingSectionPrefs,
  subscribeToLandingSectionPrefs,
  type LandingSectionId,
} from "./landingSectionPrefs";

interface NavItemConfig {
  label: string;
  iconName: TactileIconName;
  href: string;
  sectionId: LandingSectionId;
  activeBg: string;
  mobileBg: string;
}

const NAV_ITEMS_BY_ID: Record<LandingSectionId, NavItemConfig> = {
  "systems-manuals": {
    label: "ระบบงาน / คู่มือ",
    iconName: "apps",
    href: "#systems-manuals",
    sectionId: "systems-manuals",
    activeBg: "bg-[#FFD43B]",
    mobileBg: "bg-[#FFD43B]/35 hover:bg-[#FFD43B]",
  },
  "latest-news": {
    label: "ข่าวสารล่าสุด",
    iconName: "megaphone",
    href: "#latest-news",
    sectionId: "latest-news",
    activeBg: "bg-[#38BDF8]",
    mobileBg: "bg-[#38BDF8]/35 hover:bg-[#38BDF8]",
  },
  "public-documents": {
    label: "ระบบสารบรรณ",
    iconName: "circular",
    href: "#public-documents",
    sectionId: "public-documents",
    activeBg: "bg-[#34D399]",
    mobileBg: "bg-[#34D399]/35 hover:bg-[#34D399]",
  },
};

/**
 * Tactile Pop & Friendly Postal Floating Navbar (landing.md V3.1)
 * - Crisp white capsule with 2px solid #18181B border & hard offset shadow
 * - Candy-coated active states, bouncy button physics, and Phone Directory modal
 */
export default function LandingNavbar() {
  const { data: session, status } = useSession();
  const queryClient = useQueryClient();
  const prefersReducedMotion = useReducedMotion();

  const isAuthenticated = status === "authenticated" && Boolean(session?.user);
  const loggedInName =
    session?.user?.name?.trim() || session?.user?.username?.trim() || "";
  const loggedInUsername = session?.user?.username?.trim() || "";
  const loggedInInitial = (loggedInName[0] || "U").toUpperCase();
  const loggedInSubLabel = session?.user?.department_code
    ? `ฝ่าย ${session.user.department_code}`
    : session?.user?.local_po_name
      ? session.user.local_po_name
      : session?.user?.role === "admin"
        ? "ผู้ดูแลระบบ"
        : "เจ้าหน้าที่";
  const avatarToneClass = session?.user?.department_code
    ? getTactileDeptStyle(session.user.department_code).bg
    : session?.user?.role === "local_po_user"
      ? "bg-[#38BDF8]"
      : "bg-[#FFD43B]";
  const badgeSoftToneClass = session?.user?.department_code
    ? getTactileDeptStyle(session.user.department_code).softBg
    : session?.user?.role === "local_po_user"
      ? "bg-[#E0F2FE]"
      : "bg-[#FEF08A]";

  const rawPrefs = useSyncExternalStore(
    subscribeToLandingSectionPrefs,
    getLandingSectionPrefsSnapshot,
    getLandingSectionPrefsServerSnapshot
  );
  const prefs = useMemo(() => parseLandingSectionPrefs(rawPrefs), [rawPrefs]);
  const { hideNavbar } = prefs;
  const orderedNavItems = useMemo(
    () => prefs.order.map((id) => NAV_ITEMS_BY_ID[id]),
    [prefs.order]
  );

  const [scrolled, setScrolled] = useState(false);
  const [activeSection, setActiveSection] = useState<string | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [phoneModalOpen, setPhoneModalOpen] = useState(false);
  const [executiveModalOpen, setExecutiveModalOpen] = useState(false);
  const [notifUnreadCount, setNotifUnreadCount] = useState(0);
  const [notifItems, setNotifItems] = useState<NotificationItem[]>([]);
  const userMenuRef = useRef<HTMLDivElement>(null);

  // Live unread notification badge on Landing Navbar for authenticated staff
  useEffect(() => {
    if (!isAuthenticated) return;
    let closed = false;
    let es: EventSource | null = null;

    const applyFeed = (feed: NotificationFeedPayload) => {
      if (closed) return;
      setNotifUnreadCount(feed.unreadCount || 0);
      setNotifItems((feed.items || []).filter((n) => !n.isRead).slice(0, 3));
    };

    try {
      es = new EventSource("/api/notifications/stream");
      es.addEventListener("init", (event) => {
        try {
          applyFeed(
            JSON.parse((event as MessageEvent<string>).data) as NotificationFeedPayload
          );
        } catch {
          // Ignore malformed event
        }
      });
      es.addEventListener("sync", (event) => {
        try {
          applyFeed(
            JSON.parse((event as MessageEvent<string>).data) as NotificationFeedPayload
          );
        } catch {
          // Ignore malformed event
        }
      });
      es.addEventListener("notification", (event) => {
        if (closed) return;
        try {
          const incoming = JSON.parse(
            (event as MessageEvent<string>).data
          ) as NotificationItem;
          if (!incoming.isRead) {
            setNotifUnreadCount((c) => c + 1);
            setNotifItems((prev) =>
              prev.some((n) => n.id === incoming.id)
                ? prev
                : [incoming, ...prev].slice(0, 3)
            );
          }
        } catch {
          // Ignore malformed event
        }
      });
      es.onerror = () => {
        es?.close();
        es = null;
      };
    } catch {
      void getMyNotificationsAction().then(applyFeed).catch(() => {});
    }

    return () => {
      closed = true;
      es?.close();
    };
  }, [isAuthenticated]);

  const effectiveUnreadCount = isAuthenticated ? notifUnreadCount : 0;
  const effectiveUnreadItems = isAuthenticated ? notifItems : [];

  useEffect(() => {
    if (!userMenuOpen) return;
    const handleClickOutside = (event: MouseEvent) => {
      if (
        userMenuRef.current &&
        !userMenuRef.current.contains(event.target as Node)
      ) {
        setUserMenuOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setUserMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [userMenuOpen]);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 36);

      const offset = 180;
      let current: string | null = null;
      let closestTop = -Infinity;
      for (const item of orderedNavItems) {
        const el = document.getElementById(item.sectionId);
        if (!el) continue;
        const rect = el.getBoundingClientRect();
        if (rect.top <= offset && rect.top > closestTop) {
          closestTop = rect.top;
          current = item.sectionId;
        }
      }
      setActiveSection(current);
    };

    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, [orderedNavItems]);

  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth >= 1024) {
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  const handlePrefetchContacts = () => {
    queryClient.prefetchQuery({
      queryKey: contactsQueryKey(),
      queryFn: () => getOfficeContacts(),
      staleTime: 1000 * 30,
    });
  };

  const handleOpenPhoneModal = () => {
    setMobileMenuOpen(false);
    setExecutiveModalOpen(false);
    setPhoneModalOpen(true);
  };

  const handlePrefetchExecutives = () => {
    queryClient.prefetchQuery({
      queryKey: executivesQueryKey(),
      queryFn: () => getPublicExecutives(),
      staleTime: 1000 * 30,
    });
  };

  const handleOpenExecutiveModal = () => {
    setMobileMenuOpen(false);
    setPhoneModalOpen(false);
    setExecutiveModalOpen(true);
  };

  const staffHref = isAuthenticated ? "/dashboard" : "/login";

  if (hideNavbar) {
    return null;
  }

  return (
    <>
      <header
        className={`fixed inset-x-0 z-50 px-3 transition-all duration-300 sm:px-6 ${
          scrolled ? "top-2.5 sm:top-3" : "top-3 sm:top-5"
        }`}
      >
        <div className="mx-auto max-w-7xl">
          <nav
            aria-label="เมนูหลัก"
            className="flex h-[58px] w-full items-center justify-between gap-2 rounded-2xl border-2 border-[#18181B] bg-white px-2.5 shadow-[4px_4px_0px_#18181B] sm:h-[62px] sm:px-4"
          >
            {/* Left: Brand Stamp Pill + Mobile Menu Button */}
            <div className="flex min-w-0 items-center gap-2 sm:gap-2.5">
              <button
                type="button"
                onClick={() => setMobileMenuOpen((prev) => !prev)}
                aria-label={mobileMenuOpen ? "ปิดเมนู" : "เปิดเมนู"}
                aria-expanded={mobileMenuOpen}
                className="tactile-btn-xs inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl bg-[#FAF8F5] text-[#18181B] hover:bg-[#FFD43B] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#FF3B30]/40 sm:h-10 sm:w-10 lg:hidden"
              >
                {mobileMenuOpen ? <X size={18} strokeWidth={2.4} /> : <Menu size={18} strokeWidth={2.4} />}
              </button>

              <a
                href="#top"
                onClick={(e) => {
                  e.preventDefault();
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
                className="group inline-flex min-w-0 items-center gap-2 rounded-xl pr-1 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#FF3B30]/40 sm:gap-2.5"
              >
                <span className="tactile-sticker inline-flex h-8.5 w-8.5 shrink-0 -rotate-3 items-center justify-center rounded-xl bg-[#FF3B30] group-hover:rotate-0 sm:h-9 sm:w-9">
                  <TactileIcon name="postal-stamp" size={19} accentColor="#FFD43B" />
                </span>
                <div className="flex min-w-0 flex-col leading-none">
                  <span className="font-display-prompt truncate text-[13.5px] font-extrabold tracking-tight text-[#18181B] sm:text-[15px]">
                    ไปรษณีย์เขต 6
                  </span>
                  <span className="mt-0.5 hidden font-mono text-[9.5px] font-bold tracking-wider text-neutral-500 min-[380px]:block sm:text-[10px]">
                    REGION 6 PORTAL
                  </span>
                </div>
              </a>
            </div>

            {/* Center: Desktop Navigation Items (synced with user section order) */}
            <ul className="hidden items-center gap-0.5 lg:flex xl:gap-1">
              {orderedNavItems.map(
                ({ label, iconName, href, sectionId, activeBg }) => {
                  const isActive = activeSection === sectionId;
                  return (
                    <motion.li
                      key={sectionId}
                      layout={!prefersReducedMotion}
                      transition={{
                        type: "spring",
                        stiffness: 420,
                        damping: 32,
                      }}
                    >
                      <a
                        href={href}
                        onClick={() => dispatchExpandSection(sectionId)}
                        className={`inline-flex items-center gap-1.5 rounded-xl px-2 py-2 text-[12px] font-bold whitespace-nowrap transition-all duration-200 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#FF3B30]/40 xl:gap-1.5 xl:px-3 xl:text-[13px] ${
                          isActive
                            ? `${activeBg} border-2 border-[#18181B] text-[#18181B] shadow-[2px_2px_0px_#18181B]`
                            : "border-2 border-transparent text-[#18181B] hover:border-[#18181B] hover:bg-[#FAF8F5] hover:shadow-[2px_2px_0px_#18181B]"
                        }`}
                      >
                        <TactileIcon name={iconName} size={15} />
                        <span>{label}</span>
                      </a>
                    </motion.li>
                  );
                }
              )}

              {/* 4th Menu Item: Phone Directory Modal */}
              <li>
                <button
                  type="button"
                  onClick={handleOpenPhoneModal}
                  onMouseEnter={handlePrefetchContacts}
                  onFocus={handlePrefetchContacts}
                  className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-2 py-2 text-[12px] font-bold whitespace-nowrap transition-all duration-200 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#FF3B30]/40 xl:gap-1.5 xl:px-3 xl:text-[13px] ${
                    phoneModalOpen
                      ? "border-2 border-[#18181B] bg-[#C084FC]/60 text-[#18181B] shadow-[2px_2px_0px_#18181B]"
                      : "border-2 border-transparent text-[#18181B] hover:border-[#18181B] hover:bg-[#FAF8F5] hover:shadow-[2px_2px_0px_#18181B]"
                  }`}
                >
                  <TactileIcon name="hotline" size={15} accentColor="#C084FC" />
                  <span>หมายเลขโทรศัพท์</span>
                </button>
              </li>

              {/* 5th Menu Item: Executive Directory Modal */}
              <li>
                <button
                  type="button"
                  onClick={handleOpenExecutiveModal}
                  onMouseEnter={handlePrefetchExecutives}
                  onFocus={handlePrefetchExecutives}
                  className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-2 py-2 text-[12px] font-bold whitespace-nowrap transition-all duration-200 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#FF3B30]/40 xl:gap-1.5 xl:px-3 xl:text-[13px] ${
                    executiveModalOpen
                      ? "border-2 border-[#18181B] bg-[#FF3B30]/20 text-[#18181B] shadow-[2px_2px_0px_#18181B]"
                      : "border-2 border-transparent text-[#18181B] hover:border-[#18181B] hover:bg-[#FAF8F5] hover:shadow-[2px_2px_0px_#18181B]"
                  }`}
                >
                  <TactileIcon name="executives" size={15} accentColor="#FFD43B" />
                  <span>ทำเนียบผู้บริหาร</span>
                </button>
              </li>
            </ul>

            {/* Right: Authenticated Postal Profile Capsule or Staff Login Button */}
            <div className="flex shrink-0 items-center">
              {isAuthenticated ? (
                <div ref={userMenuRef} className="relative">
                  <button
                    type="button"
                    onClick={() => setUserMenuOpen((prev) => !prev)}
                    aria-haspopup="menu"
                    aria-expanded={userMenuOpen}
                    aria-label={`บัญชีผู้ใช้ ${loggedInName}`}
                    className={`tactile-btn-xs group relative inline-flex h-[42px] max-w-[175px] cursor-pointer items-center gap-2 rounded-xl py-1 pr-2.5 pl-1.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#FF3B30]/40 sm:max-w-[240px] sm:gap-2.5 sm:pr-3 ${
                      userMenuOpen
                        ? "bg-[#FFFDF8] ring-2 ring-[#FF3B30]/20"
                        : "bg-[#FAF8F5] hover:bg-[#FFFDF8]"
                    }`}
                  >
                    <span
                      className={`relative inline-flex h-7.5 w-7.5 shrink-0 items-center justify-center rounded-[9px] border-2 border-[#18181B] font-display-prompt text-[12px] font-extrabold text-[#18181B] sm:h-8 sm:w-8 sm:text-[12.5px] ${avatarToneClass}`}
                    >
                      {loggedInInitial}
                      <span
                        aria-hidden="true"
                        className="absolute -right-0.5 -bottom-0.5 h-2.5 w-2.5 rounded-full border-[1.5px] border-white bg-[#34D399]"
                      />
                    </span>

                    <div className="min-w-0 leading-tight">
                      <p className="font-display-prompt truncate text-[12px] font-bold text-[#18181B] sm:text-[12.5px]">
                        {loggedInName}
                      </p>
                      <p className="hidden truncate text-[10.5px] font-semibold text-neutral-500 sm:block">
                        {loggedInSubLabel}
                      </p>
                    </div>

                    <ChevronDown
                      size={14}
                      strokeWidth={2.3}
                      className={`shrink-0 text-neutral-500 transition-transform duration-200 group-hover:text-[#18181B] ${
                        userMenuOpen ? "rotate-180 text-[#18181B]" : ""
                      }`}
                    />
                    {effectiveUnreadCount > 0 && (
                      <span
                        title={`มีการแจ้งเตือนใหม่ ${effectiveUnreadCount} รายการ`}
                        className="absolute -top-2 -right-2 inline-flex h-5 min-w-5 items-center justify-center rounded-full border-2 border-[#18181B] bg-[#FF3B30] px-1 font-mono text-[10px] font-extrabold leading-none text-white shadow-[1.5px_1.5px_0px_#18181B]"
                      >
                        {effectiveUnreadCount > 99
                          ? "99+"
                          : effectiveUnreadCount}
                      </span>
                    )}
                  </button>

                  <AnimatePresence>
                    {userMenuOpen && (
                      <motion.div
                        role="menu"
                        initial={{ opacity: 0, y: -6, scale: 0.98 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: -6, scale: 0.98 }}
                        transition={{
                          duration: 0.16,
                          ease: [0.22, 1, 0.36, 1],
                        }}
                        className="absolute top-[calc(100%+10px)] right-0 z-50 w-[272px] overflow-hidden rounded-2xl border-2 border-[#18181B] bg-[#FFFDF8] shadow-[6px_6px_0px_#18181B]"
                      >
                        {/* Signature Air Mail Top Accent */}
                        <div
                          aria-hidden="true"
                          className="airmail-stripe h-2 w-full border-b-2 border-[#18181B]"
                        />

                        {/* Profile Identity Header */}
                        <div className="flex items-center gap-3 border-b border-[#E4E4E7] bg-white px-4 py-3.5">
                          <span
                            className={`relative inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border-2 border-[#18181B] font-display-prompt text-[15px] font-extrabold text-[#18181B] shadow-[2px_2px_0px_#18181B] ${avatarToneClass}`}
                          >
                            {loggedInInitial}
                            <span
                              aria-hidden="true"
                              className="absolute -right-0.5 -bottom-0.5 h-3 w-3 rounded-full border-2 border-white bg-[#34D399]"
                            />
                          </span>
                          <div className="min-w-0 flex-1">
                            <p className="font-display-prompt truncate text-[13.5px] font-bold text-[#18181B]">
                              {loggedInName}
                            </p>
                            <div className="mt-1 flex flex-wrap items-center gap-1.5">
                              <span
                                className={`inline-flex items-center rounded-md border border-[#18181B]/20 px-1.5 py-0.5 text-[10.5px] font-bold text-[#18181B] ${badgeSoftToneClass}`}
                              >
                                {loggedInSubLabel}
                              </span>
                              {loggedInUsername && (
                                <span className="truncate font-mono text-[10.5px] font-medium text-neutral-500">
                                  @{loggedInUsername}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* Unread Notifications Preview (when staff has unread alerts) */}
                        {effectiveUnreadCount > 0 && (
                          <div className="border-b border-[#E4E4E7] bg-[#FEF08A]/35 px-3 py-2.5">
                            <div className="mb-1.5 flex items-center justify-between gap-2">
                              <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold text-[#18181B]">
                                <Bell size={12.5} strokeWidth={2.4} className="text-[#FF3B30]" />
                                <span>การแจ้งเตือนใหม่</span>
                              </span>
                              <span className="rounded-full border border-[#18181B] bg-[#FF3B30] px-1.5 py-0.5 font-mono text-[9.5px] font-extrabold leading-none text-white">
                                {effectiveUnreadCount}
                              </span>
                            </div>
                            <div className="space-y-1">
                              {effectiveUnreadItems.map((item) => (
                                <Link
                                  key={item.id}
                                  href={item.linkUrl || "/dashboard"}
                                  role="menuitem"
                                  onClick={() => setUserMenuOpen(false)}
                                  className="flex items-start gap-2 rounded-lg border border-transparent bg-white/80 px-2 py-1.5 text-[11.5px] transition-colors hover:border-[#18181B] hover:bg-white"
                                >
                                  <span className="mt-0.5 shrink-0">
                                    {item.type === "urgent_document" ||
                                    item.type === "overdue" ? (
                                      <AlertTriangle
                                        size={12}
                                        className="text-[#FF3B30]"
                                      />
                                    ) : item.type === "responses_completed" ? (
                                      <CheckCircle2
                                        size={12}
                                        className="text-[#059669]"
                                      />
                                    ) : (
                                      <Clock3
                                        size={12}
                                        className="text-[#D97706]"
                                      />
                                    )}
                                  </span>
                                  <span className="line-clamp-1 font-bold text-[#18181B]">
                                    {item.title}
                                  </span>
                                </Link>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* Quick Portal Actions */}
                        <div className="space-y-1.5 p-2.5">
                          <Link
                            href="/dashboard"
                            role="menuitem"
                            onClick={() => setUserMenuOpen(false)}
                            className="tactile-btn-xs flex w-full items-center justify-between rounded-xl bg-[#FF3B30] px-3.5 py-2.5 font-display-prompt text-[13px] font-bold text-white hover:bg-[#E03127]"
                          >
                            <span className="inline-flex items-center gap-2">
                              <LayoutDashboard size={15} strokeWidth={2.2} />
                              <span>เข้าสู่แดชบอร์ด</span>
                            </span>
                            <ArrowRight size={14} strokeWidth={2.5} />
                          </Link>

                          <Link
                            href="/documents"
                            role="menuitem"
                            onClick={() => setUserMenuOpen(false)}
                            className="flex w-full items-center gap-2.5 rounded-xl border-2 border-transparent px-3 py-2 text-[12.5px] font-bold text-[#18181B] transition-colors hover:border-[#18181B] hover:bg-white"
                          >
                            <TactileIcon name="circular" size={16} />
                            <span>ระบบงานสารบรรณ</span>
                          </Link>

                          <div className="border-t border-[#E4E4E7] pt-1.5">
                            <button
                              type="button"
                              role="menuitem"
                              onClick={() => {
                                setUserMenuOpen(false);
                                signOut({ callbackUrl: "/" });
                              }}
                              className="flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2 text-[12.5px] font-bold text-[#DC2626] transition-colors hover:bg-[#FEF2F2]"
                            >
                              <LogOut size={15} strokeWidth={2.2} />
                              <span>ออกจากระบบ</span>
                            </button>
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              ) : (
                <Link
                  href={staffHref}
                  className="tactile-btn inline-flex items-center gap-1.5 rounded-xl bg-[#18181B] px-3 py-2 font-display-prompt text-[12px] font-bold whitespace-nowrap text-white hover:bg-[#FF3B30] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#FF3B30]/40 sm:px-3.5 sm:text-[13px] xl:px-4"
                >
                  <span className="hidden sm:inline lg:hidden xl:inline">
                    เข้าสู่ระบบเจ้าหน้าที่
                  </span>
                  <span className="sm:hidden lg:inline xl:hidden">
                    เจ้าหน้าที่
                  </span>
                  <ArrowRight size={14} strokeWidth={2.5} />
                </Link>
              )}
            </div>
          </nav>

          {/* Mobile Drawer (< 1024px) */}
          <AnimatePresence>
            {mobileMenuOpen && (
              <motion.div
                initial={{ opacity: 0, y: -10, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -10, scale: 0.98 }}
                transition={{ duration: 0.2, ease: [0.34, 1.56, 0.64, 1] }}
                className="mt-2.5 overflow-hidden rounded-3xl border-2 border-[#18181B] bg-white p-3.5 shadow-[6px_6px_0px_#18181B] lg:hidden"
              >
                <div className="flex flex-col gap-2">
                  {orderedNavItems.map(
                    ({ label, iconName, href, sectionId, mobileBg }) => (
                      <a
                        key={sectionId}
                        href={href}
                        onClick={() => {
                          dispatchExpandSection(sectionId);
                          setMobileMenuOpen(false);
                        }}
                        className={`tactile-btn-xs flex items-center gap-3 rounded-2xl ${mobileBg} px-4 py-3 text-[14px] font-bold text-[#18181B]`}
                      >
                        <TactileIcon name={iconName} size={18} />
                        <span>{label}</span>
                      </a>
                    )
                  )}

                  <button
                    type="button"
                    onClick={handleOpenPhoneModal}
                    className="tactile-btn-xs flex w-full cursor-pointer items-center gap-3 rounded-2xl bg-[#C084FC]/30 px-4 py-3 text-left text-[14px] font-bold text-[#18181B] hover:bg-[#C084FC]/60"
                  >
                    <TactileIcon name="hotline" size={18} accentColor="#C084FC" />
                    <span>หมายเลขโทรศัพท์ที่ทำการ</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleOpenExecutiveModal}
                    className="tactile-btn-xs flex w-full cursor-pointer items-center gap-3 rounded-2xl bg-[#FF3B30]/15 px-4 py-3 text-left text-[14px] font-bold text-[#18181B] hover:bg-[#FF3B30]/30"
                  >
                    <TactileIcon name="executives" size={18} accentColor="#FFD43B" />
                    <span>ทำเนียบผู้บริหาร ปข.6</span>
                  </button>

                  <div className="mt-1 space-y-2.5 border-t border-[#E4E4E7] pt-3">
                    {isAuthenticated ? (
                      <>
                        <div className="overflow-hidden rounded-2xl border-2 border-[#18181B] bg-[#FAF8F5]">
                          <div
                            aria-hidden="true"
                            className="airmail-stripe h-1.5 w-full border-b-2 border-[#18181B]"
                          />
                          <div className="flex items-center gap-3 px-3.5 py-2.5">
                            <span
                              className={`relative inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border-2 border-[#18181B] font-display-prompt text-[14px] font-extrabold text-[#18181B] ${avatarToneClass}`}
                            >
                              {loggedInInitial}
                              <span
                                aria-hidden="true"
                                className="absolute -right-0.5 -bottom-0.5 h-2.5 w-2.5 rounded-full border-[1.5px] border-white bg-[#34D399]"
                              />
                            </span>
                            <div className="min-w-0 flex-1 leading-tight">
                              <p className="font-display-prompt truncate text-[13.5px] font-bold text-[#18181B]">
                                {loggedInName}
                              </p>
                              <div className="mt-1 flex items-center gap-1.5">
                                <span
                                  className={`inline-flex items-center rounded-md border border-[#18181B]/20 px-1.5 py-0.5 text-[10.5px] font-bold text-[#18181B] ${badgeSoftToneClass}`}
                                >
                                  {loggedInSubLabel}
                                </span>
                                {loggedInUsername && (
                                  <span className="truncate font-mono text-[10.5px] font-medium text-neutral-500">
                                    @{loggedInUsername}
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                        </div>

                        <div className="flex flex-col gap-2 min-[400px]:flex-row min-[400px]:items-center">
                          <Link
                            href="/dashboard"
                            onClick={() => setMobileMenuOpen(false)}
                            className="tactile-btn inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#FF3B30] px-4 py-2.5 font-display-prompt text-[13px] font-bold text-white"
                          >
                            <LayoutDashboard size={15} strokeWidth={2.2} />
                            <span>เข้าสู่แดชบอร์ด</span>
                            <ArrowRight size={14} strokeWidth={2.5} />
                          </Link>

                          <button
                            type="button"
                            onClick={() => {
                              setMobileMenuOpen(false);
                              signOut({ callbackUrl: "/" });
                            }}
                            className="tactile-btn-xs inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-white px-3.5 py-2.5 font-display-prompt text-[13px] font-bold text-[#DC2626] hover:bg-[#FEF2F2]"
                          >
                            <LogOut size={15} strokeWidth={2.2} />
                            <span>ออกจากระบบ</span>
                          </button>
                        </div>
                      </>
                    ) : (
                      <Link
                        href={staffHref}
                        onClick={() => setMobileMenuOpen(false)}
                        className="tactile-btn inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#18181B] px-4 py-2.5 font-display-prompt text-[13px] font-bold text-white hover:bg-[#FF3B30]"
                      >
                        <span>เข้าสู่ระบบเจ้าหน้าที่</span>
                        <ArrowRight size={14} strokeWidth={2.5} />
                      </Link>
                    )}
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </header>

      {/* Backoffice Phone Directory Modal (lazy-loaded on first open) */}
      {phoneModalOpen && (
        <PhoneDirectoryModal
          open={phoneModalOpen}
          onClose={() => setPhoneModalOpen(false)}
        />
      )}

      {/* Region 6 Executive Directory Modal (lazy-loaded on first open) */}
      {executiveModalOpen && (
        <ExecutiveDirectoryModal
          open={executiveModalOpen}
          onClose={() => setExecutiveModalOpen(false)}
        />
      )}
    </>
  );
}
