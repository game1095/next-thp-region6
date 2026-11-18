import React from "react";
import BentoPortal from "@/components/landing/BentoPortal";
import { getLatestNews } from "@/actions/news";
import { getSystemsAndManuals } from "@/actions/systems";
import {
  getPublicDocuments,
  getPublicDocumentFilterOptions,
} from "@/actions/documents";
import {
  getLandingStats,
  getPublicPhoneDirectory,
  type PhoneDirectoryItem,
} from "@/actions/landing";
import { getImageMetadata } from "@/lib/image-utils";

export const metadata = {
  title: "สำนักงานไปรษณีย์เขต 6 | บริษัท ไปรษณีย์ไทย จำกัด (THP Region 6 Bento Portal)",
  description:
    "ระบบการออกแบบพอร์ทัลสำนักงานไปรษณีย์เขต 6 เครือข่ายบริการ 9 จังหวัดภาคเหนือตอนล่าง ระบบสารบรรณ ข่าวประชาสัมพันธ์ ระบบงาน และคู่มือปฏิบัติงาน ปข.6",
};

export const revalidate = 60;

/**
 * Thailand Post Region 6 Bento Portal (landing.md):
 * - PaperFlow Bento Grid Layout × Airbnb Palette (#ff385c Rausch)
 * - Pure White (#ffffff) Bento cards inside Framed Container (#f4f3ef)
 * - 4 Columns × 3 Rows mapping for all 6 core sections
 * - Interactive Drill-Down to Full Workspace Views (Unified Modal Navigation)
 * - Live real-time database connection (Zero mock data)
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
  let stats = {
    totalDocs: 0,
    totalDirectives: 0,
    totalUrgent: 0,
    departmentStats: [] as any[],
    totalSystems: 0,
    totalManuals: 0,
    totalNews: 0,
    totalLocalPos: 86,
    totalContacts: 0,
  };
  let phoneDirectory: PhoneDirectoryItem[] = [];

  try {
    const [newsData, systemsData, docsData, optionsData, statsData, phoneData] =
      await Promise.all([
        getLatestNews(100),
        getSystemsAndManuals(),
        getPublicDocuments({ page: 1, limit: 10 }),
        getPublicDocumentFilterOptions(),
        getLandingStats(),
        getPublicPhoneDirectory(),
      ]);
    liveNews = newsData || [];
    systemsCategories = systemsData || [];
    publicDocsResult = docsData || {
      documents: [],
      pagination: { page: 1, limit: 10, total: 0, totalPages: 1 },
    };
    filterOptions = optionsData || { departments: [], docTypes: [] };
    stats = statsData || {
      totalDocs: 0,
      totalDirectives: 0,
      totalUrgent: 0,
      departmentStats: [],
      totalSystems: 0,
      totalManuals: 0,
      totalNews: 0,
      totalLocalPos: 86,
      totalContacts: 0,
    };
    phoneDirectory = phoneData || [];
  } catch (err) {
    console.error("Error loading landing page data:", err);
  }

  // Serialize Date objects safely across RSC boundary and calculate image orientation
  const serializedNews = liveNews.map((item) => {
    const coverUrl =
      item.cover_image_url ||
      (item.news_images && item.news_images.length > 0
        ? item.news_images.find((img: any) => img.is_cover)?.image_url ||
          item.news_images[0].image_url
        : null);

    const meta = getImageMetadata(coverUrl);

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

  const serializedSystems = systemsCategories.map((cat: any) => ({
    ...cat,
    created_at: cat.created_at ? cat.created_at.toISOString() : null,
    systems_manuals: (cat.systems_manuals || []).map((sys: any) => ({
      ...sys,
      created_at: sys.created_at ? sys.created_at.toISOString() : null,
    })),
  }));

  // Ensure department stats cover all active departments with real counts
  const finalDepartmentStats =
    stats.departmentStats && stats.departmentStats.length > 0
      ? stats.departmentStats
      : filterOptions.departments.map((d: any) => ({
          id: d.id,
          code: d.code,
          name: d.name,
          count: 0,
        }));

  const finalStats = {
    ...stats,
    totalDocs: Math.max(stats.totalDocs, publicDocsResult.pagination.total),
    totalNews: Math.max(stats.totalNews, serializedNews.length),
    totalSystems: Math.max(
      stats.totalSystems,
      serializedSystems.reduce(
        (acc: number, c: any) =>
          acc + (c.systems_manuals?.filter((s: any) => s.link_url)?.length || 0),
        0
      )
    ),
    totalManuals: Math.max(
      stats.totalManuals,
      serializedSystems.reduce(
        (acc: number, c: any) =>
          acc +
          (c.systems_manuals?.filter((s: any) => s.manual_file_url)?.length || 0),
        0
      )
    ),
    departmentStats: finalDepartmentStats,
    totalContacts: Math.max(stats.totalContacts || 0, phoneDirectory.length),
  };

  return (
    <BentoPortal
      liveNews={serializedNews}
      systemsCategories={serializedSystems}
      publicDocsResult={publicDocsResult}
      filterOptions={filterOptions}
      stats={finalStats}
      initialPhoneDirectory={phoneDirectory}
    />
  );
}
