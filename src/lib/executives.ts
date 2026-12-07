export type ExecutiveBranch =
  | "top"
  | "left_lead"
  | "left"
  | "right_lead"
  | "right"
  | "bottom"
  | "other";

export interface ExecutivePositionItem {
  id: number;
  code: string;
  full_title: string | null;
  branch: ExecutiveBranch;
  display_order: number;
  is_system: boolean;
  is_active: boolean;
  _count?: {
    executives: number;
  };
}

export interface ExecutiveItem {
  id: number;
  full_name: string;
  position_title: string;
  branch: ExecutiveBranch;
  position_id: number | null;
  image_url: string | null;
  image_file_name: string | null;
  image_size_kb: number | null;
  responsibilities: string | null;
  display_order: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  /** Derived display metadata kept for compatibility with org-chart cards */
  position: {
    id: number;
    code: string;
    full_title: string | null;
    branch: ExecutiveBranch;
    display_order: number;
    is_system: boolean;
  };
  creator?: { id: number; full_name: string; username: string } | null;
  updater?: { id: number; full_name: string; username: string } | null;
}

export const EXECUTIVE_IMAGE_ALLOWED_EXTENSIONS = [
  "jpg",
  "jpeg",
  "png",
  "webp",
] as const;

export const EXECUTIVE_IMAGE_MAX_MB = 10;
export const EXECUTIVE_IMAGE_MAX_BYTES = EXECUTIVE_IMAGE_MAX_MB * 1024 * 1024;

export const EXECUTIVE_BRANCH_OPTIONS: ReadonlyArray<{
  value: ExecutiveBranch;
  label: string;
  shortLabel: string;
  description: string;
  dotColor: string;
  badgeClass: string;
}> = [
  {
    value: "top",
    label: "ผู้บริหารสูงสุด (บนสุดตรงกลาง)",
    shortLabel: "บนสุดตรงกลาง",
    description: "เช่น ฝปข.6",
    dotColor: "#ef4444",
    badgeClass:
      "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800",
  },
  {
    value: "left_lead",
    label: "หัวหน้าสายงานฝั่งซ้าย (ด้าน ป)",
    shortLabel: "หัวหน้าฝั่งซ้าย",
    description: "เช่น ผช.ฝปข.6 (ป)",
    dotColor: "#0284c7",
    badgeClass:
      "bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/60 dark:text-sky-300 dark:border-sky-800",
  },
  {
    value: "left",
    label: "คอลัมน์ฝั่งซ้าย (ใต้ด้าน ป)",
    shortLabel: "ฝั่งซ้าย",
    description: "เช่น ผรป., ผกง., ผอบ., ผทพ.",
    dotColor: "#06b6d4",
    badgeClass:
      "bg-cyan-50 text-cyan-700 border-cyan-200 dark:bg-cyan-950/60 dark:text-cyan-300 dark:border-cyan-800",
  },
  {
    value: "right_lead",
    label: "หัวหน้าสายงานฝั่งขวา (ด้าน ธ)",
    shortLabel: "หัวหน้าฝั่งขวา",
    description: "เช่น ผช.ฝปข.6 (ธ)",
    dotColor: "#f59e0b",
    badgeClass:
      "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800",
  },
  {
    value: "right",
    label: "คอลัมน์ฝั่งขวา (ใต้ด้าน ธ)",
    shortLabel: "ฝั่งขวา",
    description: "เช่น ผทข., ผตล., ผบค.",
    dotColor: "#10b981",
    badgeClass:
      "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800",
  },
  {
    value: "bottom",
    label: "ส่วนกลางด้านล่าง (หน.ปจ. / หน.ศป.)",
    shortLabel: "กลางด้านล่าง",
    description: "แสดงตรงกลางใต้ทั้งสองสายงาน",
    dotColor: "#f97316",
    badgeClass:
      "bg-orange-50 text-orange-700 border-orange-200 dark:bg-orange-950/60 dark:text-orange-300 dark:border-orange-800",
  },
  {
    value: "other",
    label: "ส่วนเพิ่มเติมด้านล่าง (อื่น ๆ)",
    shortLabel: "อื่น ๆ",
    description: "แสดงเพิ่มเติมด้านล่างสุดของผัง",
    dotColor: "#8b5cf6",
    badgeClass:
      "bg-violet-50 text-violet-700 border-violet-200 dark:bg-violet-950/60 dark:text-violet-300 dark:border-violet-800",
  },
];

export const EXECUTIVE_BRANCH_ORDER: Record<ExecutiveBranch, number> = {
  top: 0,
  left_lead: 1,
  left: 2,
  right_lead: 3,
  right: 4,
  bottom: 5,
  other: 6,
};

export function getBranchMeta(branch: ExecutiveBranch) {
  return (
    EXECUTIVE_BRANCH_OPTIONS.find((opt) => opt.value === branch) ||
    EXECUTIVE_BRANCH_OPTIONS[EXECUTIVE_BRANCH_OPTIONS.length - 1]
  );
}

/**
 * Sorts executives by org-chart branch first, then freely by `display_order` and `id`.
 */
export function sortExecutivesHierarchy(items: ExecutiveItem[]): ExecutiveItem[] {
  return [...items].sort((a, b) => {
    const branchDiff =
      EXECUTIVE_BRANCH_ORDER[a.branch] - EXECUTIVE_BRANCH_ORDER[b.branch];
    if (branchDiff !== 0) return branchDiff;

    const execOrderDiff = a.display_order - b.display_order;
    if (execOrderDiff !== 0) return execOrderDiff;

    return a.id - b.id;
  });
}

export interface GroupedExecutivesOrgChart {
  top: ExecutiveItem[];
  leftLead: ExecutiveItem[];
  leftSubordinates: ExecutiveItem[];
  rightLead: ExecutiveItem[];
  rightSubordinates: ExecutiveItem[];
  bottomCenter: ExecutiveItem[];
  other: ExecutiveItem[];
}

export function groupExecutivesForOrgChart(
  items: ExecutiveItem[],
): GroupedExecutivesOrgChart {
  const sorted = sortExecutivesHierarchy(items);
  return {
    top: sorted.filter((e) => e.branch === "top"),
    leftLead: sorted.filter((e) => e.branch === "left_lead"),
    leftSubordinates: sorted.filter((e) => e.branch === "left"),
    rightLead: sorted.filter((e) => e.branch === "right_lead"),
    rightSubordinates: sorted.filter((e) => e.branch === "right"),
    bottomCenter: sorted.filter((e) => e.branch === "bottom"),
    other: sorted.filter((e) => e.branch === "other"),
  };
}
