import assert from "node:assert/strict";
import { classifyDueDateAlert } from "../src/lib/notification-types";
import {
  publishUserNotification,
  subscribeUserNotifications,
} from "../src/lib/notification-bus";

async function runTests() {
  let passed = 0;

  // 1. Due-date alert classification (3 days ahead / today / overdue / >3 days)
  {
    const today = "2026-12-23";
    const due3 = classifyDueDateAlert("2026-12-26", today);
    assert.equal(due3?.type, "due_soon");
    assert.equal(due3?.diffDays, 3);

    const due1 = classifyDueDateAlert("2026-12-24", today);
    assert.equal(due1?.type, "due_soon");
    assert.equal(due1?.diffDays, 1);

    const dueToday = classifyDueDateAlert("2026-12-23", today);
    assert.equal(dueToday?.type, "due_today");
    assert.equal(dueToday?.label, "ครบกำหนดส่งวันนี้");

    const overdue = classifyDueDateAlert("2026-12-21", today);
    assert.equal(overdue?.type, "overdue");
    assert.equal(overdue?.diffDays, -2);
    assert.ok(overdue?.label.includes("2"));

    const farFuture = classifyDueDateAlert("2026-12-30", today);
    assert.equal(farFuture, null);
    passed++;
  }

  // 2. Real-time notification pub/sub isolation & clean unsubscribe
  {
    const receivedUser1: number[] = [];
    const receivedUser2: number[] = [];

    const unsub1 = subscribeUserNotifications(101, (ev) => {
      if (ev.notification) receivedUser1.push(ev.notification.id);
    });
    const unsub2 = subscribeUserNotifications(202, (ev) => {
      if (ev.notification) receivedUser2.push(ev.notification.id);
    });

    publishUserNotification(101, {
      kind: "new",
      notification: {
        id: 77,
        documentId: 5,
        type: "urgent_document",
        title: "ด่วนที่สุด",
        message: "ทดสอบ",
        linkUrl: "/documents/5",
        isRead: false,
        readAt: null,
        createdAt: new Date().toISOString(),
      },
    });

    assert.deepEqual(receivedUser1, [77]);
    assert.deepEqual(receivedUser2, []);

    unsub1();
    unsub2();

    publishUserNotification(101, {
      kind: "new",
      notification: {
        id: 88,
        documentId: 6,
        type: "urgent_document",
        title: "หลัง unsub",
        message: "ต้องไม่ได้รับ",
        linkUrl: "/documents/6",
        isRead: false,
        readAt: null,
        createdAt: new Date().toISOString(),
      },
    });
    assert.deepEqual(receivedUser1, [77]);
    passed++;
  }

  console.log(`✅ All ${passed} Proactive Notification tests passed!`);
}

runTests().catch((err) => {
  console.error("❌ Notification test failed:", err);
  process.exit(1);
});
