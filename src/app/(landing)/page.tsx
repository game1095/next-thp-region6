import type { Metadata } from "next";
import HeroBentoSection from "@/components/landing/HeroBentoSection";
import NewsBentoCard from "@/components/landing/NewsBentoCard";
import DivisionsBentoCard from "@/components/landing/DivisionsBentoCard";
import ExecutiveBentoCard from "@/components/landing/ExecutiveBentoCard";
import ESarabanBentoCard from "@/components/landing/ESarabanBentoCard";
import PhoneDirectoryBentoCard from "@/components/landing/PhoneDirectoryBentoCard";
import LandingFooter from "@/components/landing/LandingFooter";
import type { LandingNewsItem } from "@/components/landing/LatestNewsSection";
import type {
  LandingDepartmentOption,
  LandingSystemCategory,
} from "@/components/landing/SystemsManualsSection";
import type { OfficeContactItem } from "@/actions/contacts";
import {
  getLandingContactsStrict,
  getLandingNewsStrict,
  getLandingSarabanData,
  getLandingSystemsStrict,
  type LandingSarabanSummary,
} from "@/actions/landing";

export const metadata: Metadata = {
  title: "สำนักงานไปรษณีย์ เขต 6 (ปข.6) | Information Logistics Portal",
  description:
    "พอร์ทัลสารสนเทศ สำนักงานไปรษณีย์ เขต 6 ศูนย์รวมข่าวประชาสัมพันธ์ คลังระบบงาน 7 ส่วนงาน สารบรรณ ปข.6 และหมายเลขโทรศัพท์ที่ทำการ",
};

export const revalidate = 60;

/**
 * Thailand Post Region 6 Landing Page
 * Design System: THP Region 6 Pastel Bento v2.0 (Bulletproof Edition — landing.md)
 *
 * Responsive 12-Column Bento Grid Architecture:
 * - Container: max-w-[1360px], padding 12px (Mobile) / 24px (Tablet & Desktop)
 * - Grid Gap: Mobile 14px | Tablet 16px | Desktop (>= 1200px) 20px
 * - Row 1 (Hero): 12 cols full width
 * - Row 2 (Main): Desktop News(6) • Divisions(3) • Executive(3)
 *                 Tablet  News(12), Divisions(6) • Executive(6)
 *                 Mobile  12 cols stacked
 * - Row 3 (Ops):  Desktop E-Saraban(8) • Phone Dir(4)
 *                 Tablet  E-Saraban(12), Phone Dir(12, 2-col inner grid)
 *                 Mobile  12 cols stacked
 *
 * Partial Failure Isolation (landing.md §4.6):
 * Each module fetches independently via Promise.allSettled so an error in one
 * section only degrades that Bento card (with retry button) while all others stay live.
 */
export default async function HomePage() {
  const [newsResult, systemsResult, sarabanResult, contactsResult] =
    await Promise.allSettled([
      getLandingNewsStrict(12),
      getLandingSystemsStrict(),
      getLandingSarabanData(40),
      getLandingContactsStrict(),
    ]);

  let initialNews: LandingNewsItem[] = [];
  let newsError = false;
  if (newsResult.status === "fulfilled") {
    initialNews = newsResult.value;
  } else {
    newsError = true;
    console.error("Landing news fetch failed:", newsResult.reason);
  }

  let initialCategories: LandingSystemCategory[] = [];
  let initialDepartments: LandingDepartmentOption[] = [];
  let systemsError = false;
  if (systemsResult.status === "fulfilled") {
    initialCategories = systemsResult.value.categories;
    initialDepartments = systemsResult.value.departments;
  } else {
    systemsError = true;
    console.error("Landing systems fetch failed:", systemsResult.reason);
  }

  let initialSaraban: LandingSarabanSummary = {
    documents: [],
    counts: { all: 0, most_urgent: 0, urgent: 0, normal: 0 },
    totalActiveLocalPos: 86,
  };
  let sarabanError = false;
  if (sarabanResult.status === "fulfilled") {
    initialSaraban = sarabanResult.value;
  } else {
    sarabanError = true;
    console.error("Landing E-Saraban fetch failed:", sarabanResult.reason);
  }

  let initialContacts: OfficeContactItem[] = [];
  let contactsError = false;
  if (contactsResult.status === "fulfilled") {
    initialContacts = contactsResult.value;
  } else {
    contactsError = true;
    console.error("Landing contacts fetch failed:", contactsResult.reason);
  }

  return (
    <main className="thp-pastel-bento min-h-screen w-full overflow-x-clip">
      <div className="bento-container">
        <div className="bento-grid">
          {/* Row 1: Full-Width Hero Bento Card (12 cols) */}
          <HeroBentoSection
            provinceCount={9}
            postOfficeCount={initialSaraban.totalActiveLocalPos || 86}
          />

          {/* Row 2: Main Content — News (6) • Divisions (3) • Executive (3) */}
          <NewsBentoCard
            initialNews={initialNews}
            initialError={newsError}
          />
          <DivisionsBentoCard
            initialCategories={initialCategories}
            initialDepartments={initialDepartments}
            initialError={systemsError}
          />
          <ExecutiveBentoCard />

          {/* Row 3: Operations — E-Saraban (8) • Phone Directory (4) */}
          <ESarabanBentoCard
            initialData={initialSaraban}
            initialError={sarabanError}
          />
          <PhoneDirectoryBentoCard
            initialContacts={initialContacts}
            initialError={contactsError}
          />

          {/* Row 4: Footer Bento Card (12 cols) */}
          <LandingFooter />
        </div>
      </div>
    </main>
  );
}
