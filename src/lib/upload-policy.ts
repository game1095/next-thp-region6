export const UPLOAD_POLICY_CATEGORIES = [
  "documents",
  "responses",
  "manuals",
  "news",
  "popups",
] as const;

export type UploadPolicyCategory = (typeof UPLOAD_POLICY_CATEGORIES)[number];

/**
 * Hard ceiling aligned with `experimental.serverActions.bodySizeLimit: '50mb'`
 * in `next.config.ts`, leaving ~5 MB headroom for multipart form boundaries,
 * field metadata, and headers so valid requests never hit Next.js 413 errors.
 */
export const SERVER_ACTION_BODY_LIMIT_MB = 50;
export const SAFE_HARD_MAX_BATCH_MB = 45;

/**
 * Permanently blocked dangerous file extensions (mirrors `DANGEROUS_EXTENSIONS` in `src/lib/storage.ts`).
 * Kept client-safe so both UI and server enforce the exact same security blocklist.
 */
export const BLOCKED_DANGEROUS_EXTENSIONS = new Set<string>([
  "html",
  "htm",
  "xhtml",
  "svg",
  "svgz",
  "js",
  "mjs",
  "cjs",
  "ts",
  "jsx",
  "tsx",
  "php",
  "phtml",
  "sh",
  "bash",
  "zsh",
  "exe",
  "bat",
  "cmd",
  "com",
  "msi",
  "dll",
  "scr",
  "vbs",
  "ps1",
  "jsp",
  "asp",
  "aspx",
  "cgi",
  "pl",
  "py",
  "rb",
  "jar",
  "war",
]);

export type ExtensionGroupId = "office" | "image" | "archive" | "text";

export interface ExtensionMeta {
  ext: string;
  label: string;
  shortDesc: string;
  group: ExtensionGroupId;
  mimeHint: string;
  isImage?: boolean;
}

/**
 * Master Allowlist of safe extensions.
 * SECURITY INVARIANT: Every extension listed here MUST have an explicit
 * magic-byte validator in `validateFileSignature()` inside `src/lib/storage.ts`.
 * No arbitrary user-typed extension is ever accepted.
 */
export const SAFE_EXTENSION_CATALOG: Record<string, ExtensionMeta> = {
  pdf: {
    ext: "pdf",
    label: "PDF",
    shortDesc: "เอกสารราชการ / ไฟล์พร้อมพิมพ์",
    group: "office",
    mimeHint: "application/pdf",
  },
  doc: {
    ext: "doc",
    label: "Word (.doc)",
    shortDesc: "เอกสาร Word รุ่นเก่า",
    group: "office",
    mimeHint: "application/msword",
  },
  docx: {
    ext: "docx",
    label: "Word (.docx)",
    shortDesc: "เอกสาร Microsoft Word",
    group: "office",
    mimeHint:
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  },
  xls: {
    ext: "xls",
    label: "Excel (.xls)",
    shortDesc: "ตารางคำนวณ Excel รุ่นเก่า",
    group: "office",
    mimeHint: "application/vnd.ms-excel",
  },
  xlsx: {
    ext: "xlsx",
    label: "Excel (.xlsx)",
    shortDesc: "ตารางคำนวณ Microsoft Excel",
    group: "office",
    mimeHint:
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  },
  ppt: {
    ext: "ppt",
    label: "PowerPoint (.ppt)",
    shortDesc: "สไลด์นำเสนอ PowerPoint รุ่นเก่า",
    group: "office",
    mimeHint: "application/vnd.ms-powerpoint",
  },
  pptx: {
    ext: "pptx",
    label: "PowerPoint (.pptx)",
    shortDesc: "สไลด์นำเสนอ Microsoft PowerPoint",
    group: "office",
    mimeHint:
      "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  },
  jpg: {
    ext: "jpg",
    label: "JPG",
    shortDesc: "รูปถ่ายทั่วไป (ขนาดเล็ก)",
    group: "image",
    mimeHint: "image/jpeg",
    isImage: true,
  },
  jpeg: {
    ext: "jpeg",
    label: "JPEG",
    shortDesc: "รูปถ่ายทั่วไป (นามสกุลเต็ม)",
    group: "image",
    mimeHint: "image/jpeg",
    isImage: true,
  },
  png: {
    ext: "png",
    label: "PNG",
    shortDesc: "ภาพคมชัด / พื้นหลังโปร่งใส",
    group: "image",
    mimeHint: "image/png",
    isImage: true,
  },
  webp: {
    ext: "webp",
    label: "WebP",
    shortDesc: "ภาพสมัยใหม่ โหลดเร็ว",
    group: "image",
    mimeHint: "image/webp",
    isImage: true,
  },
  gif: {
    ext: "gif",
    label: "GIF",
    shortDesc: "ภาพนิ่งหรือภาพเคลื่อนไหวสั้น",
    group: "image",
    mimeHint: "image/gif",
    isImage: true,
  },
  zip: {
    ext: "zip",
    label: "ZIP",
    shortDesc: "ไฟล์บีบอัดมาตรฐาน",
    group: "archive",
    mimeHint: "application/zip",
  },
  rar: {
    ext: "rar",
    label: "RAR",
    shortDesc: "ไฟล์บีบอัด WinRAR",
    group: "archive",
    mimeHint: "application/vnd.rar",
  },
  "7z": {
    ext: "7z",
    label: "7-Zip (.7z)",
    shortDesc: "ไฟล์บีบอัดความหนาแน่นสูง",
    group: "archive",
    mimeHint: "application/x-7z-compressed",
  },
  txt: {
    ext: "txt",
    label: "TXT",
    shortDesc: "ไฟล์ข้อความธรรมดา",
    group: "text",
    mimeHint: "text/plain",
  },
  csv: {
    ext: "csv",
    label: "CSV",
    shortDesc: "ตารางข้อมูลคั่นด้วยจุลภาค",
    group: "text",
    mimeHint: "text/csv",
  },
};

export const EXTENSION_GROUPS: Array<{
  id: ExtensionGroupId;
  title: string;
  description: string;
}> = [
  {
    id: "office",
    title: "เอกสารสำนักงาน",
    description: "PDF, Word, Excel, PowerPoint",
  },
  {
    id: "image",
    title: "รูปภาพที่ปลอดภัย",
    description: "ไม่รวม .svg เพื่อป้องกันสคริปต์แฝง",
  },
  {
    id: "archive",
    title: "ไฟล์บีบอัด",
    description: "สำหรับรวมหลายเอกสารในไฟล์เดียว",
  },
  {
    id: "text",
    title: "ไฟล์ข้อความและข้อมูล",
    description: "ข้อความธรรมดาและตาราง CSV",
  },
];

export interface CategoryUploadPolicy {
  maxFileSizeMb: number;
  maxBatchSizeMb: number;
  maxFilesPerUpload: number;
  allowedExtensions: string[];
}

export type UploadPolicyMap = Record<
  UploadPolicyCategory,
  CategoryUploadPolicy
>;

export interface CategoryBounds {
  minFileSizeMb: number;
  maxFileSizeMb: number;
  minBatchSizeMb: number;
  maxBatchSizeMb: number;
  minFilesPerUpload: number;
  maxFilesPerUpload: number;
  supportsMultiple: boolean;
  selectableExtensions: readonly string[];
  quickSizeOptionsMb: readonly number[];
  quickBatchOptionsMb: readonly number[];
  quickCountOptions: readonly number[];
}

export interface CategoryPreset {
  id: string;
  label: string;
  description: string;
  policy: CategoryUploadPolicy;
}

export interface CategoryDescriptor {
  id: UploadPolicyCategory;
  title: string;
  shortTitle: string;
  description: string;
  whereUsed: string;
  configKey: string;
  bounds: CategoryBounds;
  defaults: CategoryUploadPolicy;
  presets: CategoryPreset[];
}

const IMAGE_ONLY_EXTENSIONS = ["jpg", "jpeg", "png", "webp", "gif"] as const;
const MANUAL_SELECTABLE_EXTENSIONS = [
  "pdf",
  "doc",
  "docx",
  "xls",
  "xlsx",
  "ppt",
  "pptx",
  "zip",
  "jpg",
  "jpeg",
  "png",
  "webp",
] as const;
const DOCUMENT_SELECTABLE_EXTENSIONS = [
  "pdf",
  "doc",
  "docx",
  "xls",
  "xlsx",
  "ppt",
  "pptx",
  "zip",
  "rar",
  "7z",
  "txt",
  "csv",
  "jpg",
  "jpeg",
  "png",
  "webp",
  "gif",
] as const;

export const UPLOAD_POLICY_DESCRIPTORS: Record<
  UploadPolicyCategory,
  CategoryDescriptor
> = {
  documents: {
    id: "documents",
    title: "ไฟล์แนบเอกสาร (บันทึกข้อความ)",
    shortTitle: "เอกสารแนบ (บันทึกข้อความ)",
    description:
      "ใช้กับบันทึกข้อความ คำสั่ง และหนังสือเวียนที่แนบไฟล์ให้ส่วนงานหรือ ปณ. ปลายทาง",
    whereUsed: "หน้าสร้าง/แก้ไขบันทึกข้อความและคำสั่ง",
    configKey: "upload_policy_documents",
    bounds: {
      minFileSizeMb: 1,
      maxFileSizeMb: SAFE_HARD_MAX_BATCH_MB,
      minBatchSizeMb: 1,
      maxBatchSizeMb: SAFE_HARD_MAX_BATCH_MB,
      minFilesPerUpload: 1,
      maxFilesPerUpload: 20,
      supportsMultiple: true,
      selectableExtensions: DOCUMENT_SELECTABLE_EXTENSIONS,
      quickSizeOptionsMb: [5, 10, 20, 30, 45],
      quickBatchOptionsMb: [20, 30, 40, 45],
      quickCountOptions: [5, 10, 15, 20],
    },
    defaults: {
      maxFileSizeMb: 20,
      maxBatchSizeMb: 45,
      maxFilesPerUpload: 10,
      allowedExtensions: [
        "pdf",
        "doc",
        "docx",
        "xls",
        "xlsx",
        "zip",
        "jpg",
        "png",
      ],
    },
    presets: [
      {
        id: "office-standard",
        label: "มาตรฐานสำนักงาน (แนะนำ)",
        description: "20 MB/ไฟล์ · PDF, Word, Excel, ZIP, รูปภาพ",
        policy: {
          maxFileSizeMb: 20,
          maxBatchSizeMb: 45,
          maxFilesPerUpload: 10,
          allowedExtensions: [
            "pdf",
            "doc",
            "docx",
            "xls",
            "xlsx",
            "zip",
            "jpg",
            "png",
          ],
        },
      },
      {
        id: "pdf-strict",
        label: "เฉพาะ PDF",
        description: "15 MB/ไฟล์ · รับเฉพาะไฟล์ .pdf เท่านั้น",
        policy: {
          maxFileSizeMb: 15,
          maxBatchSizeMb: 35,
          maxFilesPerUpload: 5,
          allowedExtensions: ["pdf"],
        },
      },
      {
        id: "full-office",
        label: "รองรับงานครบทุกกลุ่ม",
        description: "30 MB/ไฟล์ · เอกสาร รูปภาพ บีบอัด และ CSV",
        policy: {
          maxFileSizeMb: 30,
          maxBatchSizeMb: 45,
          maxFilesPerUpload: 15,
          allowedExtensions: [
            "pdf",
            "doc",
            "docx",
            "xls",
            "xlsx",
            "ppt",
            "pptx",
            "zip",
            "rar",
            "7z",
            "txt",
            "csv",
            "jpg",
            "jpeg",
            "png",
            "webp",
          ],
        },
      },
    ],
  },
  responses: {
    id: "responses",
    title: "ไฟล์ตอบกลับจากที่ทำการ (ปณ.)",
    shortTitle: "ไฟล์ตอบกลับ ปณ.",
    description:
      "ไฟล์ที่เจ้าหน้าที่ที่ทำการไปรษณีย์อัปโหลดส่งกลับมาเพื่อยืนยันการดำเนินการตามบันทึกข้อความ (เก็บในพื้นที่ส่วนตัว)",
    whereUsed: "หน้าส่งไฟล์ตอบกลับของที่ทำการ (ปณ.)",
    configKey: "upload_policy_responses",
    bounds: {
      minFileSizeMb: 1,
      maxFileSizeMb: SAFE_HARD_MAX_BATCH_MB,
      minBatchSizeMb: 1,
      maxBatchSizeMb: SAFE_HARD_MAX_BATCH_MB,
      minFilesPerUpload: 1,
      maxFilesPerUpload: 1,
      supportsMultiple: false,
      selectableExtensions: DOCUMENT_SELECTABLE_EXTENSIONS,
      quickSizeOptionsMb: [5, 10, 15, 20, 30],
      quickBatchOptionsMb: [20],
      quickCountOptions: [1],
    },
    defaults: {
      maxFileSizeMb: 20,
      maxBatchSizeMb: 20,
      maxFilesPerUpload: 1,
      allowedExtensions: ["pdf"],
    },
    presets: [
      {
        id: "response-pdf-strict",
        label: "เฉพาะ PDF (แนะนำ · ปลอดภัยสูงสุด)",
        description: "20 MB/ไฟล์ · เปิดตรวจบนเว็บได้ทันที พร้อมสแกนสคริปต์ PDF",
        policy: {
          maxFileSizeMb: 20,
          maxBatchSizeMb: 20,
          maxFilesPerUpload: 1,
          allowedExtensions: ["pdf"],
        },
      },
      {
        id: "response-pdf-images",
        label: "PDF + รูปภาพหลักฐาน",
        description: "20 MB/ไฟล์ · PDF, JPG, PNG, WebP (เปิดดูตัวอย่างบนเว็บได้ทั้งหมด)",
        policy: {
          maxFileSizeMb: 20,
          maxBatchSizeMb: 20,
          maxFilesPerUpload: 1,
          allowedExtensions: ["pdf", "jpg", "jpeg", "png", "webp"],
        },
      },
      {
        id: "response-office-standard",
        label: "เอกสารสำนักงานครบชุด",
        description: "25 MB/ไฟล์ · PDF, Word, Excel, รูปภาพ และ ZIP",
        policy: {
          maxFileSizeMb: 25,
          maxBatchSizeMb: 25,
          maxFilesPerUpload: 1,
          allowedExtensions: [
            "pdf",
            "doc",
            "docx",
            "xls",
            "xlsx",
            "zip",
            "jpg",
            "jpeg",
            "png",
          ],
        },
      },
    ],
  },
  manuals: {
    id: "manuals",
    title: "ไฟล์คู่มือระบบงาน",
    shortTitle: "คู่มือระบบงาน",
    description:
      "ไฟล์คู่มือการใช้งานระบบและเอกสารอ้างอิงที่เผยแพร่ในหน้าระบบงานและคู่มือ",
    whereUsed: "หน้าเพิ่ม/แก้ไขระบบงานและคู่มือ (อัปโหลดทีละ 1 ไฟล์)",
    configKey: "upload_policy_manuals",
    bounds: {
      minFileSizeMb: 1,
      maxFileSizeMb: SAFE_HARD_MAX_BATCH_MB,
      minBatchSizeMb: 1,
      maxBatchSizeMb: SAFE_HARD_MAX_BATCH_MB,
      minFilesPerUpload: 1,
      maxFilesPerUpload: 1,
      supportsMultiple: false,
      selectableExtensions: MANUAL_SELECTABLE_EXTENSIONS,
      quickSizeOptionsMb: [5, 10, 20, 30, 45],
      quickBatchOptionsMb: [20],
      quickCountOptions: [1],
    },
    defaults: {
      maxFileSizeMb: 20,
      maxBatchSizeMb: 20,
      maxFilesPerUpload: 1,
      allowedExtensions: ["pdf"],
    },
    presets: [
      {
        id: "pdf-manual",
        label: "คู่มือ PDF มาตรฐาน (แนะนำ)",
        description: "20 MB/ไฟล์ · เปิดอ่านบนเว็บได้ทันที",
        policy: {
          maxFileSizeMb: 20,
          maxBatchSizeMb: 20,
          maxFilesPerUpload: 1,
          allowedExtensions: ["pdf"],
        },
      },
      {
        id: "manual-office",
        label: "คู่มือ + เอกสารสำนักงาน",
        description: "25 MB/ไฟล์ · PDF, Word, Excel, PowerPoint, ZIP",
        policy: {
          maxFileSizeMb: 25,
          maxBatchSizeMb: 25,
          maxFilesPerUpload: 1,
          allowedExtensions: [
            "pdf",
            "doc",
            "docx",
            "xls",
            "xlsx",
            "ppt",
            "pptx",
            "zip",
          ],
        },
      },
    ],
  },
  news: {
    id: "news",
    title: "รูปภาพข่าวประชาสัมพันธ์",
    shortTitle: "รูปภาพข่าวสาร",
    description:
      "ภาพหน้าปกและภาพแกลเลอรีประกอบข่าวประชาสัมพันธ์ (ล็อกเฉพาะไฟล์รูปภาพที่ปลอดภัย)",
    whereUsed: "หน้าสร้าง/แก้ไขข่าวประชาสัมพันธ์",
    configKey: "upload_policy_news",
    bounds: {
      minFileSizeMb: 1,
      maxFileSizeMb: 20,
      minBatchSizeMb: 1,
      maxBatchSizeMb: SAFE_HARD_MAX_BATCH_MB,
      minFilesPerUpload: 1,
      maxFilesPerUpload: 30,
      supportsMultiple: true,
      selectableExtensions: IMAGE_ONLY_EXTENSIONS,
      quickSizeOptionsMb: [3, 5, 10, 15, 20],
      quickBatchOptionsMb: [15, 25, 35, 40, 45],
      quickCountOptions: [10, 15, 20, 30],
    },
    defaults: {
      maxFileSizeMb: 10,
      maxBatchSizeMb: 40,
      maxFilesPerUpload: 20,
      allowedExtensions: ["jpg", "jpeg", "png", "webp", "gif"],
    },
    presets: [
      {
        id: "news-standard",
        label: "ภาพข่าวมาตรฐาน (แนะนำ)",
        description: "10 MB/รูป · รวม 40 MB · สูงสุด 20 รูป",
        policy: {
          maxFileSizeMb: 10,
          maxBatchSizeMb: 40,
          maxFilesPerUpload: 20,
          allowedExtensions: ["jpg", "jpeg", "png", "webp", "gif"],
        },
      },
      {
        id: "news-lightweight",
        label: "ประหยัดพื้นที่ / โหลดเร็ว",
        description: "5 MB/รูป · รวม 25 MB · JPG, PNG, WebP",
        policy: {
          maxFileSizeMb: 5,
          maxBatchSizeMb: 25,
          maxFilesPerUpload: 15,
          allowedExtensions: ["jpg", "jpeg", "png", "webp"],
        },
      },
    ],
  },
  popups: {
    id: "popups",
    title: "รูปภาพป๊อปอัปต้อนรับ",
    shortTitle: "ป๊อปอัปต้อนรับ",
    description:
      "ชุดรูปภาพสไลด์ต้อนรับบนหน้าแรกเว็บไซต์ (ล็อกเฉพาะไฟล์รูปภาพที่ปลอดภัย)",
    whereUsed: "หน้าจัดการป๊อปอัปต้อนรับหน้าแรก (Admin)",
    configKey: "upload_policy_popups",
    bounds: {
      minFileSizeMb: 1,
      maxFileSizeMb: 20,
      minBatchSizeMb: 1,
      maxBatchSizeMb: SAFE_HARD_MAX_BATCH_MB,
      minFilesPerUpload: 1,
      maxFilesPerUpload: 20,
      supportsMultiple: true,
      selectableExtensions: IMAGE_ONLY_EXTENSIONS,
      quickSizeOptionsMb: [3, 5, 10, 15, 20],
      quickBatchOptionsMb: [15, 25, 30, 40, 45],
      quickCountOptions: [6, 10, 12, 16, 20],
    },
    defaults: {
      maxFileSizeMb: 10,
      maxBatchSizeMb: 30,
      maxFilesPerUpload: 12,
      allowedExtensions: ["jpg", "jpeg", "png", "webp", "gif"],
    },
    presets: [
      {
        id: "popup-standard",
        label: "ป๊อปอัปมาตรฐาน (แนะนำ)",
        description: "10 MB/รูป · รวม 30 MB · สูงสุด 12 รูป",
        policy: {
          maxFileSizeMb: 10,
          maxBatchSizeMb: 30,
          maxFilesPerUpload: 12,
          allowedExtensions: ["jpg", "jpeg", "png", "webp", "gif"],
        },
      },
      {
        id: "popup-compact",
        label: "ภาพเบา โหลดไวบนมือถือ",
        description: "5 MB/รูป · รวม 20 MB · สูงสุด 8 รูป (JPG/PNG/WebP)",
        policy: {
          maxFileSizeMb: 5,
          maxBatchSizeMb: 20,
          maxFilesPerUpload: 8,
          allowedExtensions: ["jpg", "jpeg", "png", "webp"],
        },
      },
    ],
  },
};

export const DEFAULT_UPLOAD_POLICIES: UploadPolicyMap = {
  documents: {
    ...UPLOAD_POLICY_DESCRIPTORS.documents.defaults,
    allowedExtensions: [
      ...UPLOAD_POLICY_DESCRIPTORS.documents.defaults.allowedExtensions,
    ],
  },
  responses: {
    ...UPLOAD_POLICY_DESCRIPTORS.responses.defaults,
    allowedExtensions: [
      ...UPLOAD_POLICY_DESCRIPTORS.responses.defaults.allowedExtensions,
    ],
  },
  manuals: {
    ...UPLOAD_POLICY_DESCRIPTORS.manuals.defaults,
    allowedExtensions: [
      ...UPLOAD_POLICY_DESCRIPTORS.manuals.defaults.allowedExtensions,
    ],
  },
  news: {
    ...UPLOAD_POLICY_DESCRIPTORS.news.defaults,
    allowedExtensions: [
      ...UPLOAD_POLICY_DESCRIPTORS.news.defaults.allowedExtensions,
    ],
  },
  popups: {
    ...UPLOAD_POLICY_DESCRIPTORS.popups.defaults,
    allowedExtensions: [
      ...UPLOAD_POLICY_DESCRIPTORS.popups.defaults.allowedExtensions,
    ],
  },
};

function clampInt(
  value: unknown,
  min: number,
  max: number,
  fallback: number,
): number {
  const num =
    typeof value === "number"
      ? Math.round(value)
      : typeof value === "string"
        ? parseInt(value.trim(), 10)
        : NaN;
  if (!Number.isFinite(num)) return fallback;
  return Math.min(max, Math.max(min, num));
}

/**
 * Strictly sanitizes and normalizes a single category policy against
 * its immutable security allowlist and hard upper/lower bounds.
 */
export function sanitizeCategoryPolicy(
  category: UploadPolicyCategory,
  raw: Partial<CategoryUploadPolicy> | null | undefined,
): CategoryUploadPolicy {
  const descriptor = UPLOAD_POLICY_DESCRIPTORS[category];
  const { bounds, defaults } = descriptor;

  const maxFileSizeMb = clampInt(
    raw?.maxFileSizeMb,
    bounds.minFileSizeMb,
    bounds.maxFileSizeMb,
    defaults.maxFileSizeMb,
  );

  const maxFilesPerUpload = bounds.supportsMultiple
    ? clampInt(
        raw?.maxFilesPerUpload,
        bounds.minFilesPerUpload,
        bounds.maxFilesPerUpload,
        defaults.maxFilesPerUpload,
      )
    : 1;

  // For single-file categories, batch size equals single file size;
  // for multi-file categories, batch size is at least maxFileSizeMb and at most maxBatchSizeMb.
  const maxBatchSizeMb = bounds.supportsMultiple
    ? Math.max(
        maxFileSizeMb,
        clampInt(
          raw?.maxBatchSizeMb,
          bounds.minBatchSizeMb,
          bounds.maxBatchSizeMb,
          defaults.maxBatchSizeMb,
        ),
      )
    : maxFileSizeMb;

  const selectableSet = new Set<string>(bounds.selectableExtensions);
  const rawExts = Array.isArray(raw?.allowedExtensions)
    ? raw.allowedExtensions
    : [];

  const deduped: string[] = [];
  for (const item of rawExts) {
    if (typeof item !== "string") continue;
    const clean = item.trim().toLowerCase().replace(/^\./, "");
    if (
      clean &&
      selectableSet.has(clean) &&
      !BLOCKED_DANGEROUS_EXTENSIONS.has(clean) &&
      Object.prototype.hasOwnProperty.call(SAFE_EXTENSION_CATALOG, clean) &&
      !deduped.includes(clean)
    ) {
      deduped.push(clean);
    }
  }

  // Always preserve catalog order for clean UI display and deterministic diffs
  const orderedAllowed = bounds.selectableExtensions.filter((ext) =>
    deduped.includes(ext),
  );

  return {
    maxFileSizeMb,
    maxBatchSizeMb,
    maxFilesPerUpload,
    allowedExtensions:
      orderedAllowed.length > 0
        ? orderedAllowed
        : [...defaults.allowedExtensions],
  };
}

/**
 * Strict validation used by Admin save action so invalid or tampered
 * payloads are rejected with a clear Thai error rather than silently altered.
 */
export function validateCategoryPolicyInput(
  category: UploadPolicyCategory,
  input: unknown,
): CategoryUploadPolicy {
  const descriptor = UPLOAD_POLICY_DESCRIPTORS[category];
  const { bounds } = descriptor;

  if (!input || typeof input !== "object") {
    throw new Error(
      `ข้อมูลนโยบายอัปโหลดของหมวด "${descriptor.title}" ไม่ถูกต้อง`,
    );
  }

  const obj = input as Record<string, unknown>;
  const maxFileSizeMb = Number(obj.maxFileSizeMb);
  if (
    !Number.isInteger(maxFileSizeMb) ||
    maxFileSizeMb < bounds.minFileSizeMb ||
    maxFileSizeMb > bounds.maxFileSizeMb
  ) {
    throw new Error(
      `ขนาดสูงสุดต่อไฟล์ของ "${descriptor.title}" ต้องเป็นจำนวนเต็มระหว่าง ${bounds.minFileSizeMb}–${bounds.maxFileSizeMb} MB`,
    );
  }

  let maxFilesPerUpload = 1;
  let maxBatchSizeMb = maxFileSizeMb;

  if (bounds.supportsMultiple) {
    const rawCount = Number(obj.maxFilesPerUpload);
    if (
      !Number.isInteger(rawCount) ||
      rawCount < bounds.minFilesPerUpload ||
      rawCount > bounds.maxFilesPerUpload
    ) {
      throw new Error(
        `จำนวนไฟล์สูงสุดต่อครั้งของ "${descriptor.title}" ต้องอยู่ระหว่าง ${bounds.minFilesPerUpload}–${bounds.maxFilesPerUpload} ไฟล์`,
      );
    }
    maxFilesPerUpload = rawCount;

    const rawBatch = Number(obj.maxBatchSizeMb);
    if (
      !Number.isInteger(rawBatch) ||
      rawBatch < bounds.minBatchSizeMb ||
      rawBatch > bounds.maxBatchSizeMb
    ) {
      throw new Error(
        `ขนาดรวมสูงสุดต่อครั้งของ "${descriptor.title}" ต้องอยู่ระหว่าง ${bounds.minBatchSizeMb}–${bounds.maxBatchSizeMb} MB`,
      );
    }
    if (rawBatch < maxFileSizeMb) {
      throw new Error(
        `ขนาดรวมสูงสุดต่อครั้งของ "${descriptor.title}" (${rawBatch} MB) ต้องไม่น้อยกว่าขนาดสูงสุดต่อไฟล์ (${maxFileSizeMb} MB)`,
      );
    }
    maxBatchSizeMb = rawBatch;
  }

  if (
    !Array.isArray(obj.allowedExtensions) ||
    obj.allowedExtensions.length === 0
  ) {
    throw new Error(
      `กรุณาเลือกประเภทไฟล์ที่อนุญาตอย่างน้อย 1 ประเภทสำหรับหมวด "${descriptor.title}"`,
    );
  }

  const selectableSet = new Set<string>(bounds.selectableExtensions);
  const cleanedExts: string[] = [];

  for (const rawExt of obj.allowedExtensions) {
    if (typeof rawExt !== "string") {
      throw new Error(`พบนามสกุลไฟล์ที่ไม่ถูกต้องในหมวด "${descriptor.title}"`);
    }
    const clean = rawExt.trim().toLowerCase().replace(/^\./, "");
    if (!clean || BLOCKED_DANGEROUS_EXTENSIONS.has(clean)) {
      throw new Error(
        `ไม่อนุญาตให้เปิดใช้งานนามสกุลไฟล์อันตราย (.${clean || "unknown"})`,
      );
    }
    if (!selectableSet.has(clean)) {
      throw new Error(
        `นามสกุล .${clean} ไม่ได้รับอนุญาตสำหรับหมวด "${descriptor.title}"`,
      );
    }
    if (!cleanedExts.includes(clean)) {
      cleanedExts.push(clean);
    }
  }

  const orderedAllowed = bounds.selectableExtensions.filter((ext) =>
    cleanedExts.includes(ext),
  );

  return {
    maxFileSizeMb,
    maxBatchSizeMb,
    maxFilesPerUpload,
    allowedExtensions: orderedAllowed,
  };
}

/**
 * Helper to build HTML `<input type="file" accept="...">` string from allowed extensions.
 */
export function buildAcceptAttribute(
  allowedExtensions: readonly string[],
): string {
  return allowedExtensions.map((ext) => `.${ext.replace(/^\./, "")}`).join(",");
}

/**
 * Human-readable list of allowed extensions (e.g., ".pdf, .docx, .jpg").
 */
export function formatAllowedExtensionsLabel(
  allowedExtensions: readonly string[],
): string {
  return allowedExtensions
    .map((ext) => `.${ext.replace(/^\./, "").toLowerCase()}`)
    .join(", ");
}

/**
 * Uppercase compact list (e.g., "JPG, PNG, WEBP, GIF").
 */
export function formatAllowedExtensionsUpper(
  allowedExtensions: readonly string[],
): string {
  return allowedExtensions
    .map((ext) => ext.replace(/^\./, "").toUpperCase())
    .join(", ");
}

export function getPolicyBytes(policy: CategoryUploadPolicy) {
  return {
    maxFileBytes: policy.maxFileSizeMb * 1024 * 1024,
    maxBatchBytes: policy.maxBatchSizeMb * 1024 * 1024,
  };
}

export function areCategoryPoliciesEqual(
  a: CategoryUploadPolicy,
  b: CategoryUploadPolicy,
): boolean {
  if (
    a.maxFileSizeMb !== b.maxFileSizeMb ||
    a.maxBatchSizeMb !== b.maxBatchSizeMb ||
    a.maxFilesPerUpload !== b.maxFilesPerUpload ||
    a.allowedExtensions.length !== b.allowedExtensions.length
  ) {
    return false;
  }
  return a.allowedExtensions.every((ext, i) => ext === b.allowedExtensions[i]);
}
