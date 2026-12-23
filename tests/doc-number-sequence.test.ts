import assert from "node:assert/strict";
import {
  computeDepartmentDocNumberSummary,
  computeMaxSequenceForYear,
} from "../src/lib/doc-number";

function runTests() {
  // 1. Soft-deleted #3 -> active docs only have #1 and #2 -> next must continue to #4
  {
    const activeDocs = [
      { id: 1, doc_no: "ปข.6(กง.)1/2569", title: "เรื่อง 1", doc_date: "2026-01-10" },
      { id: 2, doc_no: "ปข.6(กง.)2/2569", title: "เรื่อง 2", doc_date: "2026-01-11" },
    ];
    const softDeletedDocs = [{ doc_no: "ปข.6(กง.)3/2569" }];
    const floor = computeMaxSequenceForYear(softDeletedDocs, 2569);
    assert.equal(floor, 3);

    const summary = computeDepartmentDocNumberSummary(
      activeDocs,
      "กง.",
      2569,
      floor,
    );
    assert.equal(summary.nextSequence, 4);
    assert.equal(summary.nextDocNo, "ปข.6(กง.)4/2569");
    assert.equal(summary.latestDocNo, "ปข.6(กง.)2/2569");
    assert.equal(summary.latestDocId, 2);
  }

  // 2. Hard-deleted ALL docs in year (0 active docs, persisted HWM = 5) -> next must be #6
  {
    const summary = computeDepartmentDocNumberSummary([], "รป.", 2569, 5);
    assert.equal(summary.nextSequence, 6);
    assert.equal(summary.nextDocNo, "ปข.6(รป.)6/2569");
    assert.equal(summary.latestDocNo, null);
  }

  // 3. Active doc sequence higher than floor (active = #9, floor = 4) -> next must be #10
  {
    const activeDocs = [
      { id: 9, doc_no: "ปข.6(ทข.)9/2569", title: "เรื่อง 9", doc_date: "2026-03-01" },
    ];
    const summary = computeDepartmentDocNumberSummary(
      activeDocs,
      "ทข.",
      2569,
      4,
    );
    assert.equal(summary.nextSequence, 10);
    assert.equal(summary.nextDocNo, "ปข.6(ทข.)10/2569");
  }

  // 4. Year isolation: soft-deleted docs from 2568 do not affect 2569
  {
    const softDeletedDocs = [{ doc_no: "ปข.6(กง.)45/2568" }];
    const floor2569 = computeMaxSequenceForYear(softDeletedDocs, 2569);
    assert.equal(floor2569, 0);
    const summary = computeDepartmentDocNumberSummary([], "กง.", 2569, floor2569);
    assert.equal(summary.nextSequence, 1);
    assert.equal(summary.nextDocNo, "ปข.6(กง.)1/2569");
  }

  console.log("✅ All 4 monotonic document sequence tests passed!");
}

runTests();

