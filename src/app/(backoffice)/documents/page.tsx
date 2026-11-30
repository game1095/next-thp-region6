import React from "react";
import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getDocuments } from "@/actions/documents";
import DocumentsClient from "./DocumentsClient";
import { doc_priority } from "@prisma/client";

export const revalidate = 0;

export default async function DocumentsPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const session = await getServerSession(authOptions);

  if (!session?.user?.id) {
    redirect("/login?callbackUrl=/documents");
  }

  const resolvedParams = await searchParams;
  const page =
    typeof resolvedParams.page === "string"
      ? parseInt(resolvedParams.page, 10)
      : 1;
  const keyword =
    typeof resolvedParams.q === "string" ? resolvedParams.q : undefined;

  let departmentId: number | undefined = undefined;
  let departmentCode: string | undefined = undefined;

  // Resolve department filter for all user roles
  if (
    typeof resolvedParams.dept === "string" &&
    resolvedParams.dept !== "ALL"
  ) {
    const parsed = parseInt(resolvedParams.dept, 10);
    if (!isNaN(parsed)) {
      departmentId = parsed;
    } else {
      departmentCode = resolvedParams.dept;
      const d = await prisma.departments.findFirst({
        where: { code: resolvedParams.dept },
        select: { id: true },
      });
      if (d) departmentId = d.id;
    }
  }

  const priorityParam =
    typeof resolvedParams.priority === "string" &&
    resolvedParams.priority !== "ALL"
      ? (resolvedParams.priority as doc_priority)
      : undefined;

  const publishStatusParam: "all" | "published" | "draft" =
    resolvedParams.publish === "published" || resolvedParams.publish === "draft"
      ? resolvedParams.publish
      : "all";

  let docTypeId: number | undefined = undefined;
  if (
    typeof resolvedParams.docType === "string" &&
    resolvedParams.docType !== "ALL"
  ) {
    const parsed = parseInt(resolvedParams.docType, 10);
    if (!isNaN(parsed)) {
      docTypeId = parsed;
    }
  }

  const startDateParam =
    typeof resolvedParams.startDate === "string" &&
    resolvedParams.startDate.trim() !== ""
      ? resolvedParams.startDate.trim()
      : undefined;
  const endDateParam =
    typeof resolvedParams.endDate === "string" &&
    resolvedParams.endDate.trim() !== ""
      ? resolvedParams.endDate.trim()
      : undefined;

  const [docResult, departments, docTypes, localPos] = await Promise.all([
    getDocuments({
      page: isNaN(page) || page < 1 ? 1 : page,
      limit: 15,
      keyword,
      departmentId,
      departmentCode,
      docTypeId,
      priority: priorityParam,
      publishStatus: publishStatusParam,
      startDate: startDateParam,
      endDate: endDateParam,
      status: "active",
    }),
    prisma.departments.findMany({
      where: { is_active: true },
      orderBy: { code: "asc" },
    }),
    prisma.document_types.findMany({
      where: { is_active: true },
      orderBy: { id: "asc" },
    }),
    prisma.local_pos.findMany({
      where: { is_active: true },
      orderBy: { po_code: "asc" },
    }),
  ]);

  const currentDept =
    typeof resolvedParams.dept === "string" ? resolvedParams.dept : "ALL";

  return (
    <DocumentsClient
      initialDocuments={docResult.documents}
      departments={departments}
      docTypes={docTypes}
      localPos={localPos}
      total={docResult.pagination.total}
      totalPages={docResult.pagination.totalPages}
      currentPage={docResult.pagination.page}
      currentUser={session.user}
      currentQuery={keyword || ""}
      currentDept={currentDept}
      currentDocType={
        typeof resolvedParams.docType === "string"
          ? resolvedParams.docType
          : "ALL"
      }
      currentPriority={
        typeof resolvedParams.priority === "string"
          ? resolvedParams.priority
          : "ALL"
      }
      currentPublishStatus={publishStatusParam}
      currentStartDate={startDateParam || ""}
      currentEndDate={endDateParam || ""}
    />
  );
}
