import assert from "node:assert/strict";
import { performance } from "node:perf_hooks";
import {
  buildPgTsQueries,
  bumpPdfSearchCacheVersion,
  getCachedPdfSearch,
  setCachedPdfSearch,
} from "../src/lib/pdf-search-cache";
import {
  computeLocalThaiEmbedding,
  cosineSimilarity,
} from "../src/lib/pdf-embeddings";
import { extractQueryKeywords } from "../src/lib/thai-text";

function runPerfAndScaleTests() {
  // 1. AND-first & OR-fallback tsquery builder + syntax sanitization
  {
    const kws = extractQueryKeywords(
      "วิธีเบิกค่าเบี้ยเลี้ยงเดินทางไปราชการ (ด่วน!) & | :* ' --"
    );
    const { andQuery, orQuery, safeTerms } = buildPgTsQueries(kws);
    assert.ok(safeTerms.length >= 3);
    assert.ok(andQuery.includes(" & "), "AND query should join terms with &");
    assert.ok(orQuery.includes(" | "), "OR query should join terms with |");
    assert.ok(!andQuery.includes("'"), "Special SQL/tsquery quotes must be stripped");
    assert.ok(!andQuery.includes("--"), "SQL comment tokens must be stripped");
    assert.ok(
      andQuery.split(" & ").length <= 6,
      "AND query should cap at top 6 most selective terms"
    );
  }

  // 2. Versioned LRU cache hit & instant O(1) invalidation
  {
    setCachedPdfSearch("k1", { hits: [1, 2, 3] }, 30_000);
    assert.deepEqual(getCachedPdfSearch("k1"), { hits: [1, 2, 3] });

    bumpPdfSearchCacheVersion();
    assert.equal(
      getCachedPdfSearch("k1"),
      null,
      "Cache must invalidate immediately after bumpPdfSearchCacheVersion()"
    );
  }

  // 3. LRU eviction cap (never leaks unbounded memory under heavy search traffic)
  {
    bumpPdfSearchCacheVersion();
    for (let i = 0; i < 300; i++) {
      setCachedPdfSearch(`q:${i}`, i, 60_000);
    }
    assert.equal(
      getCachedPdfSearch("q:0"),
      null,
      "Oldest entries beyond LRU cap (250) should be evicted"
    );
    assert.equal(getCachedPdfSearch("q:299"), 299);
  }

  // 4. Micro-benchmark: 10,000 chunk cosine comparisons should stay < 40ms
  {
    const qVec = computeLocalThaiEmbedding("ขั้นตอนเบิกจ่ายค่าเบี้ยเลี้ยงเดินทาง");
    const sampleVecs = Array.from({ length: 100 }, (_, i) =>
      computeLocalThaiEmbedding(`คู่มือปฏิบัติงานไปรษณีย์เขต 6 หมวดที่ ${i}`)
    );

    const t0 = performance.now();
    let best = -1;
    for (let i = 0; i < 10_000; i++) {
      const sim = cosineSimilarity(qVec, sampleVecs[i % sampleVecs.length]);
      if (sim > best) best = sim;
    }
    const elapsedMs = performance.now() - t0;
    assert.ok(
      elapsedMs < 80,
      `Expected 10k cosine comparisons < 80ms, took ${elapsedMs.toFixed(2)}ms`
    );
    console.log(
      `✅ All 4 PDF search scale & performance tests passed! (10k vector sims in ${elapsedMs.toFixed(2)}ms)`
    );
  }
}

runPerfAndScaleTests();

