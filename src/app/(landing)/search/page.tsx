import type { Metadata } from "next";
import LandingCanvasShell from "@/components/landing/LandingCanvasShell";
import SearchResultsClient from "@/components/landing/SearchResultsClient";
import {
  parsePortalSearchTab,
  runPortalSearch,
} from "@/lib/portal-search";

export const dynamic = "force-dynamic";

interface SearchPageProps {
  searchParams: Promise<{
    q?: string | string[];
    tab?: string | string[];
  }>;
}

function getSingleParam(val?: string | string[]): string {
  if (Array.isArray(val)) return val[0] ?? "";
  return val ?? "";
}

export async function generateMetadata({
  searchParams,
}: SearchPageProps): Promise<Metadata> {
  const params = await searchParams;
  const query = getSingleParam(params.q).trim();
  return {
    title: query
      ? `${query} — ค้นหา | สำนักงานไปรษณีย์เขต 6`
      : "ค้นหาข้อมูล | สำนักงานไปรษณีย์เขต 6",
    description:
      "ค้นหาระบบงาน คู่มือปฏิบัติงาน หนังสือเวียน ข่าวสาร และเนื้อหาในไฟล์ PDF (OCR) สำนักงานไปรษณีย์เขต 6",
  };
}

export default async function PortalSearchPage({
  searchParams,
}: SearchPageProps) {
  const params = await searchParams;
  const query = getSingleParam(params.q).trim();
  const initialTab = parsePortalSearchTab(getSingleParam(params.tab));

  const data = await runPortalSearch(query);

  return (
    <LandingCanvasShell>
      <SearchResultsClient
        key={`${data.query}::${initialTab}`}
        data={data}
        initialTab={initialTab}
      />
    </LandingCanvasShell>
  );
}
