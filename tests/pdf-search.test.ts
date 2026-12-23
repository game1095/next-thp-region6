import assert from "node:assert/strict";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import {
  buildHighlightedSnippet,
  buildSearchTokensString,
  chunkPageText,
  cleanOcrDisplayText,
  countMeaningfulChars,
  detectGarbledPdfText,
  expandThaiPostSynonyms,
  extractQueryKeywords,
  normalizePdfText,
  repairThaiOcrSpacing,
} from "../src/lib/thai-text";
import {
  computeLocalThaiEmbedding,
  cosineSimilarity,
  LOCAL_EMBEDDING_DIM,
  toPgVectorLiteral,
} from "../src/lib/pdf-embeddings";
import { sanitizePdfSearchSettings } from "../src/lib/pdf-search-config";
import { extractPdfPagesWithOcr } from "../src/lib/pdf-indexer";

async function runTests() {
  let passed = 0;

  // 1. Thai PDF tone-mark & zero-width normalization
  {
    const raw = "การ\u200Bเบิกจ่า ย  ค่า \u0E48เบี้ยเลี้ยง\r\n\r\n\r\nหน้า  1";
    const norm = normalizePdfText(raw);
    assert.ok(!norm.includes("\u200B"), "Zero-width chars should be stripped");
    assert.ok(!norm.includes("\r"), "CR should be normalized to LF");
    assert.ok(!norm.includes(" \u0E48"), "Detached Thai tone mark should rejoin");
    passed++;
  }

  // 2. Thai word segmentation & natural-language question keyword extraction
  {
    const keywords = extractQueryKeywords(
      "วิธีเบิกค่าเบี้ยเลี้ยงเดินทางต้องใช้เอกสารอะไรครับ"
    );
    assert.ok(keywords.includes("เบิก"), `Expected 'เบิก' in ${keywords.join(",")}`);
    assert.ok(
      keywords.includes("เบี้ย") && keywords.includes("เลี้ยง"),
      `Expected Thai segments 'เบี้ย' & 'เลี้ยง' in ${keywords.join(",")}`
    );
    assert.ok(
      keywords.includes("เอกสาร"),
      `Expected 'เอกสาร' in ${keywords.join(",")}`
    );
    assert.ok(!keywords.includes("ครับ"), "Stopword 'ครับ' should be removed");
    assert.ok(!keywords.includes("อะไร"), "Stopword 'อะไร' should be removed");
    passed++;
  }

  // 3. Document number preservation in search_tokens
  {
    const tokens = buildSearchTokensString(
      "บันทึกข้อความ ปข.6(กง.)12/2569 เรื่องการเบิกจ่ายค่าเบี้ยเลี้ยง"
    );
    assert.ok(tokens.includes("ปข.6(กง.)12/2569"));
    assert.ok(tokens.includes("เบี้ย") && tokens.includes("เลี้ยง"));
    passed++;
  }

  // 4. Chunking long page with overlap
  {
    const longPage = Array.from(
      { length: 40 },
      (_, i) => `ข้อที่ ${i + 1} ขั้นตอนการรับฝากพัสดุไปรษณีย์ลงทะเบียนในเขต 6`
    ).join("\n");
    const chunks = chunkPageText(longPage, 400, 80);
    assert.ok(chunks.length >= 3, "Long page should split into multiple chunks");
    assert.ok(chunks.every((c) => c.length <= 420));
    passed++;
  }

  // 5. Highlighted snippet extraction centers on matched Thai keywords
  {
    const text =
      "ส่วนนำเอกสารทั่วไปยาวมากเพื่อทดสอบการตัดข้อความ " +
      "ข้อ 4.2 ขั้นตอนการเบิกค่าเบี้ยเลี้ยงเดินทางไปราชการ ให้แนบใบเสร็จรับเงินและคำสั่งอนุมัติ " +
      "ส่วนท้ายเอกสารทั่วไป";
    const { snippet, matchedTerms } = buildHighlightedSnippet(
      text,
      ["เบิก", "เบี้ยเลี้ยง"],
      120
    );
    assert.ok(snippet.includes("เบี้ยเลี้ยง"));
    assert.ok(matchedTerms.includes("เบี้ยเลี้ยง"));
    passed++;
  }

  // 6. Local Thai semantic embedding vector similarity ranks relevant page #1
  {
    const queryVec = computeLocalThaiEmbedding(
      "ต้องแนบเอกสารอะไรตอนเบิกค่าเบี้ยเลี้ยงเดินทางไปราชการ"
    );
    assert.equal(queryVec.length, LOCAL_EMBEDDING_DIM);
    const pgLit = toPgVectorLiteral(queryVec);
    assert.ok(pgLit.startsWith("[") && pgLit.endsWith("]"));

    const pageAllowance = computeLocalThaiEmbedding(
      "ระเบียบการเบิกจ่ายค่าเบี้ยเลี้ยงเดินทางไปราชการ แนบคำสั่งเดินทางและใบสำคัญรับเงิน"
    );
    const pageUnrelated = computeLocalThaiEmbedding(
      "คู่มือการซ่อมบำรุงเครื่องปรับอากาศและระบบไฟฟ้าอาคารสำนักงาน"
    );

    const simRelevant = cosineSimilarity(queryVec, pageAllowance);
    const simUnrelated = cosineSimilarity(queryVec, pageUnrelated);
    assert.ok(
      simRelevant > simUnrelated + 0.15,
      `Expected relevant (${simRelevant.toFixed(3)}) >> unrelated (${simUnrelated.toFixed(3)})`
    );
    passed++;
  }

  // 7. End-to-end Poppler pdftotext extraction on a real generated 2-page PDF
  {
    const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), "thp-pdf-test-"));
    try {
      const pdfPath = path.join(tmpDir, "sample.pdf");
      // Minimal valid 2-page PDF with distinct searchable text on Page 1 & Page 2
      const minimalPdf = `%PDF-1.4
1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj
2 0 obj << /Type /Pages /Kids [3 0 R 4 0 R] /Count 2 >> endobj
3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 5 0 R /Resources << /Font << /F1 7 0 R >> >> >> endobj
4 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 6 0 R /Resources << /Font << /F1 7 0 R >> >> >> endobj
5 0 obj << /Length 78 >> stream
BT /F1 14 Tf 50 720 Td (Thailand Post Region 6 Manual Page 1 Overview Guide) Tj ET
endstream endobj
6 0 obj << /Length 82 >> stream
BT /F1 14 Tf 50 720 Td (Page 2 Allowance Reimbursement Claim Form Procedure) Tj ET
endstream endobj
7 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj
xref
0 8
0000000000 65535 f 
0000000009 00000 n 
0000000058 00000 n 
0000000121 00000 n 
0000000249 00000 n 
0000000377 00000 n 
0000000505 00000 n 
0000000637 00000 n 
trailer << /Size 8 /Root 1 0 R >>
startxref
707
%%EOF`;
      await fs.writeFile(pdfPath, minimalPdf, "utf8");

      const extracted = await extractPdfPagesWithOcr(pdfPath, {
        enableOcr: false,
      });
      assert.equal(extracted.totalPages, 2);
      assert.equal(extracted.pages.length, 2);
      assert.ok(extracted.pages[0].text.includes("Region 6 Manual Page 1"));
      assert.ok(extracted.pages[1].text.includes("Reimbursement Claim Form"));
      assert.ok(countMeaningfulChars(extracted.pages[1].text) > 35);
      passed++;
    } finally {
      await fs.rm(tmpDir, { recursive: true, force: true });
    }
  }

  // 8. OCR display cleanup & concise word-boundary snippet extraction
  {
    const noisyOcr =
      "' | ~ 0 FE Dig x va เรื่อง การบริหารจัดการบัญชีผู้ใช้งานระบบ Fuze Post (OMS) ของที่ทำการที่เปิดเป็นจุดให้บริการ EMS ควบคุมอุณหภูมิ (Fuze Post) โดยบริษัท ฟิวซ์ โพสต์ จำกัด";
    const cleaned = cleanOcrDisplayText(noisyOcr);
    assert.ok(!cleaned.startsWith("'"), "Leading stray quote should be stripped");
    assert.ok(!cleaned.includes("|"), "Stray pipe OCR border should be stripped");
    assert.ok(!cleaned.includes(" x "), "Isolated single-letter Latin speck should be stripped");
    assert.ok(cleaned.includes("Fuze Post (OMS)"), "Real English product name & acronym must stay intact");

    const { snippet, matchedTerms } = buildHighlightedSnippet(
      noisyOcr,
      ["fuze"],
      105
    );
    assert.ok(snippet.includes("Fuze Post (OMS)"));
    assert.ok(snippet.length <= 110, `Expected concise snippet <= 110 chars, got ${snippet.length}`);
    assert.deepEqual(matchedTerms, ["fuze"]);
    passed++;
  }

  // 9. Garbled Thai PDF font detection (broken TIS-620/CMap vs clean Thai/English)
  {
    const garbledTis620 = "ÃÒÂ§Ò¹¡ÒÃ´Óà¹Ô¹§Ò¹ àÍ¡ÊÒÃ¡ÒÃàºÔ¡¨èÒÂ¤èÒàºÕéÂàÅÕéÂ§";
    assert.equal(detectGarbledPdfText(garbledTis620), true, "Garbled TIS-620 text should trigger OCR fallback");

    const cleanThai = "บันทึกข้อความ สำนักงานไปรษณีย์เขต 6 เรื่อง การบริหารจัดการบัญชีผู้ใช้งานระบบ Fuze Post (OMS)";
    assert.equal(detectGarbledPdfText(cleanThai), false, "Clean Thai + English must not be flagged as garbled");

    const cleanEnglish = "Thailand Post Region 6 Operational Manual for EMS and COD Services";
    assert.equal(detectGarbledPdfText(cleanEnglish), false, "Clean English must not be flagged as garbled");
    passed++;
  }

  // 10. Thailand Post domain synonym & acronym expansion
  {
    const emsSyn = expandThaiPostSynonyms(["ems"], "ems");
    assert.ok(emsSyn.includes("ด่วนพิเศษ") || emsSyn.includes("ด่วน"), `Expected EMS synonym in ${emsSyn.join(",")}`);

    const omsSyn = expandThaiPostSynonyms(["oms"], "ระบบ OMS");
    assert.ok(omsSyn.includes("fuze"), `Expected OMS -> fuze synonym in ${omsSyn.join(",")}`);

    const codSyn = expandThaiPostSynonyms(["cod"], "COD");
    assert.ok(codSyn.includes("เก็บเงินปลายทาง") || codSyn.includes("พกง"), `Expected COD synonym in ${codSyn.join(",")}`);
    passed++;
  }

  // 11. Thai OCR false-space repair (collapses letter-spaced Thai without breaking normal phrases)
  {
    assert.equal(repairThaiOcrSpacing("ห นั ง สื อ เ วี ย น"), "หนังสือเวียน");
    assert.equal(repairThaiOcrSpacing("ก า ร บ ริ ห า ร จั ด ก า ร"), "การบริหารจัดการ");
    assert.equal(repairThaiOcrSpacing("ป ณ ท"), "ปณท");

    const normalSentence =
      "สำนักงานไปรษณีย์เขต 6 ณ ที่ทำการไปรษณีย์ Fuze Post (OMS)";
    assert.equal(repairThaiOcrSpacing(normalSentence), normalSentence);
    passed++;
  }

  // 12. Admin-configurable synonym groups & fuzzy OCR settings sanitization
  {
    const sanitized = sanitizePdfSearchSettings({
      fuzzyEnabled: false,
      fuzzyThreshold: 0.32,
      synonymGroups: [
        ["ปณด.", " ไปรษณีย์ด่วน ", "ปณด."],
        ["x"], // too short / single-term group should be dropped
        ["EMS", "ด่วนพิเศษ"],
      ],
    });
    assert.equal(sanitized.fuzzyEnabled, false);
    assert.equal(sanitized.fuzzyThreshold, 0.32);
    assert.equal(sanitized.synonymGroups.length, 2);
    assert.deepEqual(sanitized.synonymGroups[0], ["ปณด.", "ไปรษณีย์ด่วน"]);

    const customExpanded = expandThaiPostSynonyms(
      ["ปณด."],
      "ปณด.",
      sanitized.synonymGroups
    );
    assert.ok(customExpanded.includes("ไปรษณีย์ด่วน"));
    passed++;
  }

  console.log(`✅ All ${passed} PDF Indexing & Smart Search tests passed!`);
}

runTests().catch((err) => {
  console.error("❌ PDF Search test failed:", err);
  process.exit(1);
});
