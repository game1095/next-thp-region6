import React from "react";
import { redirect } from "next/navigation";
import { getCachedSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getDocuments } from "@/actions/documents";
import DocumentsClient from "./DocumentsClient";
import { doc_priority } from "@prisma/client";

export const revalidate = 0;

const VALID_PRIORITIES = new Set<string>([
  "normal",
  "urgent",
  "very_urgent",
  "most_urgent",
]);

function parseMultiParam(
  raw: string | string[] | undefined,
  ignoreValues: string[] = ["ALL", "all"],
): string[] {
  if (!raw) return [];
  const items = Array.isArray(raw) ? raw : [raw];
  const ignoreSet = new Set(ignoreValues);
  return Array.from(
    new Set(
      items
        .flatMap((item) => item.split(","))
        .map((s) => s.trim())
        .filter((s) => s !== "" && !ignoreSet.has(s)),
    ),
  );
}

export default async function DocumentsPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const session = await getCachedSession();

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

  const isDepartmentUser = session.user.role === "department_user";
  const rawDepts = isDepartmentUser
    ? []
    : parseMultiParam(resolvedParams.dept, ["ALL", "all"]);

  // Resolve multi-select document types, priorities, publish statuses, and dates upfront
  const rawDocTypes = parseMultiParam(resolvedParams.docType, ["ALL", "all"]);
  const docTypeIds = Array.from(
    new Set(
      rawDocTypes
        .map((v) => parseInt(v, 10))
        .filter((n) => Number.isInteger(n) && n > 0),
    ),
  );
  const currentDocTypes = docTypeIds.map(String);

  const currentPriorities = parseMultiParam(resolvedParams.priority, [
    "ALL",
    "all",
  ]).filter((p): p is doc_priority => VALID_PRIORITIES.has(p));

  const currentPublishStatuses = parseMultiParam(resolvedParams.publish, [
    "ALL",
    "all",
  ]).filter(
    (s): s is "published" | "draft" => s === "published" || s === "draft",
  );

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

  const isLocalPoUser = session.user.role === "local_po_user";

  // Start non-dependent master queries immediately in parallel
  const docTypesPromise = prisma.document_types.findMany({
    where: { is_active: true },
    orderBy: { id: "asc" },
  });
  // Minimize payload & DB work: local_po_user cannot create/edit or view other POs
  const localPosPromise = isLocalPoUser
    ? Promise.resolve([])
    : prisma.local_pos.findMany({
        where: { is_active: true },
        orderBy: { po_code: "asc" },
      });

  // When no dept filter is specified, run departments + getDocuments in parallel (eliminates waterfall)
  let departments: { id: number; code: string; name: string; is_active: boolean | null; created_at: Date | null }[];
  let currentDepts: string[] = [];
  let docResult: Awaited<ReturnType<typeof getDocuments>>;

  if (rawDepts.length === 0) {
    const [deptsRes, docsRes] = await Promise.all([
      prisma.departments.findMany({
        where: { is_active: true },
        orderBy: { code: "asc" },
      }),
      getDocuments({
        page: isNaN(page) || page < 1 ? 1 : page,
        limit: 15,
        keyword,
        docTypeIds: docTypeIds.length > 0 ? docTypeIds : undefined,
        priorities: currentPriorities.length > 0 ? currentPriorities : undefined,
        publishStatuses:
          currentPublishStatuses.length > 0 ? currentPublishStatuses : undefined,
        startDate: startDateParam,
        endDate: endDateParam,
        status: "active",
      }),
    ]);
    departments = deptsRes;
    docResult = docsRes;
  } else {
    departments = await prisma.departments.findMany({
      where: { is_active: true },
      orderBy: { code: "asc" },
    });

    const resolvedDeptCodeSet = new Set<string>();
    const resolvedDeptIdSet = new Set<number>();

    for (const token of rawDepts) {
      if (/^\d+$/.test(token)) {
        const parsedId = parseInt(token, 10);
        const matched = departments.find((d) => d.id === parsedId);
        if (matched) {
          resolvedDeptIdSet.add(matched.id);
          resolvedDeptCodeSet.add(matched.code);
        }
      } else {
        const matched = departments.find((d) => d.code === token);
        if (matched) {
          resolvedDeptIdSet.add(matched.id);
          resolvedDeptCodeSet.add(matched.code);
        } else {
          resolvedDeptCodeSet.add(token);
        }
      }
    }

    currentDepts = Array.from(resolvedDeptCodeSet);
    const departmentIds = Array.from(resolvedDeptIdSet);

    docResult = await getDocuments({
      page: isNaN(page) || page < 1 ? 1 : page,
      limit: 15,
      keyword,
      departmentIds: departmentIds.length > 0 ? departmentIds : undefined,
      departmentCodes:
        departmentIds.length === 0 && currentDepts.length > 0
          ? currentDepts
          : undefined,
      docTypeIds: docTypeIds.length > 0 ? docTypeIds : undefined,
      priorities: currentPriorities.length > 0 ? currentPriorities : undefined,
      publishStatuses:
        currentPublishStatuses.length > 0 ? currentPublishStatuses : undefined,
      startDate: startDateParam,
      endDate: endDateParam,
      status: "active",
    });
  }

  const [docTypes, localPos] = await Promise.all([
    docTypesPromise,
    localPosPromise,
  ]);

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
      currentDepts={currentDepts}
      currentDocTypes={currentDocTypes}
      currentPriorities={currentPriorities}
      currentPublishStatuses={currentPublishStatuses}
      currentStartDate={startDateParam || ""}
      currentEndDate={endDateParam || ""}
    />
  );
}
