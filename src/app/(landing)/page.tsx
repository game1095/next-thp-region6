import type { Metadata } from "next";
import LandingNavbar from "@/components/landing/LandingNavbar";
import LandingCanvasShell from "@/components/landing/LandingCanvasShell";
import { type LandingSystemCategory } from "@/components/landing/SystemsManualsSection";
import { type LandingNewsItem } from "@/components/landing/LatestNewsSection";
import CustomizableLandingSections from "@/components/landing/CustomizableLandingSections";
import LandingDeferredWidgets from "@/components/landing/LandingDeferredWidgets";
import { getSystemsAndManuals } from "@/actions/systems";
import { getLatestNews } from "@/actions/news";
import {
  getActiveWelcomePopup,
  type LandingWelcomePopupData,
} from "@/actions/welcome-popup";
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
  let activeWelcomePopup: LandingWelcomePopupData | null = null;

  try {
    const [rawSystems, rawNews, docsResult, filterOpts, welcomePopup] =
      await Promise.all([
        getSystemsAndManuals(),
        getLatestNews(12),
        getPublicDocuments({ page: 1, limit: 10 }),
        getPublicDocumentFilterOptions(),
        getActiveWelcomePopup().catch((err) => {
          console.error("Failed to fetch active welcome popup:", err);
          return null;
        }),
      ]);

    activeWelcomePopup = welcomePopup;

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
    <LandingCanvasShell>
      <LandingNavbar />
      <LandingDeferredWidgets activeWelcomePopup={activeWelcomePopup} />

      <div>
        {/* Sections 4.0–4.4: Customizable Hero, Sections, and Contact/Footer */}
        <CustomizableLandingSections
          systemsCategories={systemsCategories}
          latestNews={latestNews}
          initialPublicDocs={initialPublicDocs}
          docFilterOptions={docFilterOptions}
        />
      </div>
    </LandingCanvasShell>
  );
}
