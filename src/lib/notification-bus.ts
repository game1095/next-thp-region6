import type { NotificationItem } from "@/lib/notification-types";

export interface NotificationPushEvent {
  kind: "new" | "refresh";
  notification?: NotificationItem;
}

type Listener = (event: NotificationPushEvent) => void;

interface NotificationBusStore {
  listenersByUser: Map<number, Set<Listener>>;
}

const globalBus = globalThis as unknown as {
  __thpNotificationBus?: NotificationBusStore;
};

function getBus(): NotificationBusStore {
  if (!globalBus.__thpNotificationBus) {
    globalBus.__thpNotificationBus = {
      listenersByUser: new Map(),
    };
  }
  return globalBus.__thpNotificationBus;
}

/**
 * Subscribes a live SSE connection for `userId`. Returns an unsubscribe callback.
 */
export function subscribeUserNotifications(
  userId: number,
  listener: Listener,
): () => void {
  const bus = getBus();
  let set = bus.listenersByUser.get(userId);
  if (!set) {
    set = new Set();
    bus.listenersByUser.set(userId, set);
  }
  set.add(listener);

  return () => {
    const current = bus.listenersByUser.get(userId);
    if (!current) return;
    current.delete(listener);
    if (current.size === 0) {
      bus.listenersByUser.delete(userId);
    }
  };
}

/**
 * Pushes a real-time notification event to all open SSE connections of `userId`.
 */
export function publishUserNotification(
  userId: number,
  event: NotificationPushEvent,
): void {
  const listeners = getBus().listenersByUser.get(userId);
  if (!listeners || listeners.size === 0) return;
  for (const fn of listeners) {
    try {
      fn(event);
    } catch {
      // Ignore closed stream listener
    }
  }
}

export function publishUsersRefresh(userIds: number[]): void {
  for (const uid of new Set(userIds)) {
    publishUserNotification(uid, { kind: "refresh" });
  }
}
