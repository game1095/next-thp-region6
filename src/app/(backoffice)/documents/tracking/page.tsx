import React from "react";
import { redirect } from "next/navigation";
import { getCachedSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getTrackingDocuments } from "@/actions/documents";
import { getBangkokTodayKey } from "@/components/shared/DueDateBadge";
import DocumentTrackingClient from "./DocumentTrackingClient";

export const revalidate = 0;

export default async function DocumentTrackingPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const session = await getCachedSession();

  if (!session?.user?.id) {
    redirect("/login?callbackUrl=/documents/tracking");
  }

  // Allow admin, department_user, and local_po_user (fail-closed for unknown roles)
  const role = session.user.role;
  if (
    role !== "admin" &&
    role !== "department_user" &&
    role !== "local_po_user"
  ) {
    redirect("/documents");
  }

  const isLocalPoUser = role === "local_po_user";

  const resolvedParams = await searchParams;
  const todayKey = getBangkokTodayKey();
  const [defaultYear, defaultMonth] = todayKey.split("-").map(Number);

  const parsedYear =
    typeof resolvedParams.year === "string"
      ? parseInt(resolvedParams.year, 10)
      : defaultYear;
  const parsedMonth =
    typeof resolvedParams.month === "string"
      ? parseInt(resolvedParams.month, 10)
      : defaultMonth;

  const year =
    Number.isInteger(parsedYear) && parsedYear >= 2000 && parsedYear <= 2100
      ? parsedYear
      : defaultYear;
  const month =
    Number.isInteger(parsedMonth) && parsedMonth >= 1 && parsedMonth <= 12
      ? parsedMonth
      : defaultMonth;

  const [initialTrackingData, departments, docTypes, localPos] =
    await Promise.all([
      getTrackingDocuments({ year, month }),
      prisma.departments.findMany({
        where: { is_active: true },
        orderBy: { code: "asc" },
      }),
      isLocalPoUser
        ? Promise.resolve([])
        : prisma.document_types.findMany({
            where: { is_active: true },
            orderBy: { id: "asc" },
          }),
      isLocalPoUser
        ? Promise.resolve([])
        : prisma.local_pos.findMany({
            where: { is_active: true },
            orderBy: { po_code: "asc" },
          }),
    ]);

  return (
    <DocumentTrackingClient
      initialData={initialTrackingData}
      todayKey={todayKey}
      departments={departments}
      docTypes={docTypes}
      localPos={localPos}
      currentUser={session.user}
    />
  );
}

