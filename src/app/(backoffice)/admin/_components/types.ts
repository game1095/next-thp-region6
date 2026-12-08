import { user_role } from "@prisma/client";
import type { UploadPolicyMap } from "@/lib/upload-policy";
import type { ExecutiveItem } from "@/lib/executives";

export type AdminSection =
  | "users"
  | "depts"
  | "executives"
  | "trash"
  | "customization"
  | "uploads"
  | "popups"
  | "logs"
  | "export"
  | "architecture";

export interface Department {
  id: number;
  code: string;
  name: string;
  is_active: boolean | null;
}

export interface LocalPo {
  id: number;
  po_code: string;
  name: string;
  province?: string | null;
  postcode?: string | null;
  contact_info?: string | null;
  is_active?: boolean | null;
}

export interface UserItem {
  id: number;
  username: string;
  full_name: string;
  phone_number: string | null;
  role: user_role | null;
  is_active: boolean | null;
  created_at: Date | string | null;
  departments: Department | null;
  local_pos: LocalPo | null;
  department_id?: number | null;
  local_po_id?: number | null;
}

export interface AuditLogItem {
  id: number;
  action: string;
  table_name: string;
  record_id: number | null;
  details: unknown;
  ip_address?: string | null;
  created_at: Date | string | null;
  users: { id: number; username: string; full_name: string } | null;
}

export interface DocTypeItem {
  id: number;
  name: string;
  is_active: boolean | null;
  _count?: {
    documents?: number;
  };
}

export interface SystemCategoryItem {
  id: number;
  name: string;
  department_id?: number | null;
  departments?: Department | null;
  _count?: {
    systems_manuals?: number;
  };
}

export interface DeletedDocumentItem {
  id: number;
  doc_no?: string | null;
  title: string;
  deleted_at: Date | string | null;
  departments?: Department | null;
  document_types?: { name?: string | null } | null;
  users?: { full_name?: string | null; username?: string | null } | null;
}

export interface DeletedNewsItem {
  id: number;
  title: string;
  deleted_at: Date | string | null;
  departments?: Department | null;
  users?: { full_name?: string | null; username?: string | null } | null;
}

export interface OrphanFileItem {
  name: string;
  sizeKb: number;
  path: string;
}

export interface OrphanScanResult {
  scanned: boolean;
  files: OrphanFileItem[];
  totalSizeKb: number;
}

export interface ExportAcknowledgementRow {
  id: number;
  doc_no: string;
  title: string;
  doc_date: string;
  due_date: string;
  department: string;
  doc_type: string;
  creator: string;
  priority: string;
  response_type?: string;
  target_count: number;
  ack_count: number;
  pending_count: number;
  percentage: string;
  acknowledged_pos: string;
  pending_pos: string;
}

export interface WelcomePopupImageItem {
  id: number;
  popup_id: number;
  image_url: string;
  file_name: string;
  file_size_kb: number | null;
  alt_text: string | null;
  display_order: number;
  created_at: string;
}

export interface WelcomePopupItem {
  id: number;
  title: string;
  subtitle: string | null;
  details: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  creator: { id: number; full_name: string; username: string } | null;
  updater: { id: number; full_name: string; username: string } | null;
  images: WelcomePopupImageItem[];
}

export interface AdminClientProps {
  section: AdminSection;
  initialUsers?: UserItem[];
  departments?: Department[];
  localPos?: LocalPo[];
  auditLogs?: AuditLogItem[];
  docTypes?: DocTypeItem[];
  systemCategories?: SystemCategoryItem[];
  uploadPolicies?: UploadPolicyMap;
  systemConfigs?: unknown[];
  welcomePopups?: WelcomePopupItem[];
  executives?: ExecutiveItem[];
  deletedDocuments?: DeletedDocumentItem[];
  deletedNews?: DeletedNewsItem[];
  initialExportData?: ExportAcknowledgementRow[];
  tableCounts?: Record<string, number>;
}

