import { getServerSession } from "next-auth";
import { user_role } from "@prisma/client";
import { authOptions } from "@/lib/auth";
import { scanAndDispatchDueDateNotifications } from "@/lib/notifications-server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Proactive Due-Date Scanner endpoint (callable by Admin or server cron with CRON_SECRET).
 */
export async function POST(request: Request) {
  const cronSecret = process.env.CRON_SECRET?.trim();
  const authHeader = request.headers.get("authorization") || "";
  const isCronAuthorized =
    Boolean(cronSecret) && authHeader === `Bearer ${cronSecret}`;

  if (!isCronAuthorized) {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id || session.user.role !== user_role.admin) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }
  }

  const result = await scanAndDispatchDueDateNotifications({ force: true });
  return Response.json({ ok: true, ...result });
}

