import React from "react";
import { redirect } from "next/navigation";
import { getCachedSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getDocumentRegistry } from "@/actions/documents";
import { getCurrentBangkokBeYear } from "@/lib/doc-number";
import DocumentRegistryClient from "./DocumentRegistryClient";

export const revalidate = 0;

export default async function DocumentRegistryPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const session = await getCachedSession();

  if (!session?.user?.id) {
    redirect("/login?callbackUrl=/documents/registry");
  }

  const role = session.user.role;
  if (role !== "admin" && role !== "department_user") {
    redirect("/documents");
  }

  const isDepartmentUser = role === "department_user";
  const resolvedParams = await searchParams;
  const currentBeYear = getCurrentBangkokBeYear();

  const rawYear =
    typeof resolvedParams.year === "string" ? resolvedParams.year.trim() : "";
  const parsedYear =
    rawYear === "ALL"
      ? "ALL"
      : /^\d{4}$/.test(rawYear)
        ? parseInt(rawYear, 10)
        : currentBeYear;
  const beYear: number | "ALL" =
    parsedYear === "ALL"
      ? "ALL"
      : parsedYear >= 2400 && parsedYear <= 2700
        ? parsedYear
        : currentBeYear;

  const rawDeptId =
    !isDepartmentUser && typeof resolvedParams.deptId === "string"
      ? parseInt(resolvedParams.deptId, 10)
      : NaN;
  const departmentId =
    Number.isInteger(rawDeptId) && rawDeptId > 0 ? rawDeptId : undefined;

  const rawDocTypeId =
    typeof resolvedParams.docType === "string"
      ? parseInt(resolvedParams.docType, 10)
      : NaN;
  const docTypeId =
    Number.isInteger(rawDocTypeId) && rawDocTypeId > 0
      ? rawDocTypeId
      : undefined;

  const keyword =
    typeof resolvedParams.q === "string" && resolvedParams.q.trim() !== ""
      ? resolvedParams.q.trim()
      : undefined;

  const sortOrder: "desc" | "asc" =
    resolvedParams.sort === "asc" ? "asc" : "desc";

  const rawPage =
    typeof resolvedParams.page === "string"
      ? parseInt(resolvedParams.page, 10)
      : 1;
  const page = Number.isInteger(rawPage) && rawPage >= 1 ? rawPage : 1;

  const [initialData, departments, docTypes, localPos] = await Promise.all([
    getDocumentRegistry({
      beYear,
      departmentId,
      docTypeId,
      keyword,
      sortOrder,
      page,
      limit: 20,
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

  return (
    <DocumentRegistryClient
      initialData={initialData}
      departments={departments}
      docTypes={docTypes}
      localPos={localPos}
      currentUser={session.user}
      initialBeYear={beYear}
      initialDepartmentId={departmentId}
      initialDocTypeId={docTypeId}
      initialKeyword={keyword || ""}
      initialSortOrder={sortOrder}
      initialPage={page}
    />
  );
}
