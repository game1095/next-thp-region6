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
  Globe,
} from "lucide-react";

import PublicMemoTable from "./PublicMemoTable";
import NewsSection from "./NewsSection";
import SystemsSection from "./SystemsSection";
import PublicPhoneTable from "./PublicPhoneTable";
import DepartmentBadge from "@/components/shared/DepartmentBadge";
import PriorityBadge from "@/components/shared/PriorityBadge";
import { useLandingStats } from "@/hooks/useLandingStats";
import { usePublicNews } from "@/hooks/usePublicNews";
import { usePublicSystems } from "@/hooks/usePublicSystems";
import { usePublicDocuments } from "@/hooks/usePublicDocuments";
import { usePublicPhoneDirectory } from "@/hooks/usePublicPhoneDirectory";
import type { PublicDocumentItem } from "@/actions/documents";
import type { SystemCategoryItem } from "./SystemsSection";
import type { NewsItem } from "./NewsDetailLightboxModal";
import type { LandingStats, PhoneDirectoryItem } from "@/actions/landing";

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

// Department Visual Styling adhering to Semantic Pastel Hierarchy
function getDeptStyle(code?: string) {
  switch (code) {
    case "อบ.":
      return {
        dot: "bg-indigo-500",
        badge:
          "bg-indigo-50 text-indigo-700 border-indigo-200/80 hover:bg-indigo-100/70 hover:border-indigo-300",
        tag: "bg-indigo-50 text-indigo-700 border-indigo-200/80",
        text: "text-indigo-600",
        glow: "rgba(99,102,241,0.15)",
      };
    case "รป.":
      return {
        dot: "bg-emerald-500",
        badge:
          "bg-emerald-50 text-emerald-700 border-emerald-200/80 hover:bg-emerald-100/70 hover:border-emerald-300",
        tag: "bg-emerald-50 text-emerald-700 border-emerald-200/80",
        text: "text-emerald-600",
        glow: "rgba(16,185,129,0.15)",
      };
    case "กง.":
      return {
        dot: "bg-amber-500",
        badge:
          "bg-amber-50 text-amber-700 border-amber-200/80 hover:bg-amber-100/70 hover:border-amber-300",
        tag: "bg-amber-50 text-amber-700 border-amber-200/80",
        text: "text-amber-600",
        glow: "rgba(245,158,11,0.15)",
      };
    case "ทข.":
      return {
        dot: "bg-sky-500",
        badge:
          "bg-sky-50 text-sky-700 border-sky-200/80 hover:bg-sky-100/70 hover:border-sky-300",
        tag: "bg-sky-50 text-sky-700 border-sky-200/80",
        text: "text-sky-600",
        glow: "rgba(2,132,199,0.15)",
      };
    case "คบ.":
      return {
        dot: "bg-rose-500",
        badge:
          "bg-rose-50 text-rose-700 border-rose-200/80 hover:bg-rose-100/70 hover:border-rose-300",
        tag: "bg-rose-50 text-rose-700 border-rose-200/80",
        text: "text-rose-600",
        glow: "rgba(255,56,92,0.15)",
      };
    default:
      return {
        dot: "bg-[#ff385c]",
        badge:
          "bg-[#f7f7f7] text-[#3f3f3f] border-[#dddddd] hover:bg-[#fff0f3] hover:text-[#ff385c] hover:border-[#ffd1da]",
        tag: "bg-white text-[#ff385c] border-[#dddddd]/70",
        text: "text-[#ff385c]",
        glow: "rgba(255,56,92,0.15)",
      };
  }
}

// Tech Stack with Authentic Brand Color Signatures
const TECH_STACK_ITEMS = [
  {
    name: "Next.js 16",
    category: "Fullstack Framework",
    icon: Zap,
    brandBg: "bg-slate-900 text-white border-slate-700",
    brandHover:
      "hover:border-slate-800 hover:shadow-[0_2px_8px_rgba(15,23,42,0.15)]",
    iconBg: "bg-slate-950 text-white",
  },
  {
    name: "React 19",
    category: "UI Architecture",
    icon: Atom,
    brandBg: "bg-sky-50/70 text-sky-700 border-sky-200/80",
    brandHover:
      "hover:border-sky-400 hover:shadow-[0_2px_8px_rgba(14,165,233,0.15)]",
    iconBg: "bg-sky-500 text-white",
  },
  {
    name: "TypeScript",
    category: "Strict Type Safety",
    icon: FileCode2,
    brandBg: "bg-blue-50/70 text-blue-700 border-blue-200/80",
    brandHover:
      "hover:border-blue-400 hover:shadow-[0_2px_8px_rgba(37,99,235,0.15)]",
    iconBg: "bg-blue-600 text-white",
  },
  {
    name: "Tailwind v4",
    category: "Modern Engine",
    icon: Palette,
    brandBg: "bg-teal-50/70 text-teal-700 border-teal-200/80",
    brandHover:
      "hover:border-teal-400 hover:shadow-[0_2px_8px_rgba(13,148,136,0.15)]",
    iconBg: "bg-teal-500 text-white",
  },
  {
    name: "Prisma 7",
    category: "Type-safe ORM",
    icon: Boxes,
    brandBg: "bg-indigo-50/70 text-indigo-700 border-indigo-200/80",
    brandHover:
      "hover:border-indigo-400 hover:shadow-[0_2px_8px_rgba(99,102,241,0.15)]",
    iconBg: "bg-indigo-600 text-white",
  },
  {
    name: "PostgreSQL",
    category: "Relational DB",
    icon: Database,
    brandBg: "bg-sky-50/70 text-blue-800 border-blue-200/80",
    brandHover:
      "hover:border-blue-400 hover:shadow-[0_2px_8px_rgba(2,132,199,0.15)]",
    iconBg: "bg-sky-600 text-white",
  },
  {
    name: "TanStack",
    category: "Data Grid",
    icon: Table2,
    brandBg: "bg-amber-50/70 text-amber-700 border-amber-200/80",
    brandHover:
      "hover:border-amber-400 hover:shadow-[0_2px_8px_rgba(245,158,11,0.15)]",
    iconBg: "bg-amber-500 text-white",
  },
  {
    name: "NextAuth.js",
    category: "Auth & RBAC",
    icon: ShieldCheck,
    brandBg: "bg-purple-50/70 text-purple-700 border-purple-200/80",
    brandHover:
      "hover:border-purple-400 hover:shadow-[0_2px_8px_rgba(139,92,246,0.15)]",
    iconBg: "bg-purple-600 text-white",
  },
  {
    name: "Framer Motion",
    category: "3D Animations",
    icon: Sparkles,
    brandBg: "bg-fuchsia-50/70 text-fuchsia-700 border-fuchsia-200/80",
    brandHover:
      "hover:border-fuchsia-400 hover:shadow-[0_2px_8px_rgba(217,70,239,0.15)]",
    iconBg: "bg-fuchsia-500 text-white",
  },
  {
    name: "Lucide Icons",
    category: "Vector Design System",
    icon: Layers,
    brandBg: "bg-rose-50/70 text-[#ff385c] border-rose-200/80",
    brandHover:
      "hover:border-rose-400 hover:shadow-[0_2px_8px_rgba(255,56,92,0.15)]",
    iconBg: "bg-[#ff385c] text-white",
  },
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
        bg: "bg-gradient-to-br from-amber-400 to-amber-600 text-white shadow-[0_2px_8px_rgba(245,158,11,0.25)]",
        tag: "PDF MANUAL",
        tagColor: "bg-amber-50 text-amber-700 border border-amber-200",
      };
    }
    return {
      icon: FileText,
      bg: "bg-gradient-to-br from-rose-400 to-[#ff385c] text-white shadow-[0_2px_8px_rgba(255,56,92,0.25)]",
      tag: "PDF MANUAL",
      tagColor: "bg-rose-50 text-[#ff385c] border border-rose-200",
    };
  }

  // System (online)
  if (item.deptCode === "รป.") {
    if (item.title.includes("ขนส่ง") || item.title.includes("EMS")) {
      return {
        icon: Truck,
        bg: "bg-gradient-to-br from-indigo-500 to-purple-600 text-white shadow-[0_2px_8px_rgba(99,102,241,0.25)]",
        tag: "ONLINE PORTAL",
        tagColor: "bg-indigo-50 text-indigo-700 border border-indigo-200",
      };
    }
    return {
      icon: Laptop,
      bg: "bg-gradient-to-br from-emerald-400 to-teal-600 text-white shadow-[0_2px_8px_rgba(16,185,129,0.25)]",
      tag: "ONLINE PORTAL",
      tagColor: "bg-emerald-50 text-emerald-700 border border-emerald-200",
    };
  }

  return {
    icon: Monitor,
    bg: "bg-gradient-to-br from-sky-400 to-blue-600 text-white shadow-[0_2px_8px_rgba(2,132,199,0.25)]",
    tag: "ONLINE PORTAL",
    tagColor: "bg-sky-50 text-sky-700 border border-sky-200",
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
  initialPhoneDirectory?: PhoneDirectoryItem[];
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
  isDark = false,
  style,
}: {
  children: React.ReactNode;
  className?: string;
  onClick?: () => void;
  maxTilt?: number;
  glare?: boolean;
  isDark?: boolean;
  style?: React.CSSProperties;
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
        ...style,
      }}
      className={`relative will-change-transform group/tilt ${className}`}
    >
      {/* 1. Dynamic Mouse-Following Spotlight (Soft Surface Illumination) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-20 rounded-[20px] transition-opacity duration-300"
        style={{
          opacity: isHovered ? 1 : 0,
          background: isDark
            ? `radial-gradient(460px circle at ${glarePos.x}% ${glarePos.y}%, rgba(255, 255, 255, 0.07), transparent 70%)`
            : `radial-gradient(460px circle at ${glarePos.x}% ${glarePos.y}%, rgba(0, 0, 0, 0.025), transparent 75%)`,
        }}
      />

      {/* 2. Dynamic Border Spotlight Beam (Luminous 1px edge highlight following cursor) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-[1px] rounded-[21px] transition-opacity duration-300 z-30"
        style={{
          opacity: isHovered ? 1 : 0,
          background: isDark
            ? `radial-gradient(380px circle at ${glarePos.x}% ${glarePos.y}%, rgba(255, 255, 255, 0.35), rgba(239, 68, 68, 0.25) 40%, transparent 70%)`
            : `radial-gradient(380px circle at ${glarePos.x}% ${glarePos.y}%, rgba(239, 68, 68, 0.35), rgba(148, 163, 184, 0.25) 35%, transparent 70%)`,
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
            opacity: isHovered ? (isDark ? 0.25 : 0.35) : 0,
            background: `linear-gradient(${120 + rot.y * 5}deg, rgba(255, 255, 255, ${isDark ? 0.4 : 0.6}) 0%, rgba(255, 255, 255, 0.08) 35%, transparent 65%)`,
          }}
        />
      )}

      {/* 4. Specular White Hotspot Glare */}
      {glare && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-20 rounded-[20px] transition-opacity duration-300"
          style={{
            opacity: isHovered ? (isDark ? 0.08 : 0.06) : 0,
            background: `radial-gradient(circle 280px at ${glarePos.x}% ${glarePos.y}%, rgba(255, 255, 255, 0.95), transparent 70%)`,
          }}
        />
      )}

      {children}
    </div>
  );
}

export default function BentoPortal({
  liveNews: initialNews,
  systemsCategories: initialSystems,
  publicDocsResult,
  filterOptions,
  stats: initialStats,
  initialPhoneDirectory,
}: BentoPortalProps) {
  const { data: session } = useSession();
  const { data: stats = initialStats } = useLandingStats(initialStats);
  const { data: liveNews = initialNews } = usePublicNews(100, initialNews);
  const { data: systemsCategories = initialSystems } =
    usePublicSystems(initialSystems);
  const { data: currentPublicDocs = publicDocsResult } = usePublicDocuments(
    { page: 1, limit: 10 },
    publicDocsResult,
  );
  const { data: phoneDirectory = initialPhoneDirectory } =
    usePublicPhoneDirectory(initialPhoneDirectory);

  const displayPhoneItems = useMemo(() => {
    if (phoneDirectory && phoneDirectory.length > 0) {
      return phoneDirectory.slice(0, 3).map((item) => {
        const displayLabel =
          item.office_name && item.position_name
            ? `${item.office_name} (${item.position_name})`
            : item.name;
        const codeBadge = item.code || item.postcode || "ปข.6";
        return {
          code: codeBadge,
          label: displayLabel,
          number: item.phone,
        };
      });
    }
    return KEY_INTERNAL_PHONES;
  }, [phoneDirectory]);

  const [mounted, setMounted] = useState(false);
  const [drillDownOpen, setDrillDownOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<DrillDownTab>("memos");
  const [selectedDeptId, setSelectedDeptId] = useState<number | null>(null);
  const [memoSearchQuery, setMemoSearchQuery] = useState("");
  const [userDropdownOpen, setUserDropdownOpen] = useState(false);
  const [currentTime, setCurrentTime] = useState("");
  const [copiedPhone, setCopiedPhone] = useState<string | null>(null);
  const [sopFilter, setSopFilter] = useState<"all" | "system" | "manual">(
    "all",
  );
  const [techModalOpen, setTechModalOpen] = useState(false);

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
      if (e.key === "Escape") {
        if (techModalOpen) {
          setTechModalOpen(false);
        } else if (drillDownOpen) {
          setDrillDownOpen(false);
        }
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [drillDownOpen, techModalOpen]);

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

  // Top latest news items
  const topNews = useMemo(() => {
    return liveNews.slice(0, 4);
  }, [liveNews]);

  // Latest public documents for the Memos card
  const latestDocs = useMemo(() => {
    return (currentPublicDocs?.documents || []).slice(0, 8);
  }, [currentPublicDocs?.documents]);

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

    return result;
  }, [systemsCategories]);

  // Filter systems by interactive tabs (All, Systems, Manuals)
  const displayedSystemsList = useMemo(() => {
    if (sopFilter === "all") {
      return featuredSystemsList.slice(0, 6);
    }
    return featuredSystemsList
      .filter((item) => item.type === sopFilter)
      .slice(0, 6);
  }, [featuredSystemsList, sopFilter]);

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
      {/* Ambient background glow */}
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

      {/* 3D Physical Outer Bento Frame */}
      <div
        className="relative z-10 w-full h-full max-w-[1920px] bg-[#f0eee9]/92 backdrop-blur-xl border border-[#d6d3c9] rounded-[20px] sm:rounded-[24px] lg:rounded-[28px] p-3 sm:p-4 lg:p-4 flex flex-col overflow-hidden box-border shadow-[inset_0_3px_16px_rgba(0,0,0,0.07),inset_0_1px_2px_rgba(0,0,0,0.08),0_20px_50px_rgba(0,0,0,0.06),0_1px_0_rgba(255,255,255,0.95)]"
        style={{
          backgroundImage:
            "radial-gradient(rgba(0, 0, 0, 0.05) 1px, transparent 1px)",
          backgroundSize: "24px 24px",
        }}
      >
        {/* =====================================================================
            REFACTORED BENTO GRID (HIGH CONTRAST, SLEEK ELEVATIONS, CLEAN HEADERS)
            Row 1: Hero (Col 1), News (Col 2-3), SOP Hub (Col 4)
            Row 2: Memos Table (Col 1-3), Phone Directory (Col 4)
            ===================================================================== */}
        <div className="w-full flex-1 min-h-0 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 grid-rows-none lg:grid-rows-[minmax(0,0.85fr)_minmax(0,1.15fr)] gap-3 sm:gap-4 lg:gap-4 overflow-y-auto lg:overflow-hidden [perspective:1200px]">
          {/* ===================================================================
              [ส่วนที่ 1] Hero Card (Top-Left: "สำนักงานไปรษณีย์ เขต 6")
              Dark Theme Anchor Card (lg:col-span-1)
              =================================================================== */}
          <TiltCard3D isDark className="order-1 lg:col-start-1 lg:row-start-1 lg:col-span-1 lg:row-span-1 h-full">
            <div className="h-full bg-slate-900 rounded-[20px] border border-slate-800 p-4 sm:p-5 lg:p-5 shadow-[0_4px_20px_rgba(15,23,42,0.35)] hover:shadow-[0_8px_32px_rgba(15,23,42,0.5)] transition-all duration-300 flex flex-col justify-between relative overflow-hidden group text-white">
              {/* Subtle decorative network grid watermark (opacity-5) */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 opacity-5"
                style={{
                  backgroundImage:
                    "linear-gradient(to right, #ffffff 1px, transparent 1px), linear-gradient(to bottom, #ffffff 1px, transparent 1px)",
                  backgroundSize: "24px 24px",
                }}
              />

              {/* THP Route Watermark (Subtle in Dark Mode) */}
              <svg
                aria-hidden="true"
                viewBox="0 0 360 620"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                className="pointer-events-none absolute inset-0 w-full h-full select-none text-red-500 opacity-[0.05] transition-opacity duration-500 group-hover:opacity-[0.09]"
              >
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
                <circle cx="280" cy="180" r="6" fill="currentColor" />
                <circle cx="90" cy="110" r="4.5" fill="currentColor" />
                <circle cx="50" cy="270" r="5" fill="currentColor" />
                <circle cx="220" cy="340" r="4" fill="currentColor" />
                <circle cx="110" cy="450" r="5" fill="currentColor" />
                <circle cx="290" cy="490" r="5" fill="currentColor" />
                <path
                  d="M 90 110 Q 180 90 280 180"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  fill="none"
                />
                <path
                  d="M 280 180 C 230 240 120 220 50 270"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeDasharray="6 4"
                  fill="none"
                />
                <path
                  d="M 50 270 Q 120 330 220 340"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  fill="none"
                />
                <path
                  d="M 220 340 C 270 380 200 430 110 450"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeDasharray="4 4"
                  fill="none"
                />
                <path
                  d="M 110 450 Q 200 520 290 490"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  fill="none"
                />
              </svg>

              <div
                className="relative z-10 flex flex-col h-full justify-between gap-3 sm:gap-4"
                style={{ transform: "translateZ(14px)" }}
              >
                <div>
                  {/* Top Header Row: Unified Live Status + Staff Login */}
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <span className="relative flex h-2 w-2">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                        <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
                      </span>
                      <span className="text-xs font-semibold tracking-wider text-slate-300 uppercase font-mono">
                        THP REGION 6
                      </span>
                      <span className="text-slate-600">•</span>
                      <span className="text-[11px] font-mono text-emerald-400 font-medium">
                        ONLINE 100%
                      </span>
                    </div>

                    {/* Staff Login / Profile Dropdown */}
                    {session?.user ? (
                      <div className="relative">
                        <button
                          type="button"
                          onClick={() => setUserDropdownOpen(!userDropdownOpen)}
                          className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/10 hover:bg-white/20 border border-white/10 text-[11px] font-medium text-white transition-colors cursor-pointer"
                        >
                          <span className="w-5 h-5 rounded-full bg-red-600 text-white flex items-center justify-center text-[10px] font-bold">
                            {userInitial}
                          </span>
                          <span className="max-w-[70px] truncate">
                            {userName}
                          </span>
                        </button>

                        {userDropdownOpen && (
                          <div className="absolute right-0 mt-2 w-48 bg-slate-900 border border-slate-700 rounded-2xl shadow-xl py-2 z-50 text-xs text-white">
                            <div className="px-3 py-1.5 border-b border-slate-800">
                              <p className="font-bold text-white">{userName}</p>
                              <p className="text-[10px] text-slate-400 truncate">
                                {session.user.department_name ||
                                  session.user.role}
                              </p>
                            </div>
                            <Link
                              href="/dashboard"
                              onClick={() => setUserDropdownOpen(false)}
                              className="flex items-center gap-2 px-3 py-1.5 hover:bg-white/10 font-semibold text-white"
                            >
                              <LayoutDashboard
                                size={13}
                                className="text-red-400"
                              />
                              <span>ระบบสารบรรณ</span>
                            </Link>
                            <button
                              type="button"
                              onClick={() => signOut({ callbackUrl: "/" })}
                              className="w-full text-left flex items-center gap-2 px-3 py-1.5 hover:bg-red-500/10 text-red-400 font-semibold cursor-pointer border-t border-slate-800 mt-1"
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
                        className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 text-white text-[11px] font-medium transition-all"
                      >
                        <span>เข้าสู่ระบบ</span>
                        <ArrowRight size={11} />
                      </Link>
                    )}
                  </div>

                  {/* Clean Hero Typography */}
                  <div className="relative my-1.5 sm:my-2">
                    <h1 className="text-xl sm:text-2xl lg:text-[24px] font-bold text-white tracking-tight leading-tight">
                      สำนักงานไปรษณีย์{" "}
                      <span className="text-red-500 font-extrabold">เขต 6</span>
                    </h1>
                    <div className="w-12 h-1 rounded-full bg-red-600 my-1.5 opacity-80" />
                    <p className="text-xs text-slate-400 leading-relaxed font-normal max-w-[340px] mt-1 line-clamp-2">
                      ศูนย์กลางเครือข่ายบริการไปรษณีย์และระบบสารสนเทศภาคเหนือตอนล่าง
                      9 จังหวัด มุ่งเน้นความรวดเร็ว ถูกต้อง
                      และตรวจสอบได้ทุกขั้นตอน
                    </p>
                  </div>

                  {/* Clean Glassmorphic Stat Blocks with Balanced Padding */}
                  <div className="grid grid-cols-2 gap-2.5 my-2">
                    <div className="p-3 sm:p-3.5 rounded-xl bg-white/5 border border-white/10 backdrop-blur-xs hover:bg-white/[0.08] transition-colors">
                      <div className="flex items-center gap-1.5 text-xs text-slate-400 mb-1">
                        <MapPin size={13} className="text-red-400" />
                        <span>พื้นที่บริการ</span>
                      </div>
                      <div className="flex items-baseline gap-1.5">
                        <span className="text-2xl font-bold font-mono text-white">
                          9
                        </span>
                        <span className="text-xs text-slate-400 font-medium">
                          จังหวัด
                        </span>
                      </div>
                    </div>

                    <div className="p-3 sm:p-3.5 rounded-xl bg-white/5 border border-white/10 backdrop-blur-xs hover:bg-white/[0.08] transition-colors">
                      <div className="flex items-center gap-1.5 text-xs text-slate-400 mb-1">
                        <Building2 size={13} className="text-sky-400" />
                        <span>ที่ทำการสังกัด</span>
                      </div>
                      <div className="flex items-baseline gap-1.5">
                        <span className="text-2xl font-bold font-mono text-white">
                          {stats.totalLocalPos || 86}
                        </span>
                        <span className="text-xs text-slate-400 font-medium">
                          แห่ง
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Primary CTA Button */}
                <div
                  className="pt-2 border-t border-white/10 mt-auto"
                  style={{ transform: "translateZ(18px)" }}
                >
                  <button
                    type="button"
                    onClick={() => openDrillDown("phone")}
                    className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-semibold shadow-md shadow-red-950/40 transition-all duration-200 cursor-pointer group"
                  >
                    <span>ข้อมูลที่ทำการและเบอร์ติดต่อ ปข.6</span>
                    <ArrowUpRight
                      size={13}
                      className="group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform"
                    />
                  </button>
                </div>
              </div>
            </div>
          </TiltCard3D>

          {/* ===================================================================
              [ส่วนที่ 2] ข่าวประชาสัมพันธ์ (PR & Activities)
              Col 2-3, Row 1 (lg:col-span-2)
              =================================================================== */}
          <TiltCard3D
            onClick={() => openDrillDown("news")}
            className="order-2 md:col-span-2 lg:col-start-2 lg:row-start-1 lg:col-span-2 lg:row-span-1 h-full cursor-pointer group"
          >
            <div className="h-full bg-white rounded-[20px] border border-slate-200/80 p-4 sm:p-5 lg:p-5 shadow-xs hover:shadow-md transition-all duration-300 flex flex-col justify-between overflow-hidden">
              {/* Clean Inline Header adhering to landing.md */}
              <div
                className="flex items-center justify-between mb-2.5 pb-2 border-b border-slate-100 shrink-0"
                style={{ transform: "translateZ(14px)" }}
              >
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-rose-50 border border-rose-100/80 text-[#ff385c] flex items-center justify-center shrink-0">
                    <Newspaper size={15} />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-[9.5px] font-bold font-mono tracking-wider text-[#ff385c] uppercase bg-rose-50/80 border border-rose-200/60 px-1.5 py-0.2 rounded">
                        PR & ACTIVITIES
                      </span>
                      <h2 className="text-sm sm:text-[15px] font-bold text-slate-900 tracking-tight leading-snug">
                        ข่าวเด่น & ภาพกิจกรรม ปข.6
                      </h2>
                    </div>
                    <p className="text-[11px] text-slate-500 leading-tight mt-0.5 hidden sm:block">
                      ติดตามข่าวสาร ประกาศสำคัญ และความเคลื่อนไหวเครือข่าย 9 จังหวัดภาคเหนือตอนล่าง
                    </p>
                  </div>
                </div>
                <span className="text-xs font-mono text-slate-600 hover:text-[#ff385c] font-semibold group-hover:underline flex items-center gap-1 transition-colors shrink-0">
                  <span>
                    อ่านข่าวทั้งหมด ({stats.totalNews || liveNews.length})
                  </span>
                  <ArrowRight
                    size={12}
                    className="group-hover:translate-x-0.5 transition-transform"
                  />
                </span>
              </div>

              {/* 2-Column Split: Left Featured Cover, Right Details & Other News */}
              <div
                className="flex-1 min-h-0 grid grid-cols-1 sm:grid-cols-12 gap-3.5 lg:gap-4 items-stretch"
                style={{ transform: "translateZ(16px)" }}
              >
                {/* Left Column: Featured News Cover with Balanced Aspect Ratio */}
                <div className="sm:col-span-5 lg:col-span-5 flex flex-col h-full min-h-0">
                  <div className="relative aspect-[16/10] sm:aspect-auto h-full w-full rounded-xl overflow-hidden bg-slate-100 border border-slate-200/80 shadow-xs">
                    {topNews[0]?.cover_image_url ? (
                      topNews[0].is_portrait ? (
                        <>
                          <img
                            src={topNews[0].cover_image_url}
                            alt=""
                            aria-hidden="true"
                            className="absolute inset-0 w-full h-full object-cover blur-xl scale-110 opacity-40 pointer-events-none"
                          />
                          <img
                            src={topNews[0].cover_image_url}
                            alt={topNews[0].title || "News cover"}
                            className="relative z-10 w-full h-full object-contain p-1 group-hover:scale-105 transition-transform duration-300"
                          />
                        </>
                      ) : (
                        <img
                          src={topNews[0].cover_image_url}
                          alt={topNews[0].title || "News cover"}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                      )
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-slate-400 bg-slate-100">
                        <Newspaper size={32} />
                      </div>
                    )}

                    {/* Editorial Gradient Overlay */}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent pointer-events-none z-10" />

                    {/* Featured Tag */}
                    <div className="absolute top-2 left-2 z-20 inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-black/60 backdrop-blur-xs text-[10px] font-medium text-white">
                      <Sparkles size={10} className="text-amber-400" />
                      <span>ข่าวเด่น ปข.6</span>
                    </div>

                    {/* Photo Count */}
                    {topNews[0]?.news_images &&
                      topNews[0].news_images.length > 1 && (
                        <div className="absolute top-2 right-2 z-20 inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-black/60 backdrop-blur-xs text-[10px] font-medium text-white">
                          <Images size={10} />
                          <span>{topNews[0].news_images.length} รูป</span>
                        </div>
                      )}
                  </div>
                </div>

                {/* Right Column: Featured Details & Minimal Dividers List */}
                <div className="sm:col-span-7 lg:col-span-7 flex flex-col justify-between gap-1.5 min-h-0">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-mono text-slate-500 bg-slate-100 px-2 py-0.5 rounded">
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
                        <span className="px-2 py-0.5 rounded text-[10px] font-mono font-semibold bg-slate-100 text-slate-600">
                          {topNews[0].departments.code}
                        </span>
                      )}
                    </div>

                    <h3 className="font-bold text-xs sm:text-sm text-slate-900 group-hover:text-red-600 transition-colors line-clamp-1 sm:line-clamp-2 leading-snug">
                      {topNews[0]?.title ||
                        "ข่าวสารประชาสัมพันธ์และกิจกรรมสำคัญของสำนักงานไปรษณีย์เขต 6"}
                    </h3>

                    <p className="text-[11px] sm:text-xs text-slate-500 line-clamp-2 leading-relaxed">
                      {topNews[0]?.content
                        ? topNews[0].content.replace(/<[^>]*>/g, "")
                        : "ติดตามรายละเอียดข่าวสาร ประกาศ และภาพกิจกรรมล่าสุดจากทุกส่วนงานภายใน ปข.6"}
                    </p>

                    <div className="flex items-center gap-2 pt-0.5">
                      <span className="px-2 py-0.5 rounded bg-slate-100 text-[10px] font-medium text-slate-600">
                        ข่าวสารและกิจกรรม ({stats.totalNews || liveNews.length})
                      </span>
                      <span className="px-1.5 py-0.2 rounded bg-red-50 text-[9.5px] font-mono font-bold text-red-600">
                        NEW
                      </span>
                    </div>
                  </div>

                  {/* Secondary News List with Compact py-1.5 */}
                  {topNews.length > 1 && (
                    <div className="pt-1.5 border-t border-slate-100 space-y-0.5">
                      <div className="flex items-center justify-between mb-0.5">
                        <span className="text-[9.5px] font-semibold text-slate-400 uppercase tracking-wider">
                          ข่าวประชาสัมพันธ์อื่น ๆ
                        </span>
                        <span className="text-[9.5px] font-mono text-slate-400">
                          อัปเดตล่าสุด
                        </span>
                      </div>

                      <div className="divide-y divide-slate-100">
                        {topNews.slice(1, 3).map((item) => (
                          <div
                            key={item.id}
                            className="flex items-center gap-2 py-1.5 px-1 hover:bg-slate-50/80 rounded transition-colors group/item"
                          >
                            {item.departments && (
                              <span className="px-1.5 py-0.2 rounded text-[9px] font-mono font-semibold bg-slate-100 text-slate-600 shrink-0">
                                {item.departments.code}
                              </span>
                            )}
                            <span className="text-[10px] font-mono text-slate-400 shrink-0">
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
                            <span className="text-xs text-slate-700 group-hover/item:text-red-600 truncate flex-1 font-medium transition-colors">
                              {item.title}
                            </span>
                            <ArrowRight
                              size={11}
                              className="text-slate-300 group-hover/item:text-red-600 shrink-0 group-hover/item:translate-x-0.5 transition-transform"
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
              [ส่วนที่ 4] สารบรรณ ปข.6 (Memos & Directives Hub)
              Col 1-3, Row 2 (lg:col-start-1 lg:row-start-2 lg:col-span-3 lg:row-span-1) with Clean Document Table
              =================================================================== */}
          <TiltCard3D
            onClick={() => openDrillDown("memos")}
            className="order-4 md:col-span-2 lg:col-start-1 lg:row-start-2 lg:col-span-3 lg:row-span-1 h-full cursor-pointer group"
          >
            <div className="h-full bg-white rounded-[20px] border border-slate-200/80 p-4 lg:p-5 shadow-xs hover:shadow-md transition-all duration-300 flex flex-col justify-between overflow-hidden">
              <div className="flex flex-col h-full justify-between gap-2">
                {/* Clean Inline Header adhering to landing.md */}
                <div
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2.5 mb-1 border-b border-slate-100 shrink-0"
                  style={{ transform: "translateZ(12px)" }}
                >
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-lg bg-rose-50 border border-rose-100/80 text-[#ff385c] flex items-center justify-center shrink-0">
                      <FileText size={15} />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-[9.5px] font-bold font-mono tracking-wider text-[#ff385c] uppercase bg-rose-50/80 border border-rose-200/60 px-1.5 py-0.2 rounded">
                          SMART MEMOS
                        </span>
                        <h2 className="text-sm sm:text-[15px] font-bold text-slate-900 tracking-tight leading-snug">
                          บันทึกข้อความและคำสั่งการ ปข.6
                        </h2>
                      </div>
                      <p className="text-[11px] text-slate-500 leading-tight mt-0.5 hidden sm:block">
                        ศูนย์รวมสืบค้นและติดตามสถานะหนังสือราชการ คำสั่งการ และบันทึกข้อความด่วนที่สุด
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5">
                    {/* Quick Filter Status Pills adhering to landing.md */}
                    <div className="flex items-center gap-1 text-xs font-mono bg-slate-100/80 p-0.5 rounded-lg border border-slate-200/60">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          openDrillDown("memos");
                        }}
                        className="px-2 py-0.5 rounded-md font-semibold text-slate-700 hover:text-[#ff385c] hover:bg-white transition-all cursor-pointer"
                      >
                        ทั้งหมด ({stats.totalDocs})
                      </button>
                      <span className="text-slate-300">|</span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          openDrillDown("memos", null, "คำสั่ง");
                        }}
                        className="px-2 py-0.5 rounded-md text-slate-600 hover:text-slate-900 hover:bg-white transition-all cursor-pointer"
                      >
                        คำสั่ง ({stats.totalDirectives})
                      </button>
                      <span className="text-slate-300">|</span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          openDrillDown("memos", null, "ด่วนที่สุด");
                        }}
                        className="px-2 py-0.5 rounded-md font-bold text-[#ff385c] bg-rose-50/90 hover:bg-rose-100 border border-rose-200/80 transition-all cursor-pointer flex items-center gap-1"
                      >
                        <span className="w-1.5 h-1.5 rounded-full bg-[#ff385c] animate-pulse" />
                        <span>ด่วนที่สุด ({stats.totalUrgent || 0})</span>
                      </button>
                    </div>

                    <span
                      onClick={(e) => {
                        e.stopPropagation();
                        openDrillDown("memos");
                      }}
                      className="text-xs font-mono text-slate-600 hover:text-[#ff385c] font-semibold group-hover:underline flex items-center gap-1 cursor-pointer transition-colors shrink-0"
                    >
                      <span>เปิดระบบสารบรรณทั้งหมด</span>
                      <ArrowRight
                        size={12}
                        className="group-hover:translate-x-0.5 transition-transform"
                      />
                    </span>
                  </div>
                </div>

                {/* Full-width Responsive Data Table */}
                <div
                  className="flex-1 min-h-0 overflow-hidden"
                  style={{ transform: "translateZ(14px)" }}
                >
                  <div className="h-full overflow-x-auto overflow-y-auto scrollbar-thin rounded-xl border border-slate-200/80 bg-white">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead className="bg-slate-50/90 text-slate-500 font-semibold text-[11px] border-b border-slate-200/80 sticky top-0 z-10 backdrop-blur-xs">
                        <tr>
                          <th scope="col" className="py-2 px-3 w-12 text-center text-slate-500 font-semibold">ลำดับ</th>
                          <th scope="col" className="py-2 px-3 min-w-[220px] text-slate-500 font-semibold">เลขที่ / ชื่อเรื่อง</th>
                          <th scope="col" className="py-2 px-3 min-w-[190px] text-slate-500 font-semibold">ส่วนงาน (ชื่อส่วน)</th>
                          <th scope="col" className="py-2 px-3 w-28 whitespace-nowrap text-slate-500 font-semibold">ชั้นความเร็ว</th>
                          <th scope="col" className="py-2 px-3 w-24 text-center whitespace-nowrap text-slate-500 font-semibold">ลงวันที่</th>
                          <th scope="col" className="py-2 px-3 w-14 text-center whitespace-nowrap text-slate-500 font-semibold">เปิดดู</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {latestDocs.map((doc, idx) => (
                          <tr
                            key={doc.id}
                            onClick={(e) => {
                              e.stopPropagation();
                              openDrillDown("memos", null, doc.doc_no || doc.title);
                            }}
                            className="hover:bg-slate-50/90 cursor-pointer transition-colors group/row"
                          >
                            <td className="py-2 px-3 text-center font-mono text-slate-400 text-xs">
                              {idx + 1}
                            </td>
                            <td className="py-2 px-3">
                              <div className="flex flex-col min-w-0">
                                <div className="flex items-center gap-1.5 mb-0.5">
                                  {doc.doc_no && (
                                    <span className="font-mono text-[10px] text-slate-400 font-medium">
                                      {doc.doc_no}
                                    </span>
                                  )}
                                  {doc.document_types?.name && (
                                    <span className="px-1.5 py-0.2 rounded text-[9.5px] font-mono text-slate-500 bg-slate-100">
                                      {doc.document_types.name}
                                    </span>
                                  )}
                                </div>
                                <span className="text-slate-800 font-semibold text-xs truncate group-hover/row:text-red-600 transition-colors leading-snug">
                                  {doc.title}
                                </span>
                              </div>
                            </td>
                            <td className="py-2 px-3">
                              {doc.departments ? (
                                <DepartmentBadge
                                  code={doc.departments.code}
                                  name={doc.departments.name}
                                  showName={true}
                                />
                              ) : (
                                <span className="text-slate-400 text-xs">-</span>
                              )}
                            </td>
                            <td className="py-2 px-3 whitespace-nowrap">
                              <PriorityBadge priority={doc.priority} />
                            </td>
                            <td className="py-2 px-3 text-center whitespace-nowrap font-mono text-[11px] text-slate-500">
                              {doc.doc_date
                                ? new Date(doc.doc_date).toLocaleDateString("th-TH", {
                                    day: "numeric",
                                    month: "short",
                                    year: "2-digit",
                                  })
                                : doc.created_at
                                ? new Date(doc.created_at).toLocaleDateString("th-TH", {
                                    day: "numeric",
                                    month: "short",
                                    year: "2-digit",
                                  })
                                : "-"}
                            </td>
                            <td className="py-2 px-3 text-center">
                              <span className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-slate-50 group-hover/row:bg-red-50 text-slate-400 group-hover/row:text-red-600 border border-slate-200/60 group-hover/row:border-red-200 transition-all shadow-2xs">
                                <ArrowUpRight
                                  size={13}
                                  className="group-hover/row:translate-x-0.5 group-hover/row:-translate-y-0.5 transition-transform"
                                />
                              </span>
                            </td>
                          </tr>
                        ))}
                        {latestDocs.length === 0 && (
                          <tr>
                            <td
                              colSpan={6}
                              className="py-8 text-center text-xs text-slate-400"
                            >
                              ยังไม่มีรายการบันทึกข้อความในระบบ
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </div>
          </TiltCard3D>

          {/* ===================================================================
              [คอลัมน์ที่ 4] SOP HUB (ยาวขึ้น) & PHONE DIRECTORY (สั้นลง)
              Col 4, Row 1-2 (lg:col-start-4 lg:row-start-1 lg:col-span-1 lg:row-span-2)
              Custom vertical ratio: SOP Hub (~66% flex) / Phone Directory (~34% flex)
              =================================================================== */}
          <div className="contents lg:flex lg:flex-col lg:col-start-4 lg:row-start-1 lg:col-span-1 lg:row-span-2 gap-3 sm:gap-4 lg:gap-4 h-full min-h-0">
            {/* [ส่วนที่ 3] คลังระบบงาน & คู่มือปฏิบัติงาน • SOP HUB (ยาวขึ้น) */}
            <TiltCard3D
              onClick={() => openDrillDown("systems")}
              className="order-3 w-full min-h-0 cursor-pointer group lg:flex-[1.32] h-full"
              style={{ flex: "1.32 1 0%" }}
            >
              <div className="h-full bg-white rounded-[20px] border border-slate-200/80 p-4 sm:p-5 lg:p-5 shadow-xs hover:shadow-md transition-all duration-300 flex flex-col justify-between overflow-hidden">
                <div className="flex flex-col h-full justify-between gap-2 min-h-0">
                  <div className="flex flex-col min-h-0 flex-1">
                    {/* Clean Inline Header adhering to landing.md */}
                    <div
                      className="pb-2 mb-1.5 border-b border-slate-100 shrink-0"
                      style={{ transform: "translateZ(14px)" }}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <div className="flex items-center gap-1.5">
                          <span className="text-[9.5px] font-bold font-mono tracking-wider text-[#ff385c] uppercase bg-rose-50/80 border border-rose-200/60 px-1.5 py-0.2 rounded">
                            SOP & SYSTEMS HUB
                          </span>
                        </div>
                        <span
                          onClick={(e) => {
                            e.stopPropagation();
                            openDrillDown("systems");
                          }}
                          className="cursor-pointer font-semibold text-xs font-mono text-slate-600 hover:text-[#ff385c] flex items-center gap-1 transition-colors"
                        >
                          <span>เปิดคลัง</span>
                          <ArrowRight size={10} />
                        </span>
                      </div>

                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h2 className="text-sm sm:text-[15px] font-bold text-slate-900 tracking-tight leading-snug">
                            ระบบงาน & คู่มือปฏิบัติการ
                          </h2>
                          <p className="text-[10.5px] text-slate-500 leading-tight mt-0.5">
                            ศูนย์รวมระบบสารสนเทศและคู่มือมาตรฐาน SOP
                          </p>
                        </div>
                        <div className="w-7 h-7 rounded-lg bg-rose-50 border border-rose-100/80 text-[#ff385c] flex items-center justify-center shrink-0">
                          <BookOpenCheck size={14} />
                        </div>
                      </div>
                    </div>

                    {/* Hero Summary */}
                    <div
                      className="py-1 flex items-center justify-between shrink-0"
                      style={{ transform: "translateZ(16px)" }}
                    >
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-1.5">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                          <span className="text-[11px] font-semibold text-slate-500">
                            สถานะความพร้อมใช้งาน
                          </span>
                        </div>
                        <div className="flex items-baseline gap-1.5">
                          <span className="text-2xl font-black font-mono text-slate-900 group-hover:text-[#ff385c] tracking-tight transition-colors">
                            {featuredSystemsList.length}
                          </span>
                          <span className="text-xs text-slate-500">
                            รายการพร้อมใช้งาน
                          </span>
                        </div>
                      </div>
                      <span className="text-[10px] font-mono font-medium px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200/70">
                        ONLINE 100%
                      </span>
                    </div>

                    {/* Interactive Filter Tabs */}
                    <div
                      className="py-1.5 border-t border-slate-100 shrink-0"
                      style={{ transform: "translateZ(14px)" }}
                    >
                      <div className="flex items-center gap-1 p-0.5 bg-slate-100 rounded-lg">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSopFilter("all");
                          }}
                          className={`flex-1 py-0.5 text-center rounded-md text-[10.5px] font-medium transition-all cursor-pointer ${
                            sopFilter === "all"
                              ? "bg-white text-slate-900 shadow-xs font-semibold"
                              : "text-slate-600 hover:text-slate-900"
                          }`}
                        >
                          ทั้งหมด ({featuredSystemsList.length})
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSopFilter("system");
                          }}
                          className={`flex-1 py-0.5 text-center rounded-md text-[10.5px] font-medium transition-all flex items-center justify-center gap-1 cursor-pointer ${
                            sopFilter === "system"
                              ? "bg-white text-slate-900 shadow-xs font-semibold"
                              : "text-slate-600 hover:text-slate-900"
                          }`}
                        >
                          <Globe size={10} />
                          <span>ระบบ ({stats.totalSystems ?? 0})</span>
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSopFilter("manual");
                          }}
                          className={`flex-1 py-0.5 text-center rounded-md text-[10.5px] font-medium transition-all flex items-center justify-center gap-1 cursor-pointer ${
                            sopFilter === "manual"
                              ? "bg-white text-slate-900 shadow-xs font-semibold"
                              : "text-slate-600 hover:text-slate-900"
                          }`}
                        >
                          <BookOpenCheck size={10} />
                          <span>คู่มือ ({stats.totalManuals ?? 0})</span>
                        </button>
                      </div>
                    </div>

                    {/* Vertical Launcher List */}
                    <div
                      className="pt-1.5 border-t border-slate-100 flex-1 min-h-0 overflow-y-auto scrollbar-thin"
                      style={{ transform: "translateZ(16px)" }}
                    >
                      <div className="divide-y divide-slate-100">
                        {displayedSystemsList.slice(0, 5).map((item) => {
                          const visual = getSystemItemVisual(item);
                          const VisualIcon = visual.icon;

                          return (
                            <div
                              key={item.id}
                              onClick={(e) => {
                                e.stopPropagation();
                                if (item.linkUrl && item.linkUrl !== "#") {
                                  window.open(item.linkUrl, "_blank");
                                } else if (item.manualUrl && item.manualUrl !== "#") {
                                  window.open(item.manualUrl, "_blank");
                                } else {
                                  openDrillDown("systems");
                                }
                              }}
                              className="flex items-center gap-2 py-1.5 px-1 hover:bg-slate-50/80 rounded transition-colors cursor-pointer group/sys"
                              title={item.title}
                            >
                              <div className="w-7 h-7 rounded-lg bg-slate-100 border border-slate-200/80 text-slate-700 flex items-center justify-center shrink-0 group-hover/sys:text-red-600 group-hover/sys:border-red-200 transition-colors">
                                <VisualIcon size={13} />
                              </div>
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-1 mb-0.5">
                                  <span className="px-1 py-0.2 rounded text-[8.5px] font-bold font-mono bg-slate-200/70 text-slate-700 shrink-0">
                                    {item.deptCode}
                                  </span>
                                  <span className="text-[8.5px] font-mono font-medium px-1 py-0.2 rounded bg-slate-200/50 text-slate-600 shrink-0">
                                    {item.type === "system" ? "ONLINE" : "PDF"}
                                  </span>
                                </div>
                                <p className="text-xs text-slate-700 group-hover/sys:text-red-600 truncate font-medium transition-colors">
                                  {item.title}
                                </p>
                              </div>
                              <ArrowUpRight
                                size={11}
                                className="text-slate-300 group-hover/sys:text-red-600 shrink-0 group-hover/sys:translate-x-0.5 group-hover/sys:-translate-y-0.5 transition-transform"
                              />
                            </div>
                          );
                        })}
                        {displayedSystemsList.length === 0 && (
                          <p className="text-xs text-slate-400 py-3 text-center">
                            ไม่พบรายการในหมวดหมู่นี้
                          </p>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Bottom Action Button */}
                  <div
                    className="pt-1.5 border-t border-slate-100 mt-auto shrink-0"
                    style={{ transform: "translateZ(14px)" }}
                  >
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        openDrillDown("systems");
                      }}
                      className="w-full inline-flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition-colors cursor-pointer"
                    >
                      <span>เปิดคลังระบบงานและคู่มือทั้งหมด</span>
                      <ArrowRight size={11} />
                    </button>
                  </div>
                </div>
              </div>
            </TiltCard3D>

            {/* [ส่วนที่ 5] หมายเลขโทรศัพท์ ปข.6 (Internal Phone Directory - สั้นลง) */}
            <TiltCard3D
              onClick={() => openDrillDown("phone")}
              className="order-5 w-full min-h-0 cursor-pointer group lg:flex-[0.68] h-full"
              style={{ flex: "0.68 1 0%" }}
            >
              <div className="h-full bg-white rounded-[20px] border border-slate-200/80 p-3.5 sm:p-4 lg:p-4 shadow-xs hover:shadow-md transition-all duration-300 flex flex-col justify-between overflow-hidden">
                {/* Top section: Clean Micro-Badge + Title + Subtitle adhering to landing.md */}
                <div style={{ transform: "translateZ(12px)" }}>
                  <div className="flex items-center justify-between mb-1.5 pb-1 border-b border-slate-100">
                    <div className="flex items-center gap-1.5">
                      <span className="text-[9.5px] font-bold font-mono tracking-wider text-[#ff385c] uppercase bg-rose-50/80 border border-rose-200/60 px-1.5 py-0.2 rounded">
                        PHONE DIRECTORY
                      </span>
                    </div>
                    <span className="text-[10px] font-mono text-slate-500 font-medium bg-slate-100 px-1.5 py-0.2 rounded">
                      {stats.totalContacts || phoneDirectory?.length || stats.totalLocalPos || 86} หมายเลข
                    </span>
                  </div>

                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-xs sm:text-[13.5px] font-bold text-slate-900 leading-snug">
                        หมายเลขโทรศัพท์และเบอร์ต่อภายใน
                      </h3>
                      <p className="text-[10.5px] text-slate-500 leading-tight mt-0.5">
                        สายตรง 5 ส่วนงานหลัก และที่ทำการ ปณ.
                      </p>
                    </div>
                    <div className="w-6 h-6 rounded-lg bg-rose-50 text-[#ff385c] border border-rose-100/80 flex items-center justify-center shrink-0">
                      <Phone size={12} />
                    </div>
                  </div>
                </div>

                {/* Middle section: Directory List with Natural Thai Font Treatment */}
                <div
                  className="divide-y divide-slate-100 my-1 flex-1 flex flex-col justify-center min-h-0"
                  style={{ transform: "translateZ(14px)" }}
                >
                  {displayPhoneItems.map((phone, i) => {
                    const isCopied = copiedPhone === phone.number;
                    const [mainNum, ext] = phone.number.includes(" ต่อ ")
                      ? phone.number.split(" ต่อ ")
                      : [phone.number, null];

                    return (
                      <div
                        key={i}
                        onClick={(e) => {
                          e.stopPropagation();
                          navigator.clipboard.writeText(phone.number);
                          setCopiedPhone(phone.number);
                          setTimeout(() => setCopiedPhone(null), 2000);
                        }}
                        className="flex items-center justify-between py-1 sm:py-1.5 px-1 hover:bg-slate-50/80 rounded-lg transition-colors cursor-pointer group/row"
                        title="คลิกเพื่อคัดลอกหมายเลข"
                      >
                        <div className="flex items-center gap-1.5 truncate min-w-0 mr-2">
                          <span className="font-mono text-[9px] font-bold px-1.5 py-0.2 rounded bg-slate-100 text-slate-600 shrink-0">
                            {phone.code}
                          </span>
                          <span className="text-xs text-slate-700 group-hover/row:text-slate-900 truncate font-medium">
                            {phone.label}
                          </span>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <span className="font-mono text-xs sm:text-[12.5px] font-semibold tabular-nums text-slate-700 group-hover/row:text-red-600 transition-colors">
                            {mainNum}
                          </span>
                          {ext && (
                            <span className="text-[10.5px] text-slate-500 font-sans font-normal ml-0.5">
                              ต่อ{" "}
                              <span className="font-mono font-semibold tabular-nums text-slate-700 group-hover/row:text-red-600">
                                {ext}
                              </span>
                            </span>
                          )}
                          {isCopied ? (
                            <span className="inline-flex items-center gap-0.5 text-[9.5px] font-medium text-emerald-600 bg-emerald-50 px-1 py-0.5 rounded ml-1">
                              <Check size={10} />
                              <span>คัดลอกแล้ว</span>
                            </span>
                          ) : (
                            <Copy
                              size={11}
                              className="text-slate-300 group-hover/row:text-red-600 opacity-0 group-hover/row:opacity-100 transition-opacity ml-1"
                            />
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Bottom section: Footer Action Link */}
                <div
                  className="pt-1.5 border-t border-slate-100 flex items-center justify-between text-xs shrink-0"
                  style={{ transform: "translateZ(12px)" }}
                >
                  <span className="font-mono text-slate-500 hover:text-red-600 font-semibold group-hover:underline flex items-center gap-1 transition-colors">
                    <span>เปิดสมุดโทรศัพท์ ปข.6 และ ปณ.</span>
                    <ArrowRight
                      size={12}
                      className="group-hover:translate-x-0.5 transition-transform"
                    />
                  </span>
                </div>
              </div>
            </TiltCard3D>
          </div>
        </div>

        {/* =====================================================================
            SLEEK MINIMAL FOOTER BAR (ENTERPRISE CREDITS & TECH STACK TRIGGER)
            ===================================================================== */}
        <footer className="mt-2.5 pt-2 border-t border-slate-300/60 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-500 gap-2 shrink-0 pr-12">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-slate-700">
              สำนักงานไปรษณีย์เขต 6 (ปข.6)
            </span>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setTechModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-white/80 hover:bg-white border border-slate-200/80 hover:border-slate-300 text-slate-700 hover:text-slate-900 transition-colors cursor-pointer text-xs font-medium shadow-2xs"
            >
              <Code2 size={12} className="text-slate-500" />
              <span>Code & Craft by Megamind</span>
              <span className="font-mono text-[10px] text-slate-500 bg-slate-100 px-1 rounded">
                10 Modules
              </span>
            </button>
            <span className="font-mono text-[10px] text-slate-400">v1.0.0</span>
          </div>
        </footer>
      </div>

      {/* =========================================================================
          TECH STACK POPUP MODAL (10 MODULES)
          ========================================================================= */}
      {mounted &&
        techModalOpen &&
        createPortal(
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-in fade-in duration-150"
            onClick={() => setTechModalOpen(false)}
          >
            <div
              className="relative w-full max-w-lg bg-white rounded-2xl shadow-2xl border border-slate-200 p-6 animate-in zoom-in-95 duration-150"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between pb-3 mb-4 border-b border-slate-100">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-slate-900 text-white flex items-center justify-center">
                    <Code2 size={16} />
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-900 text-sm">
                      DEVELOPER & TECH STACK
                    </h3>
                    <p className="text-xs text-slate-500">
                      Code & Craft by Megamind • 10 Core Modules
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setTechModalOpen(false)}
                  className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2">
                {TECH_STACK_ITEMS.map((tech) => {
                  const IconComponent = tech.icon;
                  return (
                    <div
                      key={tech.name}
                      className={`flex items-center gap-2 px-2.5 py-2 rounded-xl border text-xs font-medium transition-all ${tech.brandBg} ${tech.brandHover}`}
                    >
                      <div
                        className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 ${tech.iconBg}`}
                      >
                        <IconComponent size={13} strokeWidth={2.2} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-semibold tracking-tight">
                          {tech.name}
                        </p>
                        <p className="text-[10px] opacity-75 truncate">
                          {tech.category}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-400">
                <span>Enterprise Portal Production Stack</span>
                <span className="font-mono">v1.0.0</span>
              </div>
            </div>
          </div>,
          document.body,
        )}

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
                        และติดตามสถานะบันทึกข้อความ/คำสั่งทั้งหมดของสำนักงานไปรษณีย์เขต
                        6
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
                    initialDocuments={currentPublicDocs.documents}
                    initialTotal={currentPublicDocs.pagination.total}
                    initialTotalPages={currentPublicDocs.pagination.totalPages}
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
                <div className="space-y-6">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#dddddd]">
                    <div>
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-xl bg-[#ffd1da]/50 border border-[#ffd1da] text-[#ff385c] flex items-center justify-center shrink-0">
                          <PhoneCall size={18} strokeWidth={1.75} />
                        </div>
                        <h2 className="text-xl sm:text-2xl font-bold text-[#222222]">
                          สมุดโทรศัพท์ภายใน ปข.6 และที่ทำการไปรษณีย์
                        </h2>
                      </div>
                      <p className="text-xs sm:text-sm text-[#6a6a6a] mt-1">
                        ค้นหาหมายเลขติดต่อภายใน เบอร์ตรง
                        และเครือข่ายที่ทำการไปรษณีย์ 9 จังหวัดภาคเหนือตอนล่าง
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-mono px-3 py-1 rounded-full bg-white border border-[#dddddd] text-[#ff385c] font-bold shadow-2xs">
                        {stats.totalContacts || phoneDirectory?.length || 0} หมายเลขติดต่อ
                      </span>
                    </div>
                  </div>

                  <PublicPhoneTable initialData={phoneDirectory} />
                </div>
              )}
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
}
