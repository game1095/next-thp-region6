import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { subscribeUserNotifications } from "@/lib/notification-bus";
import {
  getUserNotificationFeed,
  scanAndDispatchDueDateNotifications,
} from "@/lib/notifications-server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const session = await getServerSession(authOptions);
  const userId = session?.user?.id ? Number(session.user.id) : 0;

  if (!userId || Number.isNaN(userId)) {
    return new Response("Unauthorized", { status: 401 });
  }

  const encoder = new TextEncoder();

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      let closed = false;

      const sendEvent = (eventName: string, payload: unknown) => {
        if (closed) return;
        try {
          const frame = `event: ${eventName}\ndata: ${JSON.stringify(payload)}\n\n`;
          controller.enqueue(encoder.encode(frame));
        } catch {
          closed = true;
        }
      };

      const sendHeartbeat = () => {
        if (closed) return;
        try {
          controller.enqueue(encoder.encode(": ping\n\n"));
        } catch {
          closed = true;
        }
      };

      // Throttled proactive due-date scan (runs at most once per 5 min globally)
      await scanAndDispatchDueDateNotifications().catch(() => {});

      // Send initial snapshot
      try {
        const initial = await getUserNotificationFeed(userId, 30);
        sendEvent("init", initial);
      } catch {
        sendEvent("init", { unreadCount: 0, items: [] });
      }

      // Subscribe to real-time notification bus for this user
      const unsubscribe = subscribeUserNotifications(userId, (ev) => {
        if (ev.kind === "new" && ev.notification) {
          sendEvent("notification", ev.notification);
        } else {
          void getUserNotificationFeed(userId, 30)
            .then((fresh) => sendEvent("sync", fresh))
            .catch(() => {});
        }
      });

      const heartbeatTimer = setInterval(sendHeartbeat, 25_000);

      const cleanup = () => {
        if (closed) return;
        closed = true;
        clearInterval(heartbeatTimer);
        unsubscribe();
        try {
          controller.close();
        } catch {
          // Already closed
        }
      };

      request.signal.addEventListener("abort", cleanup, { once: true });
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-store, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}
