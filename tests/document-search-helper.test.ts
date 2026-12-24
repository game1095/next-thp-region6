import test from "node:test";
import assert from "node:assert/strict";
import {
  buildDocumentKeywordSearch,
  bumpDocumentSearchCacheVersion,
  getCachedDocumentSearch,
  runWithDocumentSearchSingleflight,
  scoreDocumentRowRelevance,
  setCachedDocumentSearch,
} from "../src/lib/document-search-helper";
import { bumpPdfSearchCacheVersion } from "../src/lib/pdf-search-cache";

test("buildDocumentKeywordSearch detects direct Region 6 doc numbers cleanly", () => {
  const res = buildDocumentKeywordSearch({ rawKeyword: "ปข.6(กง.)9/2569" });
  assert.equal(res.isDirectDocNo, true);
  assert.equal(res.synonyms.length, 0);
  const orBranches = res.whereClause.OR as Array<Record<string, unknown>>;
  assert.equal(orBranches.length, 2);
});

test("buildDocumentKeywordSearch builds multi-word AND + synonym + filename + PDF ID branches", () => {
  const res = buildDocumentKeywordSearch({
    rawKeyword: "อบรม OMS",
    pdfDocIds: [12, 34],
  });
  assert.equal(res.isDirectDocNo, false);
  assert.ok(res.synonyms.some((s) => s.toLowerCase().includes("fuze")));

  const json = JSON.stringify(res.whereClause);
  assert.ok(json.includes('"AND"')); // Multi-word AND match
  assert.ok(json.includes('"file_name"')); // Attachment filename match
  assert.ok(json.includes('"code"')); // Department code match
  assert.ok(json.includes("12") && json.includes("34")); // PDF doc IDs merged
});

test("scoreDocumentRowRelevance prioritizes exact doc_no and title above body and PDF-only matches", () => {
  const exactDocNo = scoreDocumentRowRelevance({
    docNo: "ปข.6(กง.)9/2569",
    title: "บันทึกทั่วไป",
    query: "ปข.6(กง.)9/2569",
    keywords: ["ปข", "6", "กง", "9", "2569"],
    synonyms: [],
  });
  const titleMatch = scoreDocumentRowRelevance({
    docNo: "ปข.6(กง.)10/2569",
    title: "อบรมโครงการ Monomax",
    query: "Monomax",
    keywords: ["monomax"],
    synonyms: [],
  });
  const fileMatch = scoreDocumentRowRelevance({
    docNo: "ปข.6(กง.)11/2569",
    title: "แจ้งเวียนทั่วไป",
    fileNames: ["ขั้นตอน_Monomax.pdf"],
    query: "Monomax",
    keywords: ["monomax"],
    synonyms: [],
  });
  const pdfOnly = scoreDocumentRowRelevance({
    docNo: "ปข.6(กง.)12/2569",
    title: "แจ้งเวียนทั่วไป",
    hasPdfMatch: true,
    query: "Monomax",
    keywords: ["monomax"],
    synonyms: [],
  });

  assert.ok(exactDocNo > titleMatch);
  assert.ok(titleMatch > fileMatch);
  assert.ok(fileMatch > pdfOnly);
  assert.ok(pdfOnly > 0);
});

test("document search cache invalidates on both document mutations and PDF index updates", () => {
  bumpDocumentSearchCacheVersion();
  setCachedDocumentSearch("docs:test:1", { total: 5 }, 30_000);
  assert.deepEqual(getCachedDocumentSearch("docs:test:1"), { total: 5 });

  // Invalidated by document mutation
  bumpDocumentSearchCacheVersion();
  assert.equal(getCachedDocumentSearch("docs:test:1"), null);

  // Invalidated by PDF re-index
  setCachedDocumentSearch("docs:test:2", { total: 8 }, 30_000);
  assert.deepEqual(getCachedDocumentSearch("docs:test:2"), { total: 8 });
  bumpPdfSearchCacheVersion();
  assert.equal(getCachedDocumentSearch("docs:test:2"), null);
});

test("runWithDocumentSearchSingleflight coalesces concurrent identical queries into 1 execution", async () => {
  let runs = 0;
  const loader = async () => {
    runs += 1;
    await new Promise((r) => setTimeout(r, 20));
    return { ok: true, runs };
  };

  const [a, b, c] = await Promise.all([
    runWithDocumentSearchSingleflight("sf:key", loader),
    runWithDocumentSearchSingleflight("sf:key", loader),
    runWithDocumentSearchSingleflight("sf:key", loader),
  ]);

  assert.equal(runs, 1);
  assert.deepEqual(a, b);
  assert.deepEqual(b, c);
});

