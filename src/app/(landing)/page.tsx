import React from "react";
import LandingHeader from "@/components/landing/LandingHeader";
import HeroSection from "@/components/landing/HeroSection";
import NewsSection from "@/components/landing/NewsSection";
import SystemsSection from "@/components/landing/SystemsSection";
import MemoSection from "@/components/landing/MemoSection";
import Footer from "@/components/layout/Footer";
import { getLatestNews } from "@/actions/news";
import { getSystemsAndManuals } from "@/actions/systems";
import {
  getPublicDocuments,
  getPublicDocumentFilterOptions,
} from "@/actions/documents";
import { getImageMetadata } from "@/lib/image-utils";

export const metadata = {
  title: "สำนักงานไปรษณีย์เขต 6 | บริษัท ไปรษณีย์ไทย จำกัด",
  description:
    "ศูนย์กลางบริการไปรษณีย์และโลจิสติกส์ 9 จังหวัดภาคเหนือตอนล่าง ติดตามพัสดุ ค้นหาที่ทำการ และระบบงานสารบรรณ ปข.6",
};

export const revalidate = 60;

/**
 * Thailand Post Region 6 Landing Page:
 * - Symmetrical 3-Column Translucent Adaptive Navbar (LandingHeader)
 * - Upper-Sky Kinetic Hero Stage (HeroSection)
 * - Public Relations News Section (NewsSection) conforming strictly to news.md
 * - Public Memorandum Section (MemoSection):
 *   - TanStack Query + TanStack Table
 *   - Strict filter: published only & no destination specified
 *   - Light Theme color styling adhering strictly to news.md
 * - Footer (Footer)
 */
export default async function HomePage() {
  let liveNews: any[] = [];
  let systemsCategories: any[] = [];
  let publicDocsResult = {
    documents: [] as any[],
    pagination: { page: 1, limit: 10, total: 0, totalPages: 1 },
  };
  let filterOptions = {
    departments: [] as any[],
    docTypes: [] as any[],
  };

  try {
    const [newsData, systemsData, docsData, optionsData] = await Promise.all([
      getLatestNews(30),
      getSystemsAndManuals(),
      getPublicDocuments({ page: 1, limit: 10 }),
      getPublicDocumentFilterOptions(),
    ]);
    liveNews = newsData;
    systemsCategories = systemsData || [];
    publicDocsResult = docsData;
    filterOptions = optionsData;
  } catch (err) {
    console.error("Error loading landing page data:", err);
  }

  // Serialize Date objects safely across RSC boundary
  const serializedSystems = systemsCategories.map((cat: any) => ({
    ...cat,
    created_at: cat.created_at ? cat.created_at.toISOString() : null,
    systems_manuals: (cat.systems_manuals || []).map((sys: any) => ({
      ...sys,
      created_at: sys.created_at ? sys.created_at.toISOString() : null,
    })),
  }));

  // Serialize Date objects safely across RSC boundary and calculate image orientation
  const serializedNews = liveNews.map((item) => {
    // 1. Resolve exact designated cover image URL
    const coverUrl =
      item.cover_image_url ||
      (item.news_images && item.news_images.length > 0
        ? (item.news_images.find((img: any) => img.is_cover)?.image_url || item.news_images[0].image_url)
        : null);

    const meta = getImageMetadata(coverUrl);

    // 2. Reorder news_images so designated cover is ALWAYS at index 0
    let sortedImages = item.news_images ? [...item.news_images] : [];
    if (sortedImages.length > 0 && coverUrl) {
      const idx = sortedImages.findIndex(
        (img: any) => img.image_url === coverUrl || img.is_cover
      );
      if (idx > 0) {
        const [coverObj] = sortedImages.splice(idx, 1);
        sortedImages.unshift(coverObj);
      } else if (idx === -1) {
        sortedImages.unshift({
          image_url: coverUrl,
          file_name: "cover.jpg",
          is_cover: true,
          display_order: 0,
        });
      }
    }

    return {
      ...item,
      cover_image_url: coverUrl,
      created_at: item.created_at ? item.created_at.toISOString() : null,
      is_portrait: meta ? meta.isPortrait : false,
      aspect_ratio: meta ? meta.aspectRatio : 1.33,
      news_images: sortedImages.map((img: any) => {
        const imgMeta = getImageMetadata(img.image_url);
        return {
          ...img,
          created_at: img.created_at ? img.created_at.toISOString() : null,
          is_portrait: imgMeta ? imgMeta.isPortrait : false,
          aspect_ratio: imgMeta ? imgMeta.aspectRatio : 1.33,
        };
      }),
    };
  });

  return (
    <div className="min-h-screen bg-slate-50/30 text-[#222222] flex flex-col font-sans selection:bg-[#da291c]/10 selection:text-[#da291c]">
      {/* Translucent Fixed Top Navigation */}
      <LandingHeader />

      {/* Main Content Area */}
      <main className="w-full flex-1 flex flex-col">
        {/* Upper-Sky Kinetic Hero Section */}
        <HeroSection />

        {/* =========================================================================
            Modern Web Portal Showcase Area:
            - Dot Grid Pattern Texture
            - Left Flank Ambient Red Glow (Identity)
            - Right Flank Ambient Blue Glow (Spatial Balance & Horizon)
            ========================================================================= */}
        <div className="relative w-full overflow-hidden">
          {/* 1. Subtle Modern Dot Grid Pattern Layer */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 [background-image:radial-gradient(rgba(148,163,184,0.32)_1.25px,transparent_1.25px)] [background-size:24px_24px] opacity-75"
          />

          {/* 2. Left Flank Ambient Red Glows (Thailand Post Brand Identity) */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -left-48 top-16 w-[560px] h-[560px] rounded-full bg-gradient-to-tr from-red-600/15 via-red-500/8 to-transparent blur-[130px]"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -left-40 top-[52%] w-[500px] h-[500px] rounded-full bg-gradient-to-tr from-red-600/12 via-rose-500/6 to-transparent blur-[130px]"
          />

          {/* 3. Right Flank Ambient Blue Glows (Cyber Sky Spatial Balance) */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-48 top-32 w-[580px] h-[580px] rounded-full bg-gradient-to-bl from-sky-500/15 via-blue-500/8 to-transparent blur-[140px]"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-40 top-[60%] w-[520px] h-[520px] rounded-full bg-gradient-to-bl from-blue-600/12 via-cyan-500/6 to-transparent blur-[130px]"
          />

          {/* Content Sections Container */}
          <div className="relative z-10 w-full flex flex-col">
            {/* Public Relations News Section (ข่าวประชาสัมพันธ์) */}
            <div id="content-start" className="relative scroll-mt-[76px] w-full">
              <NewsSection initialNews={serializedNews} />
            </div>

            {/* Public Memorandum & Documents Section (บันทึกข้อความและคำสั่งการ) */}
            <div id="memo-anchor" className="relative scroll-mt-[76px] w-full">
              <MemoSection
                initialDocuments={publicDocsResult.documents}
                initialTotal={publicDocsResult.pagination.total}
                initialTotalPages={publicDocsResult.pagination.totalPages}
                departments={filterOptions.departments}
                docTypes={filterOptions.docTypes}
              />
            </div>

            {/* Systems & Manuals Section (ระบบงานและคู่มือการปฏิบัติงาน) */}
            <div id="systems-manuals" className="relative scroll-mt-[76px] w-full">
              <SystemsSection initialCategories={serializedSystems} />
            </div>
          </div>
        </div>
      </main>

      {/* Landing Footer */}
      <Footer />
    </div>
  );
}
