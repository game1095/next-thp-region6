import type { Metadata } from "next";
import LandingNavbar from "@/components/landing/LandingNavbar";
import HeroSection from "@/components/landing/HeroSection";
import SystemsManualsSection, {
  type LandingSystemCategory,
} from "@/components/landing/SystemsManualsSection";
import LatestNewsSection, {
  type LandingNewsItem,
} from "@/components/landing/LatestNewsSection";
import PublicDocumentsSection from "@/components/landing/PublicDocumentsSection";
import LandingFooter from "@/components/landing/LandingFooter";
import PresidentWelcomePopup from "@/components/landing/PresidentWelcomePopup";
import HorHookCreditBadge from "@/components/landing/HorHookCreditBadge";
import { getSystemsAndManuals } from "@/actions/systems";
import { getLatestNews } from "@/actions/news";
import {
  getPublicDocuments,
  getPublicDocumentFilterOptions,
  type PublicDocumentsQueryResult,
} from "@/actions/documents";

export const metadata: Metadata = {
  title: "สำนักงานไปรษณีย์เขต 6 | บริษัท ไปรษณีย์ไทย จำกัด",
  description:
    "พอร์ทัลดิจิทัล สำนักงานไปรษณีย์เขต 6 ศูนย์รวมระบบงาน คู่มือปฏิบัติงาน ข่าวสาร และระบบสารบรรณ",
};

export const revalidate = 60;

/**
 * Thailand Post Region 6 Landing Page — Tactile Pop & Friendly Postal (landing.md V3.1)
 * 0. Floating Tactile Navbar + Phone Directory Modal
 * 1. Playful Postcard & Stamp Hero Section (Universal Search + Polaroid Building Frame)
 * 2. Systems & Manuals (Sticker & Toybox Launcher + Sticky Note Favorites)
 * 3. Latest News (Postal Stamp Asymmetric Gallery)
 * 4. Public & Circular Documents (Express Parcel Feed — TanStack Query v5 + TanStack Table v9)
 * 5. Playful Air Mail Card Footer
 */
function PostalSectionDivider({
  index,
  label,
  dotColor,
}: {
  index: string;
  label: string;
  dotColor: string;
}) {
  return (
    <div
      aria-hidden="true"
      className="mx-auto flex w-full max-w-6xl items-center gap-3 px-3 py-5 sm:gap-4 sm:px-6 sm:py-9"
    >
      <div className="h-0 flex-1 border-t border-[#18181B]/15" />
      <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border-2 border-[#18181B] bg-white px-3 py-1 font-mono text-[10px] font-bold tracking-wider text-[#18181B] shadow-[2px_2px_0px_#18181B] sm:gap-2 sm:px-3.5 sm:text-[11px]">
        <span
          className="h-2 w-2 rounded-full border border-[#18181B]"
          style={{ backgroundColor: dotColor }}
        />
        <span>{index}</span>
        <span className="text-neutral-400">•</span>
        <span>{label}</span>
      </span>
      <div className="h-0 flex-1 border-t border-[#18181B]/15" />
    </div>
  );
}

export default async function HomePage() {
  let systemsCategories: LandingSystemCategory[] = [];
  let latestNews: LandingNewsItem[] = [];
  let initialPublicDocs: PublicDocumentsQueryResult = {
    documents: [],
    pagination: { page: 1, limit: 10, total: 0, totalPages: 1 },
    totalActiveLocalPos: 0,
  };
  let docFilterOptions: {
    departments: { id: number; code: string; name: string }[];
    docTypes: { id: number; name: string }[];
  } = {
    departments: [],
    docTypes: [],
  };

  try {
    const [rawSystems, rawNews, docsResult, filterOpts] = await Promise.all([
      getSystemsAndManuals(),
      getLatestNews(12),
      getPublicDocuments({ page: 1, limit: 10 }),
      getPublicDocumentFilterOptions(),
    ]);

    systemsCategories = (rawSystems || []).map((cat) => ({
      id: cat.id,
      name: cat.name,
      display_order: cat.display_order,
      departments: cat.departments
        ? {
            id: cat.departments.id,
            code: cat.departments.code,
            name: cat.departments.name,
          }
        : null,
      systems_manuals: (cat.systems_manuals || []).map((item) => ({
        id: item.id,
        title: item.title,
        link_url: item.link_url,
        manual_file_url: item.manual_file_url,
        created_at: item.created_at ? item.created_at.toISOString() : null,
      })),
    }));

    latestNews = (rawNews || []).map((item) => ({
      id: item.id,
      title: item.title,
      content: item.content,
      cover_image_url: item.cover_image_url,
      created_at: item.created_at ? item.created_at.toISOString() : null,
      departments: item.departments
        ? {
            id: item.departments.id,
            code: item.departments.code,
            name: item.departments.name,
          }
        : null,
      users: item.users
        ? {
            id: item.users.id,
            full_name: item.users.full_name,
          }
        : null,
      news_images: (item.news_images || []).map((img) => ({
        id: img.id,
        image_url: img.image_url,
        file_name: img.file_name,
        caption: img.caption,
        display_order: img.display_order,
        is_cover: img.is_cover,
      })),
    }));

    if (docsResult) {
      initialPublicDocs = docsResult;
    }
    if (filterOpts) {
      docFilterOptions = filterOpts;
    }
  } catch (error) {
    console.error("Failed to fetch landing page data:", error);
  }

  return (
    <main className="landing-tactile-canvas min-h-screen w-full overflow-x-clip">
      <LandingNavbar />
      <PresidentWelcomePopup />
      <HorHookCreditBadge />

      <div>
        {/* Section 4.0: Playful Postcard & Stamp Hero */}
        <HeroSection systemsCategories={systemsCategories} />

        <PostalSectionDivider
          index="01"
          label="SYSTEMS & MANUALS"
          dotColor="#FFD43B"
        />

        {/* Section 4.1: Systems & Manuals — Cohesive Toybox Launcher */}
        <SystemsManualsSection
          categories={systemsCategories}
          departments={docFilterOptions.departments}
        />

        <PostalSectionDivider
          index="02"
          label="NEWS & UPDATES"
          dotColor="#FF3B30"
        />

        {/* Section 4.2: Latest News — Postal Stamp Gallery */}
        <LatestNewsSection news={latestNews} />

        <PostalSectionDivider index="03" label="DOCUMENTS" dotColor="#34D399" />

        {/* Section 4.3: Public Documents — Tactile Data Table */}
        <PublicDocumentsSection
          initialData={initialPublicDocs}
          filterOptions={docFilterOptions}
        />

        <PostalSectionDivider
          index="04"
          label="CONTACT & PORTAL"
          dotColor="#38BDF8"
        />

        {/* Section 4.4: Playful Air Mail Card Footer */}
        <LandingFooter />
      </div>
    </main>
  );
}
