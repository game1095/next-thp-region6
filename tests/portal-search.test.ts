import test from "node:test";
import assert from "node:assert/strict";
import {
  buildExcerptSnippet,
  groupPdfHitsByEntity,
  isDirectDocNoQuery,
  parsePortalSearchTab,
  scoreTextRelevance,
} from "../src/lib/portal-search";
import type { SmartPdfSearchHit } from "../src/actions/pdf-search";

test("isDirectDocNoQuery detects Region 6 document numbers cleanly", () => {
  assert.equal(isDirectDocNoQuery("ปข.6(กง.)9/2569"), true);
  assert.equal(isDirectDocNoQuery("  ปข. 6(รป.)12/2569 "), true);
  assert.equal(isDirectDocNoQuery("touch point"), false);
  assert.equal(isDirectDocNoQuery("EMS"), false);
});

test("groupPdfHitsByEntity merges multi-page hits and deduplicates file+page cleanly", () => {
  const sampleHits: SmartPdfSearchHit[] = [
    {
      chunkId: 1,
      sourceType: "system_manual",
      sourceId: 10,
      documentId: null,
      systemManualId: 10,
      title: "handbook",
      docNo: null,
      fileName: "handbook.pdf",
      fileUrl: "/api/files/manuals/handbook.pdf",
      pageNumber: 5,
      snippet: "...Touch Point หน้า 5...",
      matchedTerms: ["touch point"],
      departmentCode: "กง.",
      departmentName: "ส่วนการเงินและบัญชี",
      categoryName: "กง.",
      usedOcr: true,
      score: 0.92,
      matchType: "hybrid",
    },
    {
      chunkId: 2,
      sourceType: "system_manual",
      sourceId: 10,
      documentId: null,
      systemManualId: 10,
      title: "handbook",
      docNo: null,
      fileName: "handbook.pdf",
      fileUrl: "/api/files/manuals/handbook.pdf",
      pageNumber: 1,
      snippet: "...Touch Point หน้า 1...",
      matchedTerms: ["touch point"],
      departmentCode: "กง.",
      departmentName: "ส่วนการเงินและบัญชี",
      categoryName: "กง.",
      usedOcr: false,
      score: 0.78,
      matchType: "fts",
    },
    // Duplicate file+page hit should be deduplicated in dedupedHits
    {
      chunkId: 3,
      sourceType: "system_manual",
      sourceId: 10,
      documentId: null,
      systemManualId: 10,
      title: "handbook",
      docNo: null,
      fileName: "handbook.pdf",
      fileUrl: "/api/files/manuals/handbook.pdf",
      pageNumber: 5,
      snippet: "...Touch Point หน้า 5 chunk 2...",
      matchedTerms: ["touch point"],
      departmentCode: "กง.",
      departmentName: "ส่วนการเงินและบัญชี",
      categoryName: "กง.",
      usedOcr: true,
      score: 0.61,
      matchType: "fts",
    },
    {
      chunkId: 4,
      sourceType: "document_file",
      sourceId: 20,
      documentId: 20,
      systemManualId: null,
      title: "แจ้งเวียนระบบ Fuze Post",
      docNo: "ปข.6(กง.)6/2569",
      fileName: "fuze.pdf",
      fileUrl: "/api/files/documents/fuze.pdf",
      pageNumber: 2,
      snippet: "...ระบบ Fuze Post (OMS)...",
      matchedTerms: ["fuze"],
      departmentCode: "กง.",
      departmentName: "ส่วนการเงินและบัญชี",
      categoryName: null,
      usedOcr: true,
      score: 0.88,
      matchType: "hybrid",
    },
  ];

  const { docPdfMatchMap, manualPdfMatchMap, dedupedHits } =
    groupPdfHitsByEntity(sampleHits);

  assert.equal(dedupedHits.length, 3);
  assert.equal(manualPdfMatchMap.size, 1);
  assert.equal(docPdfMatchMap.size, 1);

  const manualMatch = manualPdfMatchMap.get(10)!;
  assert.equal(manualMatch.pageNumber, 5); // Keeps highest-ranked hit as primary page
  assert.deepEqual(manualMatch.matchedPages, [1, 5]); // Sorted unique pages
  assert.equal(manualMatch.usedOcr, true);

  const docMatch = docPdfMatchMap.get(20)!;
  assert.equal(docMatch.pageNumber, 2);
  assert.deepEqual(docMatch.matchedPages, [2]);
});

test("scoreTextRelevance ranks exact docNo/title matches above body & synonym matches", () => {
  const exactTitle = scoreTextRelevance({
    title: "Fuze Post",
    query: "Fuze Post",
    keywords: ["fuze", "post"],
    synonyms: ["oms"],
  });
  const synonymTitle = scoreTextRelevance({
    title: "คู่มือใช้งานระบบ OMS",
    query: "Fuze Post",
    keywords: ["fuze", "post"],
    synonyms: ["oms"],
  });
  const pdfOnly = scoreTextRelevance({
    title: "หนังสือเวียนทั่วไป",
    query: "Fuze Post",
    keywords: ["fuze", "post"],
    synonyms: ["oms"],
    hasPdfMatch: true,
  });

  assert.ok(exactTitle > synonymTitle);
  assert.ok(synonymTitle > pdfOnly);
  assert.ok(pdfOnly > 0);
});

test("buildExcerptSnippet centers around matched term and parsePortalSearchTab handles invalid values", () => {
  const longText = `${"ก".repeat(120)} ระบบจัดการบัญชี Fuze Post สำหรับที่ทำการไปรษณีย์เขต 6 ${"ข".repeat(120)}`;
  const snippet = buildExcerptSnippet(longText, "Fuze Post", ["fuze", "post"]);
  assert.ok(snippet.includes("Fuze Post"));
  assert.ok(snippet.startsWith("..."));

  assert.equal(parsePortalSearchTab("pdfs"), "pdfs");
  assert.equal(parsePortalSearchTab("SYSTEMS"), "systems");
  assert.equal(parsePortalSearchTab("invalid-tab"), "all");
});

