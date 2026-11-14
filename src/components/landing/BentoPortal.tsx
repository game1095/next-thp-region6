"use client";

import React, { useState, useEffect, useMemo, useRef } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { useSession, signOut } from "next-auth/react";
import {
  FileText,
  Newspaper,
  BookOpenCheck,
  PhoneCall,
  MapPin,
  ArrowRight,
  ArrowUpRight,
  Search,
  X,
  Clock,
  Sparkles,
  ShieldCheck,
  Building2,
  Phone,
  Check,
  Copy,
  LogOut,
  LayoutDashboard,
  Code2,
  Flame,
  Images,
  Layers,
  Zap,
  Atom,
  FileCode2,
  Palette,
  Boxes,
  Database,
  Table2,
  Monitor,
  Laptop,
  Truck,
} from "lucide-react";

import PublicMemoTable from "./PublicMemoTable";
import NewsSection from "./NewsSection";
import SystemsSection from "./SystemsSection";
import type { PublicDocumentItem } from "@/actions/documents";
import type { SystemCategoryItem } from "./SystemsSection";
import type { NewsItem } from "./NewsDetailLightboxModal";
import type { LandingStats } from "@/actions/landing";

// 9 Provinces Data in Region 6
const REGION_6_PROVINCES = [
  {
    province: "พิษณุโลก",
    po_name: "ปณ.พิษณุโลก (สำนักงานใหญ่ ปข.6)",
    postcode: "65000",
    phone: "055-258-001",
    total_pos: 18,
  },
  {
    province: "นครสวรรค์",
    po_name: "ปณ.นครสวรรค์",
    postcode: "60000",
    phone: "056-221-001",
    total_pos: 16,
  },
  {
    province: "ตาก",
    po_name: "ปณ.ตาก / ปณ.แม่สอด",
    postcode: "63000",
    phone: "055-511-001",
    total_pos: 10,
  },
  {
    province: "กำแพงเพชร",
    po_name: "ปณ.กำแพงเพชร",
    postcode: "62000",
    phone: "055-711-001",
    total_pos: 11,
  },
  {
    province: "พิจิตร",
    po_name: "ปณ.พิจิตร",
    postcode: "66000",
    phone: "056-611-001",
    total_pos: 12,
  },
  {
    province: "สุโขทัย",
    po_name: "ปณ.สุโขทัย",
    postcode: "64000",
    phone: "055-611-001",
    total_pos: 9,
  },
  {
    province: "อุตรดิตถ์",
    po_name: "ปณ.อุตรดิตถ์",
    postcode: "53000",
    phone: "055-411-001",
    total_pos: 9,
  },
  {
    province: "เพชรบูรณ์",
    po_name: "ปณ.เพชรบูรณ์",
    postcode: "67000",
    phone: "056-711-001",
    total_pos: 11,
  },
  {
    province: "อุทัยธานี",
    po_name: "ปณ.อุทัยธานี",
    postcode: "61000",
    phone: "056-511-001",
    total_pos: 8,
  },
];

const KEY_INTERNAL_PHONES = [
  {
    label: "ส่วนบริหารงานทั่วไป (กลาง)",
    number: "055-258-001 ต่อ 101",
    code: "อบ.",
  },
  {
    label: "ศูนย์ควบคุมการขนส่ง ปข.6",
    number: "055-258-001 ต่อ 201",
    code: "รป.",
  },
  {
    label: "แจ้งเหตุขัดข้องระบบไอที",
    number: "055-258-002 ต่อ 202",
    code: "ทข.",
  },
];

// Standardized Tech Stack Specification adhering to landing.md Airbnb theme
const TECH_STACK_ITEMS = [
  { name: "Next.js 16", category: "Fullstack Framework", icon: Zap },
  { name: "React 19", category: "UI Architecture", icon: Atom },
  { name: "TypeScript", category: "Strict Type Safety", icon: FileCode2 },
  { name: "Tailwind v4", category: "Modern Engine", icon: Palette },
  { name: "Prisma 7", category: "Type-safe ORM", icon: Boxes },
  { name: "PostgreSQL", category: "Relational DB", icon: Database },
  { name: "TanStack", category: "Data Grid", icon: Table2 },
  { name: "NextAuth.js", category: "Auth & RBAC", icon: ShieldCheck },
  { name: "Framer Motion", category: "3D Animations", icon: Sparkles },
  { name: "Lucide Icons", category: "Vector Design System", icon: Layers },
];

export type DrillDownTab = "memos" | "news" | "systems" | "phone";

function getSystemItemVisual(item: {
  type: "system" | "manual";
  deptCode: string;
  title: string;
}) {
  if (item.type === "manual") {
    if (item.deptCode === "กง.") {
      return {
        icon: BookOpenCheck,
        bg: "bg-amber-50 text-amber-600 border-amber-200/70",
        tag: "PDF",
        tagColor: "bg-amber-100/80 text-amber-700",
      };
    }
    return {
      icon: FileText,
      bg: "bg-rose-50 text-rose-600 border-rose-200/70",
      tag: "PDF",
      tagColor: "bg-rose-100/80 text-rose-700",
    };
  }

  // System (online)
  if (item.deptCode === "รป.") {
    if (item.title.includes("ขนส่ง") || item.title.includes("EMS")) {
      return {
        icon: Truck,
        bg: "bg-indigo-50 text-indigo-600 border-indigo-200/70",
        tag: "ออนไลน์",
        tagColor: "bg-indigo-100/80 text-indigo-700",
      };
    }
    return {
      icon: Laptop,
      bg: "bg-emerald-50 text-emerald-600 border-emerald-200/70",
      tag: "ออนไลน์",
      tagColor: "bg-emerald-100/80 text-emerald-700",
    };
  }

  return {
    icon: Monitor,
    bg: "bg-blue-50 text-blue-600 border-blue-200/70",
    tag: "ออนไลน์",
    tagColor: "bg-blue-100/80 text-blue-700",
  };
}

interface BentoPortalProps {
  liveNews: NewsItem[];
  systemsCategories: SystemCategoryItem[];
  publicDocsResult: {
    documents: PublicDocumentItem[];
    pagination: {
      page: number;
      limit: number;
      total: number;
      totalPages: number;
    };
  };
  filterOptions: {
    departments: { id: number; code: string; name: string }[];
    docTypes: { id: number; name: string }[];
  };
  stats: LandingStats;
}

/**
 * 3D Interactive Tilt Card Component
 * Delivers realistic 3D perspective tilt, dynamic mouse-following spotlight,
 * luminous border spotlight beam, and specular glassmorphism sheen
 */
function TiltCard3D({
  children,
  className = "",
  onClick,
  maxTilt = 3.5,
  glare = true,
}: {
  children: React.ReactNode;
  className?: string;
  onClick?: () => void;
  maxTilt?: number;
  glare?: boolean;
}) {
  const cardRef = useRef<HTMLDivElement>(null);
  const [transform, setTransform] = useState(
    "perspective(1200px) rotateX(0deg) rotateY(0deg) translateZ(0px)",
  );
  const [glarePos, setGlarePos] = useState({ x: 50, y: 50, opacity: 0 });
  const [rot, setRot] = useState({ x: 0, y: 0 });
  const [isHovered, setIsHovered] = useState(false);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const percentX = x / rect.width;
    const percentY = y / rect.height;
    const rotX = (0.5 - percentY) * (maxTilt * 2);
    const rotY = (percentX - 0.5) * (maxTilt * 2);

    setRot({ x: rotX, y: rotY });
    setTransform(
      `perspective(1200px) rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg) translateZ(10px) scale3d(1.008, 1.008, 1.008)`,
    );
    setGlarePos({
      x: Math.round(percentX * 100),
      y: Math.round(percentY * 100),
      opacity: 1,
    });
  };

  const handleMouseEnter = () => {
    setIsHovered(true);
  };

  const handleMouseLeave = () => {
    setIsHovered(false);
    setRot({ x: 0, y: 0 });
    setTransform(
      "perspective(1200px) rotateX(0deg) rotateY(0deg) translateZ(0px) scale3d(1, 1, 1)",
    );
    setGlarePos((prev) => ({ ...prev, opacity: 0 }));
  };

  return (
    <div
      ref={cardRef}
      onClick={onClick}
      onMouseMove={handleMouseMove}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      style={{
        transform,
        transformStyle: "preserve-3d",
        transition: isHovered
          ? "transform 0.08s ease-out"
          : "transform 0.5s cubic-bezier(0.22, 1, 0.36, 1)",
      }}
      className={`relative will-change-transform group/tilt ${className}`}
    >
      {/* 1. Dynamic Mouse-Following Spotlight (Soft Surface Illumination) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-20 rounded-[20px] transition-opacity duration-300"
        style={{
          opacity: isHovered ? 1 : 0,
          background: `radial-gradient(460px circle at ${glarePos.x}% ${glarePos.y}%, rgba(255, 56, 92, 0.08), rgba(245, 158, 11, 0.04) 40%, transparent 75%)`,
        }}
      />

      {/* 2. Dynamic Border Spotlight Beam (Luminous 1px edge highlight following cursor) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-[1px] rounded-[21px] transition-opacity duration-300 z-30"
        style={{
          opacity: isHovered ? 1 : 0,
          background: `radial-gradient(380px circle at ${glarePos.x}% ${glarePos.y}%, rgba(255, 56, 92, 0.45), rgba(245, 158, 11, 0.25) 35%, transparent 70%)`,
          mask: "linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)",
          maskComposite: "exclude",
          WebkitMask:
            "linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)",
          WebkitMaskComposite: "xor",
          padding: "1px",
        }}
      />

      {/* 3. Glass Surface Sheen (Physical Glassmorphism Reflection responding dynamically to 3D Tilt angle) */}
      {glare && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-20 rounded-[20px] transition-opacity duration-300 mix-blend-overlay overflow-hidden"
          style={{
            opacity: isHovered ? 0.45 : 0,
            background: `linear-gradient(${120 + rot.y * 5}deg, rgba(255, 255, 255, 0.75) 0%, rgba(255, 255, 255, 0.12) 35%, transparent 65%)`,
          }}
        />
      )}

      {/* 4. Specular White Hotspot Glare */}
      {glare && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-20 rounded-[20px] transition-opacity duration-300"
          style={{
            opacity: isHovered ? 0.12 : 0,
            background: `radial-gradient(circle 280px at ${glarePos.x}% ${glarePos.y}%, rgba(255, 255, 255, 0.95), transparent 70%)`,
          }}
        />
      )}

      {children}
    </div>
  );
}

export default function BentoPortal({
  liveNews,
  systemsCategories,
  publicDocsResult,
  filterOptions,
  stats,
}: BentoPortalProps) {
  const { data: session } = useSession();
  const [mounted, setMounted] = useState(false);
  const [drillDownOpen, setDrillDownOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<DrillDownTab>("memos");
  const [selectedDeptId, setSelectedDeptId] = useState<number | null>(null);
  const [memoSearchQuery, setMemoSearchQuery] = useState("");
  const [phoneSearchText, setPhoneSearchText] = useState("");
  const [userDropdownOpen, setUserDropdownOpen] = useState(false);
  const [currentTime, setCurrentTime] = useState("");
  const [copiedPhone, setCopiedPhone] = useState<string | null>(null);

  useEffect(() => {
    setMounted(true);
    const updateTime = () => {
      const now = new Date();
      setCurrentTime(
        now.toLocaleTimeString("th-TH", {
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
          hour12: false,
        }),
      );
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  // Handle ESC key to close modal
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && drillDownOpen) {
        setDrillDownOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [drillDownOpen]);

  const openDrillDown = (
    tab: DrillDownTab,
    deptId: number | null = null,
    search: string = "",
  ) => {
    setActiveTab(tab);
    if (deptId !== null) setSelectedDeptId(deptId);
    if (search) setMemoSearchQuery(search);
    setDrillDownOpen(true);
  };

  const handleCopyPhone = (num: string) => {
    navigator.clipboard.writeText(num);
    setCopiedPhone(num);
    setTimeout(() => setCopiedPhone(null), 2000);
  };

  // Top latest news items
  const topNews = useMemo(() => {
    return liveNews.slice(0, 4);
  }, [liveNews]);

  // Latest 5 public documents for the Memos card
  const latestDocs = useMemo(() => {
    return (publicDocsResult?.documents || []).slice(0, 5);
  }, [publicDocsResult?.documents]);

  // Real live systems & SOP manuals from database for the Systems & SOP card (Zero dummy data)
  const featuredSystemsList = useMemo(() => {
    const result: Array<{
      id: string | number;
      title: string;
      deptCode: string;
      type: "system" | "manual";
      linkUrl?: string | null;
      manualUrl?: string | null;
    }> = [];

    // Extract live items from systemsCategories
    (systemsCategories || []).forEach((cat) => {
      (cat.systems_manuals || []).forEach((item) => {
        if (item.is_active !== false) {
          result.push({
            id: item.id,
            title: item.title,
            deptCode: cat.departments?.code || item.department?.code || "ปข.",
            type: item.link_url ? "system" : "manual",
            linkUrl: item.link_url,
            manualUrl: item.manual_file_url,
          });
        }
      });
    });

    return result.slice(0, 5);
  }, [systemsCategories]);

  const userName = session?.user?.name || session?.user?.username || "";
  const userInitial = userName ? userName[0].toUpperCase() : "U";

  return (
    <div
      className="w-full h-screen h-[100dvh] max-h-screen overflow-hidden bg-[#ebe8e1] text-[#222222] flex flex-col items-center justify-center p-3 sm:p-4 lg:p-4 box-border selection:bg-[#ff385c]/15 selection:text-[#ff385c] relative"
      style={{
        fontFamily:
          "'Inter', 'Noto Sans Thai', 'Airbnb Cereal VF', -apple-system, BlinkMacSystemFont, sans-serif",
      }}
    >
      {/* =========================================================================
          AMBIENT MESH GLOW (แสงออโรร่ารอบนอก: แดง-ชมพูอ่อน #ffd1da และสีทองอำพันจางๆ)
          ========================================================================= */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-40 -left-32 w-[650px] h-[650px] rounded-full bg-gradient-to-br from-[#ffd1da]/80 via-[#ff385c]/15 to-transparent blur-[120px] will-change-transform"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-40 -right-32 w-[700px] h-[700px] rounded-full bg-gradient-to-tl from-amber-200/50 via-rose-100/35 to-transparent blur-[140px] will-change-transform"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-1/3 -right-24 w-[500px] h-[500px] rounded-full bg-gradient-to-bl from-rose-200/40 via-amber-100/25 to-transparent blur-[110px]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-1/4 -left-24 w-[450px] h-[450px] rounded-full bg-gradient-to-tr from-amber-100/45 via-rose-100/20 to-transparent blur-[110px]"
      />

      {/* 3D Physical Outer Bento Frame: Sunken Chamfered Tray with Dot Matrix Texture */}
      <div
        className="relative z-10 w-full h-full max-w-[1920px] bg-[#f4f3ef]/88 backdrop-blur-xl border border-[#dddddd]/90 rounded-[20px] sm:rounded-[24px] lg:rounded-[28px] p-3 sm:p-4 lg:p-4 flex flex-col overflow-hidden box-border shadow-[inset_0_3px_12px_rgba(0,0,0,0.06),inset_0_1px_2px_rgba(0,0,0,0.08),0_12px_40px_rgba(0,0,0,0.05),0_1px_0_rgba(255,255,255,0.9)]"
        style={{
          backgroundImage:
            "radial-gradient(rgba(0, 0, 0, 0.045) 1px, transparent 1px)",
          backgroundSize: "24px 24px",
        }}
      >
        {/* =====================================================================
            TRUE FULLSCREEN 3D BENTO GRID (4 COLS × 3 ROWS ON DESKTOP, ZERO SCROLL)
            ===================================================================== */}
        <div className="w-full flex-1 min-h-0 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 grid-rows-none lg:grid-rows-3 gap-3 sm:gap-4 lg:gap-4 overflow-y-auto lg:overflow-hidden [perspective:1200px]">
          {/* ===================================================================
              [ส่วนที่ 1] ข้อความสำหรับต้อนรับ (Welcome & Identity 3D Bento)
              ตำแหน่ง: Col 1, Row 1-2 (lg:col-span-1 lg:row-span-2)
              =================================================================== */}
          <TiltCard3D className="lg:col-span-1 lg:row-span-2 h-full">
            <div className="h-full bg-white rounded-[20px] border border-[#dddddd]/80 p-5 lg:p-6 shadow-[0_4px_12px_rgba(0,0,0,0.03),0_12px_24px_-4px_rgba(0,0,0,0.05),inset_0_1.5px_0_rgba(255,255,255,1),inset_0_-2px_0_rgba(0,0,0,0.03)] hover:shadow-[0_8px_24px_rgba(0,0,0,0.05),0_20px_40px_-6px_rgba(0,0,0,0.08),0_10px_24px_-4px_rgba(255,56,92,0.15),inset_0_1.5px_0_rgba(255,255,255,1)] transition-shadow duration-300 flex flex-col justify-between relative overflow-hidden group">
              {/* THP Logistics Network Route & Arrow Watermark (ความโปร่งใส 2-3%) */}
              <svg
                aria-hidden="true"
                viewBox="0 0 360 620"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                className="pointer-events-none absolute inset-0 w-full h-full select-none text-[#ff385c] opacity-[0.028] transition-opacity duration-500 group-hover:opacity-[0.045]"
              >
                <defs>
                  <linearGradient
                    id="thpRouteGrad"
                    x1="0%"
                    y1="0%"
                    x2="100%"
                    y2="100%"
                  >
                    <stop
                      offset="0%"
                      stopColor="currentColor"
                      stopOpacity="0.9"
                    />
                    <stop
                      offset="50%"
                      stopColor="currentColor"
                      stopOpacity="0.4"
                    />
                    <stop offset="100%" stopColor="#222222" stopOpacity="0.9" />
                  </linearGradient>
                  <marker
                    id="thpArrow"
                    markerWidth="6"
                    markerHeight="6"
                    refX="5"
                    refY="3"
                    orient="auto"
                  >
                    <polygon points="0 0, 6 3, 0 6" fill="currentColor" />
                  </marker>
                </defs>

                {/* Primary Regional Hub & Concentric Radar Rings (พิษณุโลก Hub) */}
                <circle
                  cx="280"
                  cy="180"
                  r="14"
                  stroke="currentColor"
                  strokeWidth="1"
                  strokeDasharray="3 3"
                />
                <circle
                  cx="280"
                  cy="180"
                  r="32"
                  stroke="currentColor"
                  strokeWidth="0.75"
                />
                <circle
                  cx="280"
                  cy="180"
                  r="54"
                  stroke="currentColor"
                  strokeWidth="0.5"
                  strokeDasharray="4 4"
                />
                <circle cx="280" cy="180" r="6" fill="currentColor" />
                <circle cx="280" cy="180" r="2.5" fill="white" />

                {/* Secondary Hubs (นครสวรรค์, ตาก, สุโขทัย, etc.) */}
                <circle cx="90" cy="110" r="4.5" fill="currentColor" />
                <circle cx="50" cy="270" r="5" fill="currentColor" />
                <circle
                  cx="50"
                  cy="270"
                  r="12"
                  stroke="currentColor"
                  strokeWidth="0.75"
                  strokeDasharray="2 2"
                />
                <circle cx="220" cy="340" r="4" fill="currentColor" />
                <circle
                  cx="110"
                  cy="450"
                  r="5"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  fill="white"
                />
                <circle cx="110" cy="450" r="2" fill="currentColor" />
                <circle cx="290" cy="490" r="5" fill="currentColor" />

                {/* Main Logistics Highway Arteries (Curved Route Lines) */}
                <path
                  d="M 90 110 Q 180 90 280 180"
                  stroke="url(#thpRouteGrad)"
                  strokeWidth="2"
                  fill="none"
                />
                <path
                  d="M 280 180 C 230 240 120 220 50 270"
                  stroke="currentColor"
                  strokeWidth="1.75"
                  strokeDasharray="6 4"
                  fill="none"
                />
                <path
                  d="M 50 270 Q 120 330 220 340"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  markerEnd="url(#thpArrow)"
                  fill="none"
                />
                <path
                  d="M 220 340 C 270 380 200 430 110 450"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeDasharray="4 4"
                  fill="none"
                />
                <path
                  d="M 110 450 Q 200 520 290 490"
                  stroke="url(#thpRouteGrad)"
                  strokeWidth="2"
                  markerEnd="url(#thpArrow)"
                  fill="none"
                />

                {/* Fast-forward Directional Chevrons along routes */}
                <g
                  stroke="currentColor"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  fill="none"
                >
                  <path d="M 195 130 L 208 140 L 195 150" />
                  <path d="M 210 130 L 223 140 L 210 150" />
                  <path d="M 225 130 L 238 140 L 225 150" />

                  <path d="M 125 285 L 138 295 L 125 305" />
                  <path d="M 140 285 L 153 295 L 140 305" />

                  <path d="M 205 480 L 217 490 L 205 500" />
                  <path d="M 219 480 L 231 490 L 219 500" />
                </g>

                {/* Modern THP Aerodynamic Logistics Wing Outline */}
                <path
                  d="M 30 70 C 100 40 240 60 330 120 C 260 140 140 130 30 70 Z"
                  stroke="currentColor"
                  strokeWidth="1"
                  strokeDasharray="3 3"
                  fill="none"
                  opacity="0.6"
                />
              </svg>

              <div
                className="relative z-10 flex flex-col h-full justify-between"
                style={{ transform: "translateZ(14px)" }}
              >
                <div>
                  {/* Top Integrated Staff Login / User Dropdown */}
                  <div className="flex items-center justify-end mb-3">
                    {/* Login or User Profile */}
                    {session?.user ? (
                      <div className="relative">
                        <button
                          type="button"
                          onClick={() => setUserDropdownOpen(!userDropdownOpen)}
                          className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#f4f3ef] hover:bg-white border border-[#dddddd] text-[11px] font-bold text-[#222222] transition-colors cursor-pointer shadow-xs active:translate-y-0.5"
                        >
                          <span className="w-5 h-5 rounded-full bg-[#ff385c] text-white flex items-center justify-center text-[10px] shadow-xs">
                            {userInitial}
                          </span>
                          <span className="max-w-[70px] truncate">
                            {userName}
                          </span>
                        </button>

                        {userDropdownOpen && (
                          <div className="absolute right-0 mt-2 w-48 bg-white rounded-2xl shadow-xl border border-[#dddddd] py-2 z-50 text-xs animate-in fade-in zoom-in-95 duration-150">
                            <div className="px-3 py-1.5 border-b border-[#ebebeb]">
                              <p className="font-bold text-[#222222]">
                                {userName}
                              </p>
                              <p className="text-[10px] text-[#6a6a6a] truncate">
                                {session.user.department_name ||
                                  session.user.role}
                              </p>
                            </div>
                            <Link
                              href="/dashboard"
                              onClick={() => setUserDropdownOpen(false)}
                              className="flex items-center gap-2 px-3 py-1.5 hover:bg-[#f7f7f7] font-semibold text-[#222222]"
                            >
                              <LayoutDashboard
                                size={13}
                                className="text-[#ff385c]"
                              />
                              <span>ระบบสารบรรณ</span>
                            </Link>
                            <button
                              type="button"
                              onClick={() => signOut({ callbackUrl: "/" })}
                              className="w-full text-left flex items-center gap-2 px-3 py-1.5 hover:bg-rose-50 text-rose-600 font-semibold cursor-pointer border-t border-[#ebebeb] mt-1"
                            >
                              <LogOut size={13} />
                              <span>ออกจากระบบ</span>
                            </button>
                          </div>
                        )}
                      </div>
                    ) : (
                      <Link
                        href="/login"
                        className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#ff385c] hover:bg-[#e00b41] text-white text-[11px] font-bold shadow-[0_2px_0_#c70030,0_4px_10px_rgba(255,56,92,0.3)] active:translate-y-0.5 active:shadow-xs transition-transform hover:scale-105"
                      >
                        <span>เข้าสู่ระบบ</span>
                        <ArrowRight size={11} />
                      </Link>
                    )}
                  </div>

                  {/* Spectacular Hero Welcome Section */}
                  <div className="relative mb-5 my-1">
                    {/* Grand Standout Title */}
                    <h1 className="relative font-black tracking-tight select-none">
                      <span className="block text-2xl sm:text-3xl lg:text-[36px] xl:text-[40px] font-black text-[#141414] tracking-tight leading-[1.12] drop-shadow-[0_2px_4px_rgba(0,0,0,0.06)]">
                        สำนักงานไปรษณีย์
                      </span>

                      <div className="flex items-baseline gap-3 mt-1.5 flex-wrap">
                        <span className="text-5xl sm:text-6xl lg:text-[62px] xl:text-[66px] font-black tracking-tighter leading-none bg-gradient-to-r from-[#ff385c] via-[#ff5a5f] via-[#e00b41] to-[#ff385c] bg-[length:200%_auto] animate-title-shimmer bg-clip-text text-transparent drop-shadow-[0_4px_16px_rgba(255,56,92,0.22)]">
                          เขต 6
                        </span>
                        <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg bg-[#fff0f3] border border-[#ffd1da] shadow-2xs">
                          <span className="w-1.5 h-1.5 rounded-full bg-[#ff385c] animate-pulse" />
                          <span className="text-[10px] font-mono font-bold text-[#ff385c] tracking-wider uppercase">
                            REGION 6
                          </span>
                        </div>
                      </div>
                    </h1>

                    {/* Dynamic Aerodynamic Gradient Accent Bar */}
                    <div className="w-24 h-1.5 rounded-full bg-gradient-to-r from-[#ff385c] via-[#ff758c] to-transparent my-3.5 shadow-[0_2px_8px_rgba(255,56,92,0.35)]" />

                    <p className="text-xs sm:text-[13px] text-[#555555] leading-relaxed font-normal max-w-[340px]">
                      ศูนย์กลางเครือข่ายบริการไปรษณีย์และระบบสารสนเทศภาคเหนือตอนล่าง
                      9 จังหวัด มุ่งเน้นความรวดเร็ว ถูกต้อง
                      และตรวจสอบได้ทุกขั้นตอน
                    </p>
                  </div>

                  {/* Highlights: Key Metrics (Refined 2-column stats) */}
                  <div className="grid grid-cols-2 gap-2.5 mb-3">
                    <div className="p-3.5 rounded-2xl bg-gradient-to-br from-[#ffffff] to-[#f9f9f8] hover:to-white border border-[#ebebeb] hover:border-[#ffd1da] hover:shadow-[0_4px_14px_rgba(255,56,92,0.08)] transition-all shadow-[0_1px_3px_rgba(0,0,0,0.02)] group/stat">
                      <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#6a6a6a] mb-1">
                        <div className="w-5 h-5 rounded-md bg-rose-50 text-[#ff385c] flex items-center justify-center border border-rose-100 group-hover/stat:scale-105 transition-transform">
                          <MapPin size={11} />
                        </div>
                        <span>พื้นที่บริการ</span>
                      </div>
                      <div className="flex items-baseline gap-1.5 pl-0.5">
                        <span className="text-2xl lg:text-[26px] font-black font-mono text-[#1a1a1a] tracking-tight">
                          8
                        </span>
                        <span className="text-xs text-[#6a6a6a] font-medium">
                          จังหวัด
                        </span>
                      </div>
                    </div>

                    <div className="p-3.5 rounded-2xl bg-gradient-to-br from-[#ffffff] to-[#f9f9f8] hover:to-white border border-[#ebebeb] hover:border-[#ffd1da] hover:shadow-[0_4px_14px_rgba(255,56,92,0.08)] transition-all shadow-[0_1px_3px_rgba(0,0,0,0.02)] group/stat">
                      <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#6a6a6a] mb-1">
                        <div className="w-5 h-5 rounded-md bg-rose-50 text-[#ff385c] flex items-center justify-center border border-rose-100 group-hover/stat:scale-105 transition-transform">
                          <Building2 size={11} />
                        </div>
                        <span>ที่ทำการสังกัด</span>
                      </div>
                      <div className="flex items-baseline gap-1.5 pl-0.5">
                        <span className="text-2xl lg:text-[26px] font-black font-mono text-[#1a1a1a] tracking-tight">
                          120
                        </span>
                        <span className="text-xs text-[#6a6a6a] font-medium">
                          แห่ง
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Bottom 3D Tactile CTA Button */}
                <div
                  className="pt-2.5 border-t border-[#ebebeb] mt-2"
                  style={{ transform: "translateZ(18px)" }}
                >
                  <button
                    type="button"
                    onClick={() => openDrillDown("phone")}
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 rounded-full bg-gradient-to-r from-[#ff385c] via-[#ff385c] to-[#e00b41] hover:from-[#e00b41] hover:to-[#c70030] text-white text-xs font-bold shadow-[0_3px_0_#c70030,0_6px_14px_rgba(255,56,92,0.35)] active:translate-y-0.5 active:shadow-[0_1px_0_#c70030,0_2px_4px_rgba(255,56,92,0.25)] transition-all cursor-pointer"
                  >
                    <span>ข้อมูลที่ทำการและเบอร์ติดต่อ ปข.6</span>
                    <ArrowUpRight size={14} />
                  </button>
                </div>
              </div>
            </div>
          </TiltCard3D>

          {/* ===================================================================
              [ขยายเต็ม 2 คอลัมน์ × 2 แถว] ข่าวประชาสัมพันธ์ (Public Relations 3D Bento)
              ตำแหน่ง: Col 2-3, Row 1-2 (lg:col-span-2 lg:row-span-2)
              =================================================================== */}
          <TiltCard3D
            onClick={() => openDrillDown("news")}
            className="lg:col-span-2 lg:row-span-2 h-full cursor-pointer group"
          >
            <div className="h-full bg-white rounded-[20px] border border-[#dddddd]/80 p-5 lg:p-6 shadow-[0_4px_12px_rgba(0,0,0,0.03),0_12px_24px_-4px_rgba(0,0,0,0.05),inset_0_1.5px_0_rgba(255,255,255,1),inset_0_-2px_0_rgba(0,0,0,0.03)] hover:shadow-[0_8px_24px_rgba(0,0,0,0.05),0_20px_40px_-6px_rgba(0,0,0,0.08),0_10px_24px_-4px_rgba(255,56,92,0.15),inset_0_1.5px_0_rgba(255,255,255,1)] transition-shadow duration-300 flex flex-col justify-between overflow-hidden">
              {/* Header Row */}
              <div
                className="flex items-center justify-between mb-3 pb-2.5 border-b border-[#ebebeb]/70"
                style={{ transform: "translateZ(14px)" }}
              >
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#ffd1da]/45 text-[10px] font-bold text-[#ff385c] uppercase tracking-wider shadow-2xs">
                    <Newspaper size={11} className="text-[#ff385c]" />
                    ข่าวประชาสัมพันธ์
                  </span>
                  <span className="text-[11px] font-mono text-[#6a6a6a]">
                    PR & ACTIVITIES
                  </span>
                </div>
                <span className="text-xs font-mono text-[#ff385c] font-bold group-hover:underline flex items-center gap-1">
                  <span>
                    อ่านข่าวทั้งหมด ({stats.totalNews || liveNews.length})
                  </span>
                  <ArrowRight size={12} />
                </span>
              </div>

              {/* Main Body: 2-Column Split (Left = Orange Box, Right = Red Box on top + Blue Box on bottom) */}
              <div
                className="flex-1 min-h-0 grid grid-cols-1 sm:grid-cols-12 gap-4 lg:gap-5 items-stretch"
                style={{ transform: "translateZ(16px)" }}
              >
                {/* =============================================================
                    [กรอบสีส้ม] ภาพของข่าวแรก (First News Large Cover Photo)
                    ตำแหน่ง: Left Column (sm:col-span-5 lg:col-span-5)
                    ============================================================= */}
                <div className="sm:col-span-5 lg:col-span-5 flex flex-col">
                  <div className="relative aspect-[16/10] sm:aspect-auto sm:h-full w-full rounded-2xl overflow-hidden bg-[#f1efe9] border border-[#dddddd]/80 shadow-[0_4px_14px_rgba(0,0,0,0.06)] group-hover:shadow-[0_8px_22px_rgba(0,0,0,0.1)] transition-shadow">
                    {topNews[0]?.cover_image_url ? (
                      topNews[0].is_portrait ? (
                        <>
                          <img
                            src={topNews[0].cover_image_url}
                            alt=""
                            aria-hidden="true"
                            className="absolute inset-0 w-full h-full object-cover blur-xl scale-110 opacity-50 pointer-events-none select-none"
                          />
                          <div className="absolute inset-0 bg-slate-900/10 pointer-events-none" />
                          <img
                            src={topNews[0].cover_image_url}
                            alt={topNews[0].title || "News cover"}
                            className="relative z-10 w-full h-full object-contain p-1 drop-shadow-md group-hover:scale-105 transition-transform duration-500 ease-out"
                          />
                        </>
                      ) : (
                        <img
                          src={topNews[0].cover_image_url}
                          alt={topNews[0].title || "News cover"}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 ease-out"
                        />
                      )
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-slate-400 bg-slate-100">
                        <Newspaper size={40} />
                      </div>
                    )}

                    {/* Floating Badge: ★ ข่าวล่าสุด */}
                    <div className="absolute top-2.5 left-2.5 z-10 inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/95 backdrop-blur-md text-[10px] font-bold text-[#ff385c] shadow-xs border border-rose-100">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#ff385c] animate-pulse" />
                      <span>ข่าวล่าสุด ปข.6</span>
                    </div>

                    {/* Photo Count if any */}
                    {topNews[0]?.news_images &&
                      topNews[0].news_images.length > 1 && (
                        <div className="absolute top-2.5 right-2.5 z-10 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-black/60 backdrop-blur-md text-[10px] font-medium text-white shadow-xs">
                          <Images size={10} />
                          <span>{topNews[0].news_images.length}</span>
                        </div>
                      )}
                  </div>
                </div>

                {/* =============================================================
                    Right Column: Red Box on Top (รายละเอียดข่าวแรก) + Blue Box on Bottom (ข่าวลำดับถัดไป)
                    ตำแหน่ง: Right Column (sm:col-span-7 lg:col-span-7)
                    ============================================================= */}
                <div className="sm:col-span-7 lg:col-span-7 flex flex-col justify-between space-y-3">
                  {/* [กรอบสีแดง] รายละเอียดของข่าวแรก */}
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-mono text-[#6a6a6a] bg-[#f4f3ef] border border-[#dddddd]/70 px-2 py-0.5 rounded-md shadow-2xs">
                        {topNews[0]?.created_at
                          ? new Date(topNews[0].created_at).toLocaleDateString(
                              "th-TH",
                              {
                                day: "numeric",
                                month: "short",
                                year: "numeric",
                              },
                            )
                          : "ข่าวล่าสุด ปข.6"}
                      </span>
                      {topNews[0]?.departments && (
                        <span className="px-2 py-0.5 rounded-md bg-amber-50 text-amber-700 border border-amber-200/60 text-[10px] font-bold">
                          {topNews[0].departments.code}
                        </span>
                      )}
                    </div>

                    <h3 className="font-bold text-sm sm:text-base lg:text-lg text-[#222222] group-hover:text-[#ff385c] transition-colors line-clamp-2 leading-snug">
                      {topNews[0]?.title ||
                        "ข่าวสารประชาสัมพันธ์และกิจกรรมสำคัญของสำนักงานไปรษณีย์เขต 6"}
                    </h3>

                    <p className="text-xs text-[#6a6a6a] line-clamp-2 sm:line-clamp-3 leading-relaxed">
                      {topNews[0]?.content
                        ? topNews[0].content.replace(/<[^>]*>/g, "")
                        : "ติดตามรายละเอียดข่าวสาร ประกาศ และภาพกิจกรรมล่าสุดจากทุกส่วนงานภายใน ปข.6"}
                    </p>

                    <div className="flex items-center gap-2 pt-0.5">
                      <span className="px-2.5 py-0.5 rounded-full bg-[#f4f3ef] border border-[#dddddd]/60 text-[11px] font-semibold text-[#3f3f3f] shadow-2xs">
                        ข่าวสารและกิจกรรม ({stats.totalNews || liveNews.length})
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-rose-50 text-[10px] font-mono font-bold text-[#ff385c] border border-rose-200/60">
                        NEW
                      </span>
                    </div>
                  </div>

                  {/* [กรอบสีน้ำเงิน] ข่าวลำดับถัดไปซัก 2 - 3 ข่าว (ระบุแค่ชื่อข่าวโดยย่อ) */}
                  {topNews.length > 1 && (
                    <div className="pt-2.5 border-t border-[#ebebeb]/80 space-y-1.5">
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-[10px] font-bold text-[#6a6a6a] uppercase tracking-wider flex items-center gap-1.5">
                          <Layers size={11} className="text-[#ff385c]" />
                          ข่าวประชาสัมพันธ์อื่น ๆ
                        </span>
                        <span className="text-[10px] font-mono text-[#929292]">
                          อัปเดตล่าสุด
                        </span>
                      </div>

                      <div className="space-y-1">
                        {topNews.slice(1, 4).map((item) => (
                          <div
                            key={item.id}
                            className="flex items-center gap-2 px-2.5 py-1.5 rounded-xl bg-[#f7f7f7] hover:bg-[#fff0f3] border border-[#ebebeb]/70 hover:border-[#ffd1da] transition-all group/item"
                          >
                            {item.departments && (
                              <span className="px-1.5 py-0.5 rounded-md text-[9px] font-bold font-mono shrink-0 bg-white border border-[#dddddd]/70 text-[#ff385c] group-hover/item:border-[#ffd1da]">
                                {item.departments.code}
                              </span>
                            )}
                            <span className="text-[10px] font-mono text-[#888888] shrink-0">
                              {item.created_at
                                ? new Date(item.created_at).toLocaleDateString(
                                    "th-TH",
                                    {
                                      day: "numeric",
                                      month: "short",
                                    },
                                  )
                                : ""}
                            </span>
                            <span className="text-xs text-[#222222] group-hover/item:text-[#ff385c] truncate flex-1 font-medium transition-colors">
                              {item.title}
                            </span>
                            <ArrowRight
                              size={11}
                              className="text-[#cccccc] group-hover/item:text-[#ff385c] shrink-0 transform group-hover/item:translate-x-0.5 transition-all"
                            />
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </TiltCard3D>

          {/* ===================================================================
              [ส่วนที่ 3.1] บันทึกข้อความและคำสั่งการ (Hero Summary 3D Card)
              ตำแหน่ง: Col 4, Row 1-2 (lg:col-span-1 lg:row-span-2)
              =================================================================== */}
          <TiltCard3D
            onClick={() => openDrillDown("memos")}
            className="lg:col-span-1 lg:row-span-2 h-full cursor-pointer group"
          >
            <div className="h-full bg-white rounded-[20px] border border-[#dddddd]/80 p-5 lg:p-6 shadow-[0_4px_12px_rgba(0,0,0,0.03),0_12px_24px_-4px_rgba(0,0,0,0.05),inset_0_1.5px_0_rgba(255,255,255,1),inset_0_-2px_0_rgba(0,0,0,0.03)] hover:shadow-[0_8px_24px_rgba(0,0,0,0.05),0_20px_40px_-6px_rgba(0,0,0,0.08),0_10px_24px_-4px_rgba(255,56,92,0.15),inset_0_1.5px_0_rgba(255,255,255,1)] transition-shadow duration-300 flex flex-col justify-between">
              <div>
                {/* Top Status */}
                <div
                  className="flex items-center justify-between pb-3 mb-3 border-b border-[#ebebeb]"
                  style={{ transform: "translateZ(14px)" }}
                >
                  <span className="text-[11px] font-bold text-[#6a6a6a] uppercase tracking-wider">
                    สารบรรณ ปข.6
                  </span>
                  <div className="flex items-center gap-1.5 text-xs font-mono">
                    <span
                      onClick={(e) => {
                        e.stopPropagation();
                        openDrillDown("memos");
                      }}
                      className="cursor-pointer font-bold text-[#ff385c] hover:underline"
                    >
                      ทั้งหมด ({stats.totalDocs})
                    </span>
                    <span className="text-[#dddddd]">|</span>
                    <span
                      onClick={(e) => {
                        e.stopPropagation();
                        openDrillDown("memos", null, "คำสั่ง");
                      }}
                      className="cursor-pointer text-[#3f3f3f] hover:text-[#ff385c]"
                    >
                      คำสั่ง ({stats.totalDirectives})
                    </span>
                  </div>
                </div>

                {/* Big Stat Hero with 3D Emboss Depth */}
                <div style={{ transform: "translateZ(20px)" }}>
                  <h2 className="text-base font-bold text-[#222222] mb-1">
                    บันทึกข้อความและคำสั่งการ
                  </h2>
                  <div className="flex items-baseline gap-2 mb-3">
                    <span className="text-4xl lg:text-[52px] font-bold text-[#222222] leading-none tracking-tight drop-shadow-[0_2px_4px_rgba(0,0,0,0.06)]">
                      {stats.totalDocs}
                    </span>
                    <span className="text-xs text-[#6a6a6a] font-medium">
                      ฉบับเผยแพร่ทั่วไป
                    </span>
                  </div>
                </div>

                {/* Interactive Department Pills with 3D Micro-Shadows */}
                <div
                  className="space-y-1.5 mb-3"
                  style={{ transform: "translateZ(14px)" }}
                >
                  <p className="text-[11px] font-bold text-[#6a6a6a] uppercase">
                    แยกตามส่วนงานเจ้าของเรื่อง:
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {stats.departmentStats.map((dept) => (
                      <button
                        key={dept.id}
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          openDrillDown("memos", dept.id);
                        }}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#f7f7f7] hover:bg-[#ffd1da]/45 hover:text-[#ff385c] border border-[#dddddd] text-xs font-medium text-[#3f3f3f] transition-all cursor-pointer shadow-[0_1px_2px_rgba(0,0,0,0.03),inset_0_1px_0_rgba(255,255,255,0.9)] active:translate-y-0.5"
                        title={`เปิดตารางกรองเฉพาะ ${dept.name}`}
                      >
                        <span className="w-1.5 h-1.5 rounded-full bg-[#ff385c]" />
                        <span>{dept.code}</span>
                        <span className="font-mono text-[10px] text-[#6a6a6a]">
                          ({dept.count})
                        </span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* [กรอบสีน้ำเงิน] รายชื่อบันทึกข้อความ 5 รายการล่าสุด */}
                <div
                  className="space-y-1.5 mt-3 pt-3 border-t border-[#ebebeb]/80"
                  style={{ transform: "translateZ(16px)" }}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-[10px] font-bold text-[#6a6a6a] uppercase tracking-wider flex items-center gap-1.5">
                      <FileText size={11} className="text-[#ff385c]" />
                      บันทึกข้อความล่าสุด (5 รายการ)
                    </span>
                    <span
                      onClick={(e) => {
                        e.stopPropagation();
                        openDrillDown("memos");
                      }}
                      className="text-[10px] font-mono text-[#ff385c] font-semibold hover:underline flex items-center gap-0.5 cursor-pointer"
                    >
                      <span>ดูทั้งหมด</span>
                      <ArrowRight size={10} />
                    </span>
                  </div>

                  <div className="space-y-1">
                    {latestDocs.map((doc) => (
                      <div
                        key={doc.id}
                        onClick={(e) => {
                          e.stopPropagation();
                          openDrillDown("memos", null, doc.doc_no || doc.title);
                        }}
                        className="flex items-center gap-2 px-2.5 py-1.5 rounded-xl bg-[#f7f7f7] hover:bg-[#fff0f3] border border-[#ebebeb]/70 hover:border-[#ffd1da] transition-all cursor-pointer group/doc"
                        title={doc.title}
                      >
                        {doc.departments && (
                          <span className="px-1.5 py-0.5 rounded text-[9px] font-bold font-mono shrink-0 bg-white border border-[#dddddd]/70 text-[#ff385c] group-hover/doc:border-[#ffd1da]">
                            {doc.departments.code}
                          </span>
                        )}
                        <span className="text-xs text-[#222222] group-hover/doc:text-[#ff385c] truncate flex-1 font-medium transition-colors">
                          {doc.title}
                        </span>
                        <ArrowUpRight
                          size={11}
                          className="text-[#cccccc] group-hover/doc:text-[#ff385c] shrink-0 transform group-hover/doc:translate-x-0.5 group-hover/doc:-translate-y-0.5 transition-all"
                        />
                      </div>
                    ))}
                    {latestDocs.length === 0 && (
                      <p className="text-xs text-[#929292] py-2 text-center">
                        ยังไม่มีรายการบันทึกข้อความในระบบ
                      </p>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </TiltCard3D>

          {/* ===================================================================
              [ส่วนเครดิต] เครดิตผู้พัฒนา และ TECH STACK ทั้งหมด (3D Bento)
              ตำแหน่ง: Col 1, Row 3 (lg:col-span-1 lg:row-span-1)
              =================================================================== */}
          <TiltCard3D className="lg:col-span-1 h-full">
            <div className="h-full bg-white rounded-[20px] border border-[#dddddd]/80 p-4 lg:p-5 shadow-[0_4px_12px_rgba(0,0,0,0.03),0_12px_24px_-4px_rgba(0,0,0,0.05),inset_0_1.5px_0_rgba(255,255,255,1),inset_0_-2px_0_rgba(0,0,0,0.03)] hover:shadow-[0_8px_24px_rgba(0,0,0,0.05),0_20px_40px_-6px_rgba(0,0,0,0.08),0_10px_24px_-4px_rgba(255,56,92,0.15),inset_0_1.5px_0_rgba(255,255,255,1)] transition-shadow duration-300 flex flex-col justify-between">
              <div>
                {/* Header */}
                <div
                  className="flex items-center justify-between mb-1.5 pb-1.5 border-b border-[#ebebeb]"
                  style={{ transform: "translateZ(12px)" }}
                >
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#ffd1da]/45 border border-[#ffd1da] text-[10px] font-mono font-bold text-[#ff385c] uppercase tracking-wider shadow-2xs">
                    <Code2 size={11} className="text-[#ff385c]" />
                    DEVELOPER & TECH STACK
                  </span>
                  <span className="text-[10px] font-mono text-[#6a6a6a]">
                    v1.0.0
                  </span>
                </div>

                {/* Developer Credits */}
                <div className="mb-2" style={{ transform: "translateZ(14px)" }}>
                  <h3 className="font-bold text-xs text-[#222222] leading-tight">
                    Code & Craft by Megamind
                  </h3>
                </div>

                {/* 3D Tech Stack Chips adhering strictly to landing.md Airbnb Palette */}
                <div
                  className="grid grid-cols-2 gap-1.5"
                  style={{ transform: "translateZ(18px)" }}
                >
                  {TECH_STACK_ITEMS.map((tech) => {
                    const IconComponent = tech.icon;
                    return (
                      <div
                        key={tech.name}
                        className="flex items-center gap-1.5 px-2 py-1 rounded-lg bg-[#f7f7f7] hover:bg-white border border-[#ebebeb] hover:border-[#ffd1da] hover:shadow-[0_2px_8px_rgba(255,56,92,0.1)] text-[10.5px] font-medium text-[#222222] transition-all group/chip cursor-default"
                        title={`${tech.name} • ${tech.category}`}
                      >
                        <div
                          className="w-4.5 h-4.5 rounded-md bg-[#fff0f3] border border-[#ffd1da] text-[#ff385c] flex items-center justify-center shrink-0 shadow-2xs group-hover/chip:scale-105 group-hover/chip:bg-[#ff385c] group-hover/chip:text-white group-hover/chip:border-[#ff385c] transition-all"
                        >
                          <IconComponent size={11} />
                        </div>
                        <span className="truncate tracking-tight font-medium text-[#222222] group-hover/chip:text-[#ff385c] transition-colors">
                          {tech.name}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </TiltCard3D>

          {/* ===================================================================
              [ส่วนที่ 4] ระบบงานและคู่มือการปฏิบัติงาน (Operational Systems & SOP)
              ตำแหน่ง: Col 2-3, Row 3 (lg:col-span-2 lg:row-span-1)
              =================================================================== */}
          <TiltCard3D
            onClick={() => openDrillDown("systems")}
            className="lg:col-span-2 h-full cursor-pointer group"
          >
            <div className="h-full bg-white rounded-[20px] border border-[#dddddd]/80 p-4 lg:p-5 shadow-[0_4px_12px_rgba(0,0,0,0.03),0_12px_24px_-4px_rgba(0,0,0,0.05),inset_0_1.5px_0_rgba(255,255,255,1),inset_0_-2px_0_rgba(0,0,0,0.03)] hover:shadow-[0_8px_24px_rgba(0,0,0,0.05),0_20px_40px_-6px_rgba(0,0,0,0.08),0_10px_24px_-4px_rgba(255,56,92,0.15),inset_0_1.5px_0_rgba(255,255,255,1)] transition-shadow duration-300 flex flex-col justify-between relative overflow-hidden">
              {/* Subtle Ambient Corner Glow */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -right-12 -top-12 w-44 h-44 rounded-full bg-gradient-to-br from-[#ffd1da]/40 via-amber-100/20 to-transparent blur-2xl"
              />

              <div>
                {/* Header Row with CTA Link on Top Right (Same pattern as News card) */}
                <div
                  className="flex items-center justify-between mb-2 pb-1.5 border-b border-[#ebebeb]/70"
                  style={{ transform: "translateZ(12px)" }}
                >
                  <div className="flex items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#ffd1da]/45 text-[10px] font-bold text-[#ff385c] uppercase tracking-wider shadow-2xs">
                      <BookOpenCheck size={11} className="text-[#ff385c]" />
                      คู่มือการปฏิบัติงานและระบบงาน
                    </span>
                    <span className="text-[11px] font-mono text-[#6a6a6a]">
                      SOP
                    </span>
                  </div>
                  <span className="text-xs font-mono text-[#ff385c] font-bold group-hover:underline flex items-center gap-1">
                    <span>เปิดคลังระบบงานและคู่มือ</span>
                    <ArrowRight size={12} />
                  </span>
                </div>

                <div
                  className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-1 mb-1"
                  style={{ transform: "translateZ(16px)" }}
                >
                  <h3 className="text-sm sm:text-base font-bold text-[#222222]">
                    ระบบงานและคู่มือการปฏิบัติงาน
                  </h3>
                  <div className="flex items-center gap-2 text-xs text-[#6a6a6a]">
                    <span>
                      ระบบออนไลน์:{" "}
                      <strong className="text-[#222222] font-mono">
                        {stats.totalSystems ?? 0}
                      </strong>{" "}
                      ระบบ
                    </span>
                    <span>•</span>
                    <span>
                      คู่มือ PDF:{" "}
                      <strong className="text-[#222222] font-mono">
                        {stats.totalManuals ?? 0}
                      </strong>{" "}
                      ฉบับ
                    </span>
                  </div>
                </div>

                <p
                  className="text-xs text-[#6a6a6a] leading-relaxed mb-1.5"
                  style={{ transform: "translateZ(12px)" }}
                >
                  ศูนย์รวมลิงก์เข้าใช้งานระบบสารสนเทศภายใน
                  และคู่มือมาตรฐานการปฏิบัติงาน (SOP) สังกัด ปข.6
                </p>

                {/* Real Live Systems & SOP Items from Database + Quick Access Slot (Zero Dummy Data) */}
                {featuredSystemsList.length === 0 ? (
                  <div className="py-4 my-2 text-center rounded-xl bg-[#f9f9f8] border border-[#ebebeb]">
                    <p className="text-xs text-[#888888] font-medium">
                      ยังไม่มีรายการระบบงานหรือคู่มือในระบบ
                    </p>
                    <p className="text-[10.5px] text-[#aaaaaa] mt-0.5">
                      เข้าสู่ระบบเพื่อจัดการและเพิ่มรายการใหม่
                    </p>
                  </div>
                ) : (
                  <div
                    className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 my-1.5"
                    style={{ transform: "translateZ(16px)" }}
                  >
                    {featuredSystemsList.map((item) => {
                      const visual = getSystemItemVisual(item);
                      const VisualIcon = visual.icon;

                      return (
                        <div
                          key={item.id}
                          onClick={(e) => {
                            e.stopPropagation();
                            if (item.linkUrl && item.linkUrl !== "#") {
                              window.open(item.linkUrl, "_blank");
                            } else if (
                              item.manualUrl &&
                              item.manualUrl !== "#"
                            ) {
                              window.open(item.manualUrl, "_blank");
                            } else {
                              openDrillDown("systems");
                            }
                          }}
                          className="flex items-center gap-2 px-2.5 py-1.5 rounded-xl bg-[#f9f9f8] hover:bg-[#fff0f3] border border-[#ebebeb] hover:border-[#ffd1da] hover:shadow-[0_2px_8px_rgba(255,56,92,0.08)] transition-all cursor-pointer group/sys"
                          title={item.title}
                        >
                          <div
                            className={`w-6 h-6 rounded-lg ${visual.bg} flex items-center justify-center shrink-0 border shadow-2xs group-hover/sys:scale-105 transition-transform`}
                          >
                            <VisualIcon size={12} />
                          </div>

                          <span className="px-1.5 py-0.5 rounded text-[9px] font-bold font-mono shrink-0 bg-white border border-[#dddddd]/70 text-[#ff385c] group-hover/sys:border-[#ffd1da]">
                            {item.deptCode}
                          </span>

                          <span className="text-xs text-[#222222] group-hover/sys:text-[#ff385c] truncate flex-1 font-medium transition-colors">
                            {item.title}
                          </span>

                          <span
                            className={`text-[9.5px] font-mono font-semibold px-1.5 py-0.5 rounded-md ${visual.tagColor} shrink-0 hidden sm:inline`}
                          >
                            {visual.tag}
                          </span>

                          <ArrowUpRight
                            size={11}
                            className="text-[#cccccc] group-hover/sys:text-[#ff385c] shrink-0 transform group-hover/sys:translate-x-0.5 group-hover/sys:-translate-y-0.5 transition-all"
                          />
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Bottom Badges with 3D Depth */}
              <div
                className="pt-2 border-t border-[#ebebeb] flex items-center justify-between text-xs"
                style={{ transform: "translateZ(18px)" }}
              >
                <div className="flex items-center gap-1.5 flex-wrap">
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#f7f7f7] group-hover:bg-[#fff0f3] text-[#3f3f3f] group-hover:text-[#ff385c] border border-[#dddddd] group-hover:border-[#ffd1da] text-xs font-semibold shadow-[0_1px_2px_rgba(0,0,0,0.03),inset_0_1px_0_rgba(255,255,255,0.9)] transition-all">
                    <div className="w-4 h-4 rounded-md bg-blue-50 text-blue-600 flex items-center justify-center shrink-0 border border-blue-100 group-hover:border-[#ffd1da]">
                      <Monitor size={11} />
                    </div>
                    <span>ระบบงานออนไลน์ ({stats.totalSystems ?? 0})</span>
                  </div>
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#f7f7f7] group-hover:bg-[#fff0f3] text-[#3f3f3f] group-hover:text-[#ff385c] border border-[#dddddd] group-hover:border-[#ffd1da] text-xs font-semibold shadow-[0_1px_2px_rgba(0,0,0,0.03),inset_0_1px_0_rgba(255,255,255,0.9)] transition-all">
                    <div className="w-4 h-4 rounded-md bg-amber-50 text-amber-600 flex items-center justify-center shrink-0 border border-amber-100 group-hover:border-[#ffd1da]">
                      <FileText size={11} />
                    </div>
                    <span>คู่มือ PDF ({stats.totalManuals ?? 0})</span>
                  </div>
                </div>
              </div>
            </div>
          </TiltCard3D>

          {/* ===================================================================
              [ส่วนที่ 5] หมายเลขโทรศัพท์ ปข.6 (Internal Phone Directory 3D Bento)
              ตำแหน่ง: Col 4, Row 3 (lg:col-span-1 lg:row-span-1)
              =================================================================== */}
          <TiltCard3D
            onClick={() => openDrillDown("phone")}
            className="lg:col-span-1 h-full cursor-pointer group"
          >
            <div className="h-full bg-white rounded-[20px] border border-[#dddddd]/80 p-4 lg:p-5 shadow-[0_4px_12px_rgba(0,0,0,0.03),0_12px_24px_-4px_rgba(0,0,0,0.05),inset_0_1.5px_0_rgba(255,255,255,1),inset_0_-2px_0_rgba(0,0,0,0.03)] hover:shadow-[0_8px_24px_rgba(0,0,0,0.05),0_20px_40px_-6px_rgba(0,0,0,0.08),0_10px_24px_-4px_rgba(255,56,92,0.15),inset_0_1.5px_0_rgba(255,255,255,1)] transition-shadow duration-300 flex flex-col justify-between">
              <div>
                <div
                  className="flex items-center justify-between mb-1.5"
                  style={{ transform: "translateZ(12px)" }}
                >
                  <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-[#ffd1da]/45 text-[10px] font-bold text-[#ff385c] uppercase tracking-wider shadow-2xs">
                    <Phone size={10} className="text-[#ff385c]" />
                    PHONE DIRECTORY
                  </span>
                  <span className="text-[10px] font-mono text-[#6a6a6a]">
                    86 หมายเลข
                  </span>
                </div>

                <h3
                  className="font-bold text-xs sm:text-sm text-[#222222] mb-1"
                  style={{ transform: "translateZ(14px)" }}
                >
                  หมายเลขโทรศัพท์ ปข.6
                </h3>

                {/* Key Numbers in Mono */}
                <div
                  className="space-y-1 my-1.5"
                  style={{ transform: "translateZ(14px)" }}
                >
                  {KEY_INTERNAL_PHONES.map((phone, i) => (
                    <div
                      key={i}
                      className="flex items-center justify-between text-[11px] py-0.5 border-b border-[#ebebeb]/60"
                    >
                      <span className="text-[#3f3f3f] truncate max-w-[120px]">
                        {phone.label}
                      </span>
                      <span className="font-mono font-semibold text-[#222222]">
                        {phone.number}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div
                className="pt-2 border-t border-[#ebebeb] flex items-center justify-between text-[11px] text-[#ff385c] font-bold group-hover:underline"
                style={{ transform: "translateZ(10px)" }}
              >
                <span>เปิดสมุดโทรศัพท์ ปข.6 และ ปณ.</span>
                <ArrowRight size={12} />
              </div>
            </div>
          </TiltCard3D>
        </div>
      </div>

      {/* =========================================================================
          INTERACTIVE DRILL-DOWN MODAL (FULLSCREEN UNIFIED WORKSPACE)
          ========================================================================= */}
      {mounted &&
        drillDownOpen &&
        createPortal(
          <div className="fixed inset-0 z-50 w-screen h-screen bg-[#faf9f5] flex flex-col overflow-hidden animate-in fade-in duration-150">
            {/* Modal Top Header with Unified Tab Switcher */}
            <div className="px-4 sm:px-6 py-3.5 bg-white border-b border-[#dddddd] flex items-center justify-between gap-4 shrink-0 shadow-xs z-10">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-xl bg-[#ff385c] text-white flex items-center justify-center font-bold text-sm shadow-xs">
                  ปข
                </div>
                <div>
                  <h2 className="text-sm font-bold text-[#222222]">
                    ระบบสารบรรณและศูนย์ข้อมูล ปข.6
                  </h2>
                  <p className="text-[11px] text-[#6a6a6a]">
                    Unified Workspace View • ข้อมูลจริงจากระบบ
                  </p>
                </div>
              </div>

              {/* Category Tabs Switcher */}
              <div className="hidden lg:flex items-center gap-1 p-1 bg-[#f4f3ef] border border-[#dddddd] rounded-full shadow-2xs">
                <button
                  type="button"
                  onClick={() => setActiveTab("memos")}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                    activeTab === "memos"
                      ? "bg-[#ff385c] text-white shadow-xs"
                      : "text-[#3f3f3f] hover:text-[#ff385c]"
                  }`}
                >
                  <FileText size={13} />
                  <span>บันทึกข้อความ ({stats.totalDocs})</span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab("news")}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                    activeTab === "news"
                      ? "bg-[#ff385c] text-white shadow-xs"
                      : "text-[#3f3f3f] hover:text-[#ff385c]"
                  }`}
                >
                  <Newspaper size={13} />
                  <span>
                    ข่าวประชาสัมพันธ์ ({stats.totalNews || liveNews.length})
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab("systems")}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                    activeTab === "systems"
                      ? "bg-[#ff385c] text-white shadow-xs"
                      : "text-[#3f3f3f] hover:text-[#ff385c]"
                  }`}
                >
                  <BookOpenCheck size={13} />
                  <span>ระบบงานและคู่มือ</span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab("phone")}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                    activeTab === "phone"
                      ? "bg-[#ff385c] text-white shadow-xs"
                      : "text-[#3f3f3f] hover:text-[#ff385c]"
                  }`}
                >
                  <PhoneCall size={13} />
                  <span>หมายเลขโทรศัพท์</span>
                </button>
              </div>

              {/* Close Button */}
              <button
                type="button"
                onClick={() => setDrillDownOpen(false)}
                className="px-3 py-1.5 rounded-full bg-[#f4f3ef] hover:bg-[#ffd1da]/60 text-[#3f3f3f] hover:text-[#ff385c] transition-all cursor-pointer flex items-center gap-1.5 text-xs font-bold shadow-2xs hover:shadow-xs active:translate-y-0.5"
                title="ปิดหน้าต่าง (Esc)"
              >
                <X size={15} />
                <span>ปิดหน้าต่าง</span>
                <kbd className="hidden sm:inline-block px-1.5 py-0.5 text-[10px] font-mono font-normal text-[#6a6a6a] bg-white rounded border border-[#dddddd]">
                  ESC
                </kbd>
              </button>
            </div>

            {/* Mobile Tab Scroller */}
            <div className="lg:hidden px-4 py-2 bg-[#f4f3ef] border-b border-[#dddddd] flex items-center gap-1.5 overflow-x-auto scrollbar-none shrink-0">
              {[
                { key: "memos", label: "บันทึกข้อความ", icon: FileText },
                { key: "news", label: "ข่าวสาร", icon: Newspaper },
                {
                  key: "systems",
                  label: "ระบบงาน/คู่มือ",
                  icon: BookOpenCheck,
                },
                { key: "phone", label: "เบอร์โทรศัพท์", icon: PhoneCall },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.key}
                    onClick={() => setActiveTab(item.key as DrillDownTab)}
                    className={`px-3 py-1.5 rounded-full text-xs font-bold whitespace-nowrap flex items-center gap-1.5 cursor-pointer ${
                      activeTab === item.key
                        ? "bg-[#ff385c] text-white"
                        : "bg-white text-[#3f3f3f] border border-[#dddddd]"
                    }`}
                  >
                    <Icon size={12} />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Modal Body: Active Tab Content */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8 bg-[#faf9f5]">
              {/* 1. Memos Tab */}
              {activeTab === "memos" && (
                <div className="space-y-6">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#dddddd]">
                    <div>
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-xl bg-[#ffd1da]/50 border border-[#ffd1da] text-[#ff385c] flex items-center justify-center shrink-0">
                          <FileText size={18} strokeWidth={1.75} />
                        </div>
                        <h2 className="text-xl sm:text-2xl font-bold text-[#222222]">
                          ระบบสารบรรณ
                        </h2>
                      </div>
                      <p className="text-xs sm:text-sm text-[#6a6a6a] mt-1">
                        ค้นหา ตรวจสอบ
                        และติดตามสถานะบันทึกข้อความ/คำสั่งทั้งหมดของสำนักงานไปรษณีย์เขต 6
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-mono px-3 py-1 rounded-full bg-white border border-[#dddddd] text-[#ff385c] font-bold shadow-2xs">
                        ทั้งหมด {stats.totalDocs} ฉบับ
                      </span>
                    </div>
                  </div>

                  <PublicMemoTable
                    key={`${selectedDeptId}-${memoSearchQuery}`}
                    initialDocuments={publicDocsResult.documents}
                    initialTotal={publicDocsResult.pagination.total}
                    initialTotalPages={publicDocsResult.pagination.totalPages}
                    departments={filterOptions.departments}
                    docTypes={filterOptions.docTypes}
                    initialKeyword={memoSearchQuery}
                    initialDepartmentId={selectedDeptId}
                  />
                </div>
              )}

              {/* 2. News Tab */}
              {activeTab === "news" && (
                <div className="space-y-6">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#dddddd]">
                    <div>
                      <h3 className="text-xl font-bold text-[#222222]">
                        ข่าวประชาสัมพันธ์และกิจกรรม ปข.6
                      </h3>
                      <p className="text-xs text-[#6a6a6a] mt-0.5">
                        ติดตามข่าวสาร ประกาศ และภาพกิจกรรมล่าสุดจากทุกส่วนงาน
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-mono px-3 py-1 rounded-full bg-white border border-[#dddddd] text-[#ff385c] font-bold">
                        ทั้งหมด {stats.totalNews || liveNews.length} รายการ
                      </span>
                    </div>
                  </div>

                  <NewsSection initialNews={liveNews} />
                </div>
              )}

              {/* 3. Systems & Manuals Tab */}
              {activeTab === "systems" && (
                <div className="space-y-6">
                  <div className="pb-4 border-b border-[#dddddd]">
                    <h3 className="text-xl font-bold text-[#222222]">
                      คลังระบบงานและคู่มือการปฏิบัติหน้าที่ (SOP)
                    </h3>
                    <p className="text-xs text-[#6a6a6a] mt-0.5">
                      ระบบสารสนเทศออนไลน์ และไฟล์คู่มือมาตรฐานการปฏิบัติงาน
                    </p>
                  </div>

                  <SystemsSection initialCategories={systemsCategories} />
                </div>
              )}

              {/* 4. Phone Directory Tab */}
              {activeTab === "phone" && (
                <div className="space-y-6 max-w-5xl mx-auto">
                  <div className="pb-4 border-b border-[#dddddd] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <h3 className="text-xl font-bold text-[#222222]">
                        สมุดโทรศัพท์ภายใน ปข.6 และที่ทำการไปรษณีย์
                      </h3>
                      <p className="text-xs text-[#6a6a6a] mt-0.5">
                        ค้นหาหมายเลขติดต่อภายใน เบอร์ตรง
                        และที่ทำการไปรษณีย์ในสังกัด
                      </p>
                    </div>

                    {/* Search box */}
                    <div className="relative w-full sm:w-72">
                      <Search
                        size={15}
                        className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#929292]"
                      />
                      <input
                        type="text"
                        value={phoneSearchText}
                        onChange={(e) => setPhoneSearchText(e.target.value)}
                        placeholder="พิมพ์ชื่อส่วนงาน หรือ ปณ...."
                        className="w-full pl-9 pr-3 py-2 bg-white border border-[#dddddd] rounded-full text-xs text-[#222222] focus:outline-none focus:ring-2 focus:ring-[#ff385c]/20 focus:border-[#ff385c]"
                      />
                    </div>
                  </div>

                  {/* Department Phones Grid */}
                  <div className="space-y-4">
                    <h4 className="text-sm font-bold text-[#222222] flex items-center gap-2">
                      <Building2 size={16} className="text-[#ff385c]" />
                      <span>
                        หมายเลขโทรศัพท์ภายในสำนักงานไปรษณีย์เขต 6 (กลาง)
                      </span>
                    </h4>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                      {[
                        {
                          code: "รป.",
                          name: "ฝ่ายปฏิบัติการ",
                          ext: "101, 102",
                          direct: "055-258-001",
                        },
                        {
                          code: "ทข.",
                          name: "ฝ่ายเทคโนโลยีสารสนเทศ",
                          ext: "201, 202",
                          direct: "055-258-002",
                        },
                        {
                          code: "ตล.",
                          name: "ฝ่ายตลาดและการขาย",
                          ext: "301, 302",
                          direct: "055-258-003",
                        },
                        {
                          code: "อบ.",
                          name: "ฝ่ายอำนวยการและบริการ",
                          ext: "401, 402",
                          direct: "055-258-004",
                        },
                        {
                          code: "บค.",
                          name: "ฝ่ายบริหารทรัพยากรบุคคล",
                          ext: "501, 502",
                          direct: "055-258-001",
                        },
                        {
                          code: "ทพ.",
                          name: "ฝ่ายทรัพย์สินและพัสดุ",
                          ext: "601, 602",
                          direct: "055-258-002",
                        },
                        {
                          code: "กง.",
                          name: "ฝ่ายการเงินและการบัญชี",
                          ext: "701, 702",
                          direct: "055-258-003",
                        },
                      ]
                        .filter(
                          (d) =>
                            !phoneSearchText ||
                            d.name.includes(phoneSearchText) ||
                            d.code.includes(phoneSearchText),
                        )
                        .map((d, idx) => (
                          <div
                            key={idx}
                            className="bg-white rounded-2xl border border-[#dddddd] p-4 shadow-2xs flex flex-col justify-between"
                          >
                            <div>
                              <div className="flex items-center justify-between mb-2">
                                <span className="font-mono text-xs font-bold px-2 py-0.5 rounded-md bg-[#f4f3ef] text-[#222222]">
                                  {d.code}
                                </span>
                                <span className="text-[11px] font-mono text-[#6a6a6a]">
                                  เบอร์ต่อ {d.ext}
                                </span>
                              </div>
                              <h5 className="font-bold text-sm text-[#222222]">
                                {d.name}
                              </h5>
                              <p className="font-mono text-xs text-[#ff385c] mt-2 font-semibold">
                                {d.direct}
                              </p>
                            </div>

                            <div className="pt-3 mt-3 border-t border-[#ebebeb] flex items-center justify-between">
                              <button
                                type="button"
                                onClick={() => handleCopyPhone(d.direct)}
                                className="inline-flex items-center gap-1 text-[11px] text-[#6a6a6a] hover:text-[#ff385c] cursor-pointer"
                              >
                                {copiedPhone === d.direct ? (
                                  <>
                                    <Check
                                      size={12}
                                      className="text-emerald-600"
                                    />
                                    <span className="text-emerald-600">
                                      คัดลอกแล้ว
                                    </span>
                                  </>
                                ) : (
                                  <>
                                    <Copy size={12} />
                                    <span>คัดลอก</span>
                                  </>
                                )}
                              </button>
                              <a
                                href={`tel:${d.direct.replace(/-/g, "")}`}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#f4f3ef] hover:bg-[#ffd1da]/40 text-[#ff385c] text-[11px] font-bold"
                              >
                                <Phone size={11} />
                                <span>โทรออก</span>
                              </a>
                            </div>
                          </div>
                        ))}
                    </div>
                  </div>

                  {/* Regional Post Offices */}
                  <div className="space-y-4 pt-4 border-t border-[#dddddd]">
                    <h4 className="text-sm font-bold text-[#222222] flex items-center gap-2">
                      <MapPin size={16} className="text-[#ff385c]" />
                      <span>ที่ทำการไปรษณีย์หลักทั้ง 9 จังหวัดในสังกัด</span>
                    </h4>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                      {REGION_6_PROVINCES.filter(
                        (p) =>
                          !phoneSearchText ||
                          p.province.includes(phoneSearchText) ||
                          p.po_name.includes(phoneSearchText) ||
                          p.postcode.includes(phoneSearchText),
                      ).map((p, idx) => (
                        <div
                          key={idx}
                          className="bg-white rounded-2xl border border-[#dddddd] p-4 shadow-2xs flex flex-col justify-between"
                        >
                          <div>
                            <div className="flex items-center justify-between mb-1.5">
                              <span className="font-bold text-xs text-[#ff385c]">
                                {p.province}
                              </span>
                              <span className="font-mono text-xs text-[#6a6a6a]">
                                {p.postcode}
                              </span>
                            </div>
                            <h5 className="font-bold text-sm text-[#222222]">
                              {p.po_name}
                            </h5>
                            <p className="font-mono text-xs text-[#3f3f3f] mt-2 font-semibold">
                              {p.phone}
                            </p>
                          </div>

                          <div className="pt-3 mt-3 border-t border-[#ebebeb] flex items-center justify-between">
                            <span className="text-[11px] text-[#6a6a6a]">
                              รวม {p.total_pos} แห่งในจังหวัด
                            </span>
                            <a
                              href={`tel:${p.phone.replace(/-/g, "")}`}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#ff385c] hover:bg-[#e00b41] text-white text-[11px] font-bold shadow-2xs"
                            >
                              <Phone size={11} />
                              <span>โทรออก</span>
                            </a>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
}
