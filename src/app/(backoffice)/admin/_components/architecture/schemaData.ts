export type SchemaDomainId =
  | "core"
  | "documents"
  | "content"
  | "systems"
  | "executives"
  | "governance";

export interface SchemaDomainMeta {
  id: SchemaDomainId;
  label: string;
  shortLabel: string;
  description: string;
  badgeBg: string;
  badgeText: string;
  badgeBorder: string;
  headerBg: string;
  accentHex: string;
  accentDarkHex: string;
}

export interface SchemaColumn {
  name: string;
  type: string;
  isPk?: boolean;
  isFk?: boolean;
  isUnique?: boolean;
  nullable?: boolean;
  defaultValue?: string;
  references?: {
    table: string;
    column: string;
    onDelete: "CASCADE" | "SET NULL" | "NO ACTION";
  };
  description: string;
}

export interface SchemaIndex {
  name: string;
  columns: string[];
  unique?: boolean;
}

export interface SchemaTable {
  name: string;
  thaiTitle: string;
  domain: SchemaDomainId;
  description: string;
  softDelete?: boolean;
  specialNotes?: string[];
  columns: SchemaColumn[];
  indexes?: SchemaIndex[];
}

export interface SchemaRelation {
  id: string;
  fromTable: string;
  fromColumn: string;
  toTable: string;
  toColumn: string;
  label: string;
  cardinality: "1:N" | "0..1:N";
  onDelete: "CASCADE" | "SET NULL" | "NO ACTION";
}

export interface SchemaEnum {
  name: string;
  thaiTitle: string;
  description: string;
  values: Array<{
    value: string;
    label: string;
    tone: "slate" | "sky" | "amber" | "orange" | "rose" | "purple" | "emerald";
  }>;
}

export const SCHEMA_DOMAINS: Record<SchemaDomainId, SchemaDomainMeta> = {
  core: {
    id: "core",
    label: "โครงสร้างองค์กร & ผู้ใช้งาน",
    shortLabel: "องค์กร & ผู้ใช้",
    description: "ส่วนงาน ปข.6 ที่ทำการไปรษณีย์ปลายทาง และบัญชีผู้ใช้งาน RBAC",
    badgeBg: "bg-[#e0f2fe] dark:bg-sky-950/70",
    badgeText: "text-[#0369a1] dark:text-sky-300",
    badgeBorder: "border-[#bae6fd] dark:border-sky-800/80",
    headerBg: "bg-[#e0f2fe]/80 dark:bg-sky-950/60",
    accentHex: "#0284c7",
    accentDarkHex: "#38bdf8",
  },
  documents: {
    id: "documents",
    label: "งานสารบรรณ & การรับทราบ",
    shortLabel: "สารบรรณ & ปณ.",
    description: "บันทึกข้อความ คำสั่ง ไฟล์แนบ ลิงก์ และการส่งไฟล์ตอบกลับจาก ปณ.",
    badgeBg: "bg-[#ffedd5] dark:bg-orange-950/70",
    badgeText: "text-[#c2410c] dark:text-orange-300",
    badgeBorder: "border-[#fed7aa] dark:border-orange-800/80",
    headerBg: "bg-[#ffedd5]/80 dark:bg-orange-950/60",
    accentHex: "#ea580c",
    accentDarkHex: "#fb923c",
  },
  content: {
    id: "content",
    label: "ข่าวสาร & ป๊อปอัปหน้าแรก",
    shortLabel: "ข่าว & ป๊อปอัป",
    description: "ข่าวประชาสัมพันธ์ แกลเลอรีภาพ และป๊อปอัปต้อนรับหน้าแรก",
    badgeBg: "bg-[#f3e8ff] dark:bg-purple-950/70",
    badgeText: "text-[#7e22ce] dark:text-purple-300",
    badgeBorder: "border-[#e9d5ff] dark:border-purple-800/80",
    headerBg: "bg-[#f3e8ff]/80 dark:bg-purple-950/60",
    accentHex: "#9333ea",
    accentDarkHex: "#c084fc",
  },
  systems: {
    id: "systems",
    label: "ระบบงาน คู่มือ & สมุดโทรศัพท์",
    shortLabel: "คู่มือ & เบอร์โทร",
    description: "หมวดหมู่ระบบงาน คู่มือปฏิบัติงาน และสมุดหมายเลขโทรศัพท์ ปข.6",
    badgeBg: "bg-[#ccfbf1] dark:bg-teal-950/70",
    badgeText: "text-[#0f766e] dark:text-teal-300",
    badgeBorder: "border-[#99f6e4] dark:border-teal-800/80",
    headerBg: "bg-[#ccfbf1]/80 dark:bg-teal-950/60",
    accentHex: "#0d9488",
    accentDarkHex: "#2dd4bf",
  },
  executives: {
    id: "executives",
    label: "ทำเนียบผู้บริหาร ปข.6",
    shortLabel: "ทำเนียบผู้บริหาร",
    description: "โครงสร้างตำแหน่งผู้บริหารและทำเนียบผู้บริหารประจำหน้าแรก",
    badgeBg: "bg-[#fce7f3] dark:bg-pink-950/70",
    badgeText: "text-[#be185d] dark:text-pink-300",
    badgeBorder: "border-[#fbcfe8] dark:border-pink-800/80",
    headerBg: "bg-[#fce7f3]/80 dark:bg-pink-950/60",
    accentHex: "#db2777",
    accentDarkHex: "#f472b6",
  },
  governance: {
    id: "governance",
    label: "ตั้งค่าระบบ & Audit Log",
    shortLabel: "ตั้งค่า & Audit",
    description: "ค่าตั้งค่าระบบ นโยบายอัปโหลดไฟล์ และประวัติการทำรายการทั้งหมด",
    badgeBg: "bg-[#fef3c7] dark:bg-amber-950/70",
    badgeText: "text-[#b45309] dark:text-amber-300",
    badgeBorder: "border-[#fde68a] dark:border-amber-800/80",
    headerBg: "bg-[#fef3c7]/80 dark:bg-amber-950/60",
    accentHex: "#d97706",
    accentDarkHex: "#fbbf24",
  },
};

export const SCHEMA_DOMAIN_ORDER: SchemaDomainId[] = [
  "core",
  "documents",
  "content",
  "systems",
  "executives",
  "governance",
];

export const SCHEMA_ENUMS: SchemaEnum[] = [
  {
    name: "user_role",
    thaiTitle: "ระดับสิทธิ์ผู้ใช้งาน (RBAC)",
    description: "กำหนดสิทธิ์การเข้าถึงเมนู การจัดการข้อมูล และขอบเขตการมองเห็นในระบบ",
    values: [
      { value: "admin", label: "ผู้ดูแลระบบส่วนกลาง (เข้าถึงได้ทุกส่วน)", tone: "sky" },
      { value: "department_user", label: "เจ้าหน้าที่ส่วนงาน ปข.6 (จำกัดตาม department_id)", tone: "purple" },
      { value: "local_po_user", label: "เจ้าหน้าที่ ปณ. ปลายทาง (รับทราบ/ส่งไฟล์ตอบกลับ)", tone: "amber" },
    ],
  },
  {
    name: "doc_priority",
    thaiTitle: "ชั้นความเร็วเอกสาร",
    description: "ระบุระดับความเร่งด่วนของบันทึกข้อความและคำสั่งตามมาตรฐานงานสารบรรณ",
    values: [
      { value: "normal", label: "ปกติ", tone: "slate" },
      { value: "urgent", label: "ด่วน", tone: "sky" },
      { value: "very_urgent", label: "ด่วนมาก", tone: "orange" },
      { value: "most_urgent", label: "ด่วนที่สุด", tone: "rose" },
    ],
  },
  {
    name: "doc_response_type",
    thaiTitle: "รูปแบบการตอบกลับเอกสาร",
    description: "กำหนดรูปแบบการดำเนินการของ ปณ. ปลายทาง (ไม่ระบุ / ส่งไฟล์ตอบกลับ / โปรดทราบ)",
    values: [
      { value: "none", label: "ไม่ระบุ (เอกสารแจ้งเวียนทั่วไป ไม่ติดตามผล)", tone: "slate" },
      { value: "file_response", label: "ส่งไฟล์ตอบกลับ (แนบไฟล์ PDF / เอกสาร)", tone: "sky" },
      { value: "acknowledge_only", label: "โปรดทราบ (กดปุ่มรับทราบในระบบ)", tone: "emerald" },
    ],
  },
  {
    name: "executive_branch",
    thaiTitle: "สายบังคับบัญชาทำเนียบผู้บริหาร",
    description: "กำหนดตำแหน่งการจัดวางบนผังโครงสร้างทำเนียบผู้บริหาร ปข.6 หน้าแรก",
    values: [
      { value: "top", label: "ผู้อำนวยการฝ่ายไปรษณีย์เขต 6 (ฝปข.6)", tone: "sky" },
      { value: "left_lead", label: "หัวหน้าสายปฏิบัติการ (ผช.ฝปข.6 ป)", tone: "emerald" },
      { value: "left", label: "ส่วนงานสายปฏิบัติการ (ผรป./ผกง./ผอบ./ผทพ.)", tone: "slate" },
      { value: "right_lead", label: "หัวหน้าสายธุรกิจ/สนับสนุน (ผช.ฝปข.6 ธ)", tone: "purple" },
      { value: "right", label: "ส่วนงานสายธุรกิจ (ผทข./ผตล./ผบค.)", tone: "slate" },
      { value: "bottom", label: "หัวหน้าไปรษณีย์จังหวัด / ศูนย์ไปรษณีย์ (หน.ปจ./หน.ศป.)", tone: "amber" },
      { value: "other", label: "ตำแหน่งเพิ่มเติมอื่น ๆ", tone: "slate" },
    ],
  },
];

export const SCHEMA_TABLES: SchemaTable[] = [
  // Row 0: Core & Governance
  {
    name: "departments",
    thaiTitle: "ส่วนงาน ปข.6",
    domain: "core",
    description:
      "ตารางส่วนงานหลักของสำนักงานไปรษณีย์เขต 6 (เช่น รป., ทข., ตล., อบ., บค., ทพ., กง.) ใช้แบ่งสิทธิ์ข้อมูล (Department Isolation)",
    columns: [
      { name: "id", type: "SERIAL", isPk: true, description: "รหัสอ้างอิงส่วนงาน" },
      { name: "code", type: "VARCHAR(10)", isUnique: true, description: "รหัสย่อส่วนงาน เช่น รป., ทข." },
      { name: "name", type: "VARCHAR(100)", description: "ชื่อเต็มส่วนงาน" },
      { name: "is_active", type: "BOOLEAN", nullable: true, defaultValue: "true", description: "สถานะเปิดใช้งาน" },
      { name: "created_at", type: "TIMESTAMP(6)", nullable: true, defaultValue: "now()", description: "วันเวลาที่สร้าง" },
    ],
    indexes: [{ name: "departments_code_key", columns: ["code"], unique: true }],
  },
  {
    name: "users",
    thaiTitle: "ผู้ใช้งานระบบ",
    domain: "core",
    description:
      "ศูนย์กลางบัญชีผู้ใช้งานทุกบทบาท (Admin, ส่วนงาน, ปณ.ปลายทาง) รองรับการยืนยันตัวตนด้วย bcrypt + NextAuth JWT",
    columns: [
      { name: "id", type: "SERIAL", isPk: true, description: "รหัสผู้ใช้งาน" },
      { name: "username", type: "VARCHAR(50)", isUnique: true, description: "ชื่อผู้ใช้สำหรับเข้าสู่ระบบ" },
      { name: "password_hash", type: "VARCHAR(255)", description: "รหัสผ่านที่เข้ารหัสด้วย bcrypt" },
      { name: "full_name", type: "VARCHAR(100)", description: "ชื่อ-นามสกุลผู้ใช้งาน" },
      { name: "phone_number", type: "VARCHAR(50)", nullable: true, description: "หมายเลขโทรศัพท์ติดต่อ" },
      { name: "role", type: "user_role", nullable: true, defaultValue: "department_user", description: "บทบาทสิทธิ์ผู้ใช้งาน" },
      {
        name: "department_id",
        type: "INT",
        isFk: true,
        nullable: true,
        references: { table: "departments", column: "id", onDelete: "SET NULL" },
        description: "สังกัดส่วนงาน (สำหรับ department_user)",
      },
      {
        name: "local_po_id",
        type: "INT",
        isFk: true,
        nullable: true,
        references: { table: "local_pos", column: "id", onDelete: "SET NULL" },
        description: "สังกัด ปณ. ปลายทาง (สำหรับ local_po_user)",
      },
      { name: "theme_preference", type: "VARCHAR(20)", nullable: true, defaultValue: "'light'", description: "ธีมที่เลือก (light / dark)" },
      { name: "is_active", type: "BOOLEAN", nullable: true, defaultValue: "true", description: "สถานะการใช้งานบัญชี" },
      { name: "created_at", type: "TIMESTAMP(6)", nullable: true, defaultValue: "now()", description: "วันเวลาที่สร้างบัญชี" },
    ],
    indexes: [{ name: "users_username_key", columns: ["username"], unique: true }],
  },
  {
    name: "local_pos",
    thaiTitle: "ที่ทำการไปรษณีย์ปลายทาง",
    domain: "core",
    description:
      "รายชื่อที่ทำการไปรษณีย์ในสังกัดเขต 6 สำหรับกำหนดเป้าหมายส่งบันทึกข้อความและติดตามการส่งไฟล์ตอบกลับ",
    columns: [
      { name: "id", type: "SERIAL", isPk: true, description: "รหัสที่ทำการ ปณ." },
      { name: "po_code", type: "VARCHAR(10)", isUnique: true, description: "รหัสที่ทำการ / รหัสไปรษณีย์" },
      { name: "name", type: "VARCHAR(100)", description: "ชื่อที่ทำการ เช่น ปณ.แม่สอด" },
      { name: "province", type: "VARCHAR(100)", nullable: true, description: "จังหวัดในเขต 6" },
      { name: "postcode", type: "VARCHAR(10)", nullable: true, description: "รหัสไปรษณีย์" },
      { name: "contact_info", type: "VARCHAR(255)", nullable: true, description: "ข้อมูลติดต่อ/โทรศัพท์" },
      { name: "is_active", type: "BOOLEAN", nullable: true, defaultValue: "true", description: "สถานะเปิดใช้งาน" },
      { name: "created_at", type: "TIMESTAMP(6)", nullable: true, defaultValue: "now()", description: "วันเวลาที่สร้าง" },
    ],
    indexes: [{ name: "local_pos_po_code_key", columns: ["po_code"], unique: true }],
  },
  {
    name: "audit_logs",
    thaiTitle: "ประวัติการใช้งานระบบ",
    domain: "governance",
    description:
      "บันทึกกิจกรรมสำคัญทุกการสร้าง แก้ไข ลบ กู้คืน และส่งไฟล์ตอบกลับ พร้อมข้อมูล JSONB และ IP Address",
    columns: [
      { name: "id", type: "SERIAL", isPk: true, description: "รหัส Log" },
      {
        name: "user_id",
        type: "INT",
        isFk: true,
        nullable: true,
        references: { table: "users", column: "id", onDelete: "SET NULL" },
        description: "ผู้กระทำรายการ",
      },
      { name: "action", type: "VARCHAR(50)", description: "ประเภทการกระทำ เช่น CREATE_DOCUMENT" },
      { name: "table_name", type: "VARCHAR(50)", description: "ชื่อตารางที่ได้รับผลกระทบ" },
      { name: "record_id", type: "INT", nullable: true, description: "รหัสเรคคอร์ดที่เกี่ยวข้อง" },
      { name: "details", type: "JSONB", nullable: true, description: "รายละเอียดเพิ่มเติมในรูป JSON" },
      { name: "ip_address", type: "VARCHAR(45)", nullable: true, description: "IP Address ของผู้เรียกใช้งาน" },
      { name: "created_at", type: "TIMESTAMP(6)", nullable: true, defaultValue: "now()", description: "วันเวลาที่เกิดรายการ" },
    ],
  },
  {
    name: "system_configs",
    thaiTitle: "ค่าตั้งค่าระบบ & อัปโหลด",
    domain: "governance",
    description:
      "เก็บคู่ Key-Value การตั้งค่าส่วนกลาง เช่น นโยบายอัปโหลดไฟล์ทั้ง 5 หมวด (upload_policy_*) ในรูปแบบ JSON",
    columns: [
      { name: "id", type: "SERIAL", isPk: true, description: "รหัสการตั้งค่า" },
      { name: "config_key", type: "VARCHAR(50)", isUnique: true, description: "คีย์การตั้งค่า เช่น upload_policy_documents" },
      { name: "config_value", type: "TEXT", description: "ค่าการตั้งค่า (String หรือ JSON)" },
      { name: "description", type: "TEXT", nullable: true, description: "คำอธิบายการตั้งค่า" },
    ],
    indexes: [{ name: "system_configs_config_key_key", columns: ["config_key"], unique: true }],
  },

  // Row 1: Documents & Content primary entities
  {
    name: "document_types",
    thaiTitle: "ประเภทบันทึก/เอกสาร",
    domain: "documents",
    description: "หมวดประเภทเอกสารสารบรรณ เช่น คำสั่ง, บันทึกข้อความ, หนังสือเวียน (ผู้ดูแลเพิ่ม/แก้ไขได้)",
    columns: [
      { name: "id", type: "SERIAL", isPk: true, description: "รหัสประเภทเอกสาร" },
      { name: "name", type: "VARCHAR(100)", description: "ชื่อประเภทเอกสาร" },
      { name: "is_active", type: "BOOLEAN", nullable: true, defaultValue: "true", description: "สถานะเปิดใช้งาน" },
      { name: "created_at", type: "TIMESTAMP(6)", nullable: true, defaultValue: "now()", description: "วันเวลาที่สร้าง" },
    ],
  },
  {
    name: "documents",
    thaiTitle: "บันทึกข้อความและคำสั่ง",
    domain: "documents",
    description:
      "ตารางหลักงานสารบรรณ เก็บเลขที่หนังสือ ชื่อเรื่อง ลงวันที่ กำหนดส่ง ชั้นความเร็ว สถานะเผยแพร่ และรองรับ Soft Delete (ถังขยะ)",
    softDelete: true,
    specialNotes: [
      "ใช้ Soft Delete ผ่านคอลัมน์ deleted_at เพื่อให้ผู้ดูแลกู้คืนจากถังขยะได้ก่อนลบถาวร",
      "มี Composite Index สำหรับปฏิทินติดตามกำหนดส่งงาน (due_date) แยกตามส่วนงาน",
    ],
    columns: [
      { name: "id", type: "SERIAL", isPk: true, description: "รหัสเอกสาร" },
      { name: "doc_no", type: "VARCHAR(50)", nullable: true, description: "เลขที่เอกสาร / เลขที่บันทึก" },
      { name: "title", type: "TEXT", description: "ชื่อเรื่องเอกสาร" },
      { name: "doc_date", type: "DATE", nullable: true, defaultValue: "CURRENT_DATE", description: "ลงวันที่เอกสาร" },
      { name: "due_date", type: "DATE", nullable: true, description: "วันที่กำหนดส่งงาน (ถ้ามี)" },
      {
        name: "department_id",
        type: "INT",
        isFk: true,
        nullable: true,
        references: { table: "departments", column: "id", onDelete: "NO ACTION" },
        description: "ส่วนงานเจ้าของเรื่อง",
      },
      {
        name: "doc_type_id",
        type: "INT",
        isFk: true,
        nullable: true,
        references: { table: "document_types", column: "id", onDelete: "NO ACTION" },
        description: "ประเภทบันทึก/คำสั่ง",
      },
      { name: "content", type: "TEXT", nullable: true, description: "รายละเอียดเนื้อหา (Sanitized HTML)" },
      { name: "contact_phone", type: "VARCHAR(50)", nullable: true, description: "เบอร์โทรผู้ประสานงาน" },
      { name: "is_published", type: "BOOLEAN", nullable: true, defaultValue: "false", description: "สถานะเผยแพร่เอกสาร" },
      { name: "priority", type: "doc_priority", nullable: true, defaultValue: "normal", description: "ชั้นความเร็วเอกสาร" },
      { name: "response_type", type: "doc_response_type", defaultValue: "none", description: "รูปแบบการตอบกลับของ ปณ. (ไม่ระบุ / ส่งไฟล์ตอบกลับ / โปรดทราบ)" },
      { name: "is_pinned", type: "BOOLEAN", nullable: true, defaultValue: "false", description: "ปักหมุดแสดงด้านบน" },
      {
        name: "created_by",
        type: "INT",
        isFk: true,
        nullable: true,
        references: { table: "users", column: "id", onDelete: "NO ACTION" },
        description: "ผู้จัดทำเอกสาร",
      },
      { name: "created_at", type: "TIMESTAMP(6)", nullable: true, defaultValue: "now()", description: "วันเวลาที่สร้าง" },
      { name: "updated_at", type: "TIMESTAMP(6)", nullable: true, defaultValue: "now()", description: "วันเวลาที่แก้ไขล่าสุด" },
      { name: "deleted_at", type: "TIMESTAMP(6)", nullable: true, description: "วันเวลาที่ย้ายลงถังขยะ (Soft Delete)" },
    ],
    indexes: [
      { name: "idx_documents_deleted_due_date", columns: ["deleted_at", "due_date"] },
      { name: "idx_documents_dept_deleted_due_date", columns: ["department_id", "deleted_at", "due_date"] },
      { name: "idx_documents_deleted_response_due", columns: ["deleted_at", "response_type", "due_date"] },
    ],
  },
  {
    name: "document_acknowledgements",
    thaiTitle: "การรับทราบและไฟล์ตอบกลับ ปณ.",
    domain: "documents",
    description:
      "ตารางเชื่อมโยงแบบ M:N ระหว่างเอกสารกับที่ทำการ ปณ. ปลายทาง พร้อมเก็บไฟล์ PDF ตอบกลับและค่า SHA-256 Checksum",
    specialNotes: [
      "Unique Constraint (document_id, local_po_id) ป้องกันการสร้างรายการส่งซ้ำให้ ปณ. เดียวกัน",
      "เก็บค่า SHA-256 ของไฟล์ตอบกลับ PDF ใน storage/responses เพื่อตรวจสอบความสมบูรณ์ของไฟล์",
    ],
    columns: [
      { name: "id", type: "SERIAL", isPk: true, description: "รหัสรายการรับทราบ" },
      {
        name: "document_id",
        type: "INT",
        isFk: true,
        nullable: true,
        references: { table: "documents", column: "id", onDelete: "CASCADE" },
        description: "เอกสารอ้างอิง",
      },
      {
        name: "local_po_id",
        type: "INT",
        isFk: true,
        nullable: true,
        references: { table: "local_pos", column: "id", onDelete: "CASCADE" },
        description: "ที่ทำการ ปณ. เป้าหมาย",
      },
      {
        name: "acknowledged_by",
        type: "INT",
        isFk: true,
        nullable: true,
        references: { table: "users", column: "id", onDelete: "SET NULL" },
        description: "เจ้าหน้าที่ผู้กดรับทราบ/ส่งไฟล์",
      },
      { name: "acknowledged_at", type: "TIMESTAMP(6)", nullable: true, description: "วันเวลาที่รับทราบ/ส่งไฟล์" },
      { name: "is_acknowledged", type: "BOOLEAN", nullable: true, defaultValue: "false", description: "สถานะดำเนินการแล้ว" },
      { name: "response_file_name", type: "VARCHAR(255)", nullable: true, description: "ชื่อไฟล์ PDF ตอบกลับ" },
      { name: "response_file_url", type: "TEXT", nullable: true, description: "URL ไฟล์ตอบกลับ (/api/files/responses/...)" },
      { name: "response_file_size_kb", type: "INT", nullable: true, description: "ขนาดไฟล์ตอบกลับ (KB)" },
      { name: "response_file_sha256", type: "VARCHAR(64)", nullable: true, description: "ค่าแฮช SHA-256 ตรวจสอบไฟล์" },
      { name: "response_note", type: "VARCHAR(500)", nullable: true, description: "หมายเหตุประกอบการส่งไฟล์" },
    ],
    indexes: [
      { name: "document_acknowledgements_document_id_local_po_id_key", columns: ["document_id", "local_po_id"], unique: true },
      { name: "idx_doc_ack_po_status", columns: ["local_po_id", "is_acknowledged"] },
      { name: "idx_doc_ack_response_url", columns: ["response_file_url"] },
    ],
  },
  {
    name: "news",
    thaiTitle: "ข่าวประชาสัมพันธ์",
    domain: "content",
    description: "ข่าวสารและกิจกรรมของ ปข.6 แสดงบนหน้าแรกและหลังบ้าน รองรับภาพหน้าปกและ Soft Delete",
    softDelete: true,
    specialNotes: ["ใช้ Soft Delete ผ่านคอลัมน์ deleted_at เพื่อรองรับถังขยะผู้ดูแลระบบ"],
    columns: [
      { name: "id", type: "SERIAL", isPk: true, description: "รหัสข่าว" },
      { name: "title", type: "VARCHAR(255)", description: "พาดหัวข่าวประชาสัมพันธ์" },
      { name: "content", type: "TEXT", description: "เนื้อหาข่าว (Sanitized HTML)" },
      { name: "cover_image_url", type: "TEXT", nullable: true, description: "URL ภาพหน้าปกข่าว" },
      {
        name: "department_id",
        type: "INT",
        isFk: true,
        nullable: true,
        references: { table: "departments", column: "id", onDelete: "SET NULL" },
        description: "ส่วนงานเจ้าของข่าว",
      },
      {
        name: "created_by",
        type: "INT",
        isFk: true,
        nullable: true,
        references: { table: "users", column: "id", onDelete: "NO ACTION" },
        description: "ผู้เผยแพร่ข่าว",
      },
      { name: "is_published", type: "BOOLEAN", nullable: true, defaultValue: "false", description: "สถานะเผยแพร่" },
      { name: "created_at", type: "TIMESTAMP(6)", nullable: true, defaultValue: "now()", description: "วันเวลาที่สร้าง" },
      { name: "deleted_at", type: "TIMESTAMP(6)", nullable: true, description: "วันเวลาที่ย้ายลงถังขยะ" },
    ],
  },
  {
    name: "welcome_popups",
    thaiTitle: "ป๊อปอัปต้อนรับหน้าแรก",
    domain: "content",
    description:
      "จัดการชุดข้อความและภาพต้อนรับบนหน้าแรก (Landing Page) สามารถสร้างไว้หลายชุดและเปิดใช้งานได้ทีละ 1 ชุด",
    specialNotes: [
      "มี PostgreSQL Trigger (trg_single_active_welcome_popup) บังคับให้เปิดใช้งาน is_active = true ได้เพียง 1 ชุดเสมอ",
    ],
    columns: [
      { name: "id", type: "SERIAL", isPk: true, description: "รหัสชุดป๊อปอัป" },
      { name: "title", type: "VARCHAR(255)", description: "หัวข้อหลักป๊อปอัป" },
      { name: "subtitle", type: "VARCHAR(255)", nullable: true, description: "หัวข้อรอง / ตำแหน่ง" },
      { name: "details", type: "TEXT", description: "ข้อความรายละเอียด (Sanitized HTML)" },
      { name: "is_active", type: "BOOLEAN", defaultValue: "false", description: "เปิดแสดงผลบนหน้าแรก (Active ได้ 1 ชุด)" },
      {
        name: "created_by",
        type: "INT",
        isFk: true,
        nullable: true,
        references: { table: "users", column: "id", onDelete: "SET NULL" },
        description: "ผู้สร้างชุดป๊อปอัป",
      },
      {
        name: "updated_by",
        type: "INT",
        isFk: true,
        nullable: true,
        references: { table: "users", column: "id", onDelete: "SET NULL" },
        description: "ผู้แก้ไขล่าสุด",
      },
      { name: "created_at", type: "TIMESTAMP(6)", defaultValue: "now()", description: "วันเวลาที่สร้าง" },
      { name: "updated_at", type: "TIMESTAMP(6)", defaultValue: "now()", description: "วันเวลาที่แก้ไขล่าสุด" },
    ],
    indexes: [{ name: "idx_welcome_popups_active_updated", columns: ["is_active", "updated_at DESC"] }],
  },

  // Row 2: Child Detail Tables & System Categories
  {
    name: "document_files",
    thaiTitle: "ไฟล์แนบเอกสาร",
    domain: "documents",
    description: "เก็บรายการไฟล์แนบของบันทึกข้อความ (1 เอกสารแนบได้หลายไฟล์) จัดเก็บจริงใน storage/documents",
    columns: [
      { name: "id", type: "SERIAL", isPk: true, description: "รหัสไฟล์แนบ" },
      {
        name: "document_id",
        type: "INT",
        isFk: true,
        nullable: true,
        references: { table: "documents", column: "id", onDelete: "CASCADE" },
        description: "เอกสารเจ้าของไฟล์",
      },
      { name: "file_name", type: "VARCHAR(255)", description: "ชื่อไฟล์สำหรับแสดงผล" },
      { name: "file_url", type: "TEXT", description: "URL ดาวน์โหลด (/api/files/documents/...)" },
      { name: "file_size_kb", type: "INT", nullable: true, description: "ขนาดไฟล์ (KB)" },
      { name: "created_at", type: "TIMESTAMP(6)", nullable: true, defaultValue: "now()", description: "วันเวลาที่อัปโหลด" },
    ],
  },
  {
    name: "document_links",
    thaiTitle: "ลิงก์แนบเอกสาร",
    domain: "documents",
    description: "เก็บลิงก์ภายนอกหรือแบบฟอร์มออนไลน์ที่แนบมากับบันทึกข้อความ (1 เอกสารมีได้หลายลิงก์)",
    columns: [
      { name: "id", type: "SERIAL", isPk: true, description: "รหัสลิงก์แนบ" },
      {
        name: "document_id",
        type: "INT",
        isFk: true,
        nullable: true,
        references: { table: "documents", column: "id", onDelete: "CASCADE" },
        description: "เอกสารเจ้าของลิงก์",
      },
      { name: "link_title", type: "VARCHAR(255)", nullable: true, description: "ชื่อแสดงผลของลิงก์" },
      { name: "link_url", type: "TEXT", description: "URL ปลายทาง" },
      { name: "created_at", type: "TIMESTAMP(6)", nullable: true, defaultValue: "now()", description: "วันเวลาที่เพิ่ม" },
    ],
  },
  {
    name: "system_categories",
    thaiTitle: "หมวดหมู่ระบบงาน",
    domain: "systems",
    description: "หมวดหมู่สำหรับจัดกลุ่มลิงก์ระบบงานและคู่มือปฏิบัติงาน ผูกกับส่วนงาน ปข.6",
    columns: [
      { name: "id", type: "SERIAL", isPk: true, description: "รหัสหมวดหมู่" },
      { name: "name", type: "VARCHAR(100)", description: "ชื่อหมวดหมู่ระบบงาน" },
      {
        name: "department_id",
        type: "INT",
        isFk: true,
        nullable: true,
        references: { table: "departments", column: "id", onDelete: "CASCADE" },
        description: "ส่วนงานผู้ดูแลหมวดหมู่",
      },
      { name: "display_order", type: "INT", nullable: true, defaultValue: "0", description: "ลำดับการแสดงผล" },
      { name: "created_at", type: "TIMESTAMP(6)", nullable: true, defaultValue: "now()", description: "วันเวลาที่สร้าง" },
    ],
  },
  {
    name: "news_images",
    thaiTitle: "แกลเลอรีรูปภาพข่าว",
    domain: "content",
    description: "เก็บรูปภาพประกอบข่าวหลายภาพต่อ 1 ข่าว รองรับการกำหนดภาพหน้าปกและเรียงลำดับ",
    columns: [
      { name: "id", type: "SERIAL", isPk: true, description: "รหัสรูปภาพข่าว" },
      {
        name: "news_id",
        type: "INT",
        isFk: true,
        references: { table: "news", column: "id", onDelete: "CASCADE" },
        description: "ข่าวเจ้าของรูปภาพ",
      },
      { name: "image_url", type: "TEXT", description: "URL รูปภาพ (/api/files/news/...)" },
      { name: "file_name", type: "VARCHAR(255)", description: "ชื่อไฟล์ดั้งเดิม" },
      { name: "file_size_kb", type: "INT", nullable: true, description: "ขนาดไฟล์ (KB)" },
      { name: "caption", type: "VARCHAR(255)", nullable: true, description: "คำบรรยายใต้ภาพ" },
      { name: "display_order", type: "INT", nullable: true, defaultValue: "0", description: "ลำดับการแสดงภาพ" },
      { name: "is_cover", type: "BOOLEAN", nullable: true, defaultValue: "false", description: "ระบุเป็นภาพหน้าปกหลัก" },
      { name: "created_at", type: "TIMESTAMP(6)", nullable: true, defaultValue: "now()", description: "วันเวลาที่อัปโหลด" },
    ],
    indexes: [
      { name: "idx_news_images_news_id", columns: ["news_id"] },
      { name: "idx_news_images_is_cover", columns: ["news_id", "is_cover"] },
    ],
  },
  {
    name: "welcome_popup_images",
    thaiTitle: "รูปภาพป๊อปอัปต้อนรับ",
    domain: "content",
    description: "เก็บรูปภาพสไลด์/ประกอบในแต่ละชุด Welcome Popup จัดเก็บใน storage/popups",
    columns: [
      { name: "id", type: "SERIAL", isPk: true, description: "รหัสรูปภาพป๊อปอัป" },
      {
        name: "popup_id",
        type: "INT",
        isFk: true,
        references: { table: "welcome_popups", column: "id", onDelete: "CASCADE" },
        description: "ชุดป๊อปอัปเจ้าของภาพ",
      },
      { name: "image_url", type: "TEXT", description: "URL รูปภาพ (/api/files/popups/...)" },
      { name: "file_name", type: "VARCHAR(255)", description: "ชื่อไฟล์ดั้งเดิม" },
      { name: "file_size_kb", type: "INT", nullable: true, description: "ขนาดไฟล์ (KB)" },
      { name: "alt_text", type: "VARCHAR(255)", nullable: true, description: "ข้อความอธิบายภาพ (Alt)" },
      { name: "display_order", type: "INT", defaultValue: "0", description: "ลำดับการแสดงผล" },
      { name: "created_at", type: "TIMESTAMP(6)", defaultValue: "now()", description: "วันเวลาที่อัปโหลด" },
    ],
    indexes: [{ name: "idx_welcome_popup_images_url", columns: ["image_url"] }],
  },

  // Row 3: Executives, Systems Manuals & Office Contacts
  {
    name: "executive_positions",
    thaiTitle: "ตำแหน่งทำเนียบผู้บริหาร",
    domain: "executives",
    description:
      "ข้อมูลอ้างอิงตำแหน่งผู้บริหารมาตรฐาน 12 ตำแหน่ง (เช่น ฝปข.6, ผช.ฝปข.6, ผรป., หน.ปจ.) และตำแหน่งที่กำหนดเอง",
    columns: [
      { name: "id", type: "SERIAL", isPk: true, description: "รหัสตำแหน่ง" },
      { name: "code", type: "VARCHAR(50)", isUnique: true, description: "ชื่อย่อตำแหน่ง เช่น ฝปข.6" },
      { name: "full_title", type: "VARCHAR(255)", nullable: true, description: "ชื่อเต็มตำแหน่ง" },
      { name: "branch", type: "executive_branch", defaultValue: "other", description: "สายบังคับบัญชาบนผัง" },
      { name: "display_order", type: "INT", defaultValue: "0", description: "ลำดับการแสดงในสายงาน" },
      { name: "is_system", type: "BOOLEAN", defaultValue: "false", description: "ตำแหน่งมาตรฐานระบบ (ห้ามลบ)" },
      { name: "is_active", type: "BOOLEAN", defaultValue: "true", description: "สถานะเปิดใช้งาน" },
      { name: "created_at", type: "TIMESTAMP(6)", defaultValue: "now()", description: "วันเวลาที่สร้าง" },
      { name: "updated_at", type: "TIMESTAMP(6)", defaultValue: "now()", description: "วันเวลาที่แก้ไขล่าสุด" },
    ],
    indexes: [
      { name: "executive_positions_code_key", columns: ["code"], unique: true },
      { name: "idx_executive_positions_branch_order", columns: ["branch", "display_order"] },
    ],
  },
  {
    name: "executives",
    thaiTitle: "ทำเนียบผู้บริหาร ปข.6",
    domain: "executives",
    description: "รายชื่อผู้บริหาร รูปถ่าย ตำแหน่ง และหน้าที่ความรับผิดชอบ สำหรับแสดงบนผังทำเนียบผู้บริหารหน้าแรก",
    columns: [
      { name: "id", type: "SERIAL", isPk: true, description: "รหัสผู้บริหาร" },
      { name: "full_name", type: "VARCHAR(150)", description: "ชื่อ-นามสกุลผู้บริหาร" },
      { name: "position_title", type: "VARCHAR(150)", defaultValue: "''", description: "ชื่อตำแหน่งที่แสดงผล" },
      { name: "branch", type: "executive_branch", defaultValue: "left", description: "สายบังคับบัญชา" },
      {
        name: "position_id",
        type: "INT",
        isFk: true,
        nullable: true,
        references: { table: "executive_positions", column: "id", onDelete: "SET NULL" },
        description: "อ้างอิงตำแหน่งมาตรฐาน",
      },
      { name: "image_url", type: "TEXT", nullable: true, description: "URL รูปถ่าย (/api/files/executives/...)" },
      { name: "image_file_name", type: "VARCHAR(255)", nullable: true, description: "ชื่อไฟล์รูปถ่าย" },
      { name: "image_size_kb", type: "INT", nullable: true, description: "ขนาดไฟล์รูปถ่าย (KB)" },
      { name: "responsibilities", type: "TEXT", nullable: true, description: "หน้าที่ความรับผิดชอบ" },
      { name: "display_order", type: "INT", defaultValue: "0", description: "ลำดับการแสดงผล" },
      { name: "is_active", type: "BOOLEAN", defaultValue: "true", description: "สถานะแสดงบนหน้าแรก" },
      {
        name: "created_by",
        type: "INT",
        isFk: true,
        nullable: true,
        references: { table: "users", column: "id", onDelete: "SET NULL" },
        description: "ผู้เพิ่มข้อมูล",
      },
      {
        name: "updated_by",
        type: "INT",
        isFk: true,
        nullable: true,
        references: { table: "users", column: "id", onDelete: "SET NULL" },
        description: "ผู้แก้ไขล่าสุด",
      },
      { name: "created_at", type: "TIMESTAMP(6)", defaultValue: "now()", description: "วันเวลาที่สร้าง" },
      { name: "updated_at", type: "TIMESTAMP(6)", defaultValue: "now()", description: "วันเวลาที่แก้ไขล่าสุด" },
    ],
    indexes: [
      { name: "idx_executives_branch_order", columns: ["branch", "display_order"] },
      { name: "idx_executives_position_order", columns: ["position_id", "display_order"] },
      { name: "idx_executives_is_active", columns: ["is_active"] },
      { name: "idx_executives_image_url", columns: ["image_url"] },
    ],
  },
  {
    name: "systems_manuals",
    thaiTitle: "ระบบงานและคู่มือปฏิบัติงาน",
    domain: "systems",
    description: "ศูนย์รวมลิงก์เข้าสู่ระบบงานภายในและไฟล์คู่มือ PDF จัดเก็บใน storage/manuals ให้บริการทั้งสาธารณะและหลังบ้าน",
    columns: [
      { name: "id", type: "SERIAL", isPk: true, description: "รหัสระบบงาน/คู่มือ" },
      { name: "title", type: "VARCHAR(255)", description: "ชื่อระบบงานหรือชื่อคู่มือ" },
      {
        name: "category_id",
        type: "INT",
        isFk: true,
        nullable: true,
        references: { table: "system_categories", column: "id", onDelete: "CASCADE" },
        description: "หมวดหมู่ระบบงาน",
      },
      { name: "link_url", type: "TEXT", nullable: true, description: "ลิงก์เข้าใช้งานระบบภายนอก/ภายใน" },
      { name: "manual_file_url", type: "TEXT", nullable: true, description: "URL ไฟล์คู่มือ PDF (/api/files/manuals/...)" },
      { name: "is_active", type: "BOOLEAN", nullable: true, defaultValue: "true", description: "สถานะเปิดใช้งาน" },
      {
        name: "created_by",
        type: "INT",
        isFk: true,
        nullable: true,
        references: { table: "users", column: "id", onDelete: "NO ACTION" },
        description: "ผู้เพิ่มรายการ",
      },
      { name: "created_at", type: "TIMESTAMP(6)", nullable: true, defaultValue: "now()", description: "วันเวลาที่สร้าง" },
    ],
  },
  {
    name: "office_contacts",
    thaiTitle: "สมุดหมายเลขโทรศัพท์",
    domain: "systems",
    description: "ฐานข้อมูลหมายเลขโทรศัพท์ติดต่อของสำนักงานไปรษณีย์เขต 6 และที่ทำการไปรษณีย์ทุกแห่ง",
    columns: [
      { name: "id", type: "SERIAL", isPk: true, description: "รหัสรายชื่อติดต่อ" },
      { name: "office_name", type: "VARCHAR(255)", description: "ชื่อสำนักงาน / ที่ทำการไปรษณีย์" },
      { name: "postal_code", type: "VARCHAR(10)", description: "รหัสไปรษณีย์" },
      { name: "position_name", type: "VARCHAR(255)", description: "ชื่อแผนก / ตำแหน่ง / งานบริการ" },
      { name: "phone_number", type: "VARCHAR(50)", description: "หมายเลขโทรศัพท์และเบอร์ต่อ" },
      { name: "created_at", type: "TIMESTAMP(6)", nullable: true, defaultValue: "now()", description: "วันเวลาที่สร้าง" },
      { name: "updated_at", type: "TIMESTAMP(6)", nullable: true, defaultValue: "now()", description: "วันเวลาที่แก้ไขล่าสุด" },
    ],
  },
];

export const SCHEMA_RELATIONS: SchemaRelation[] = [
  // Core
  {
    id: "users_department_id",
    fromTable: "users",
    fromColumn: "department_id",
    toTable: "departments",
    toColumn: "id",
    label: "สังกัดส่วนงาน",
    cardinality: "0..1:N",
    onDelete: "SET NULL",
  },
  {
    id: "users_local_po_id",
    fromTable: "users",
    fromColumn: "local_po_id",
    toTable: "local_pos",
    toColumn: "id",
    label: "สังกัด ปณ.",
    cardinality: "0..1:N",
    onDelete: "SET NULL",
  },
  // Documents
  {
    id: "documents_department_id",
    fromTable: "documents",
    fromColumn: "department_id",
    toTable: "departments",
    toColumn: "id",
    label: "ออกโดยส่วนงาน",
    cardinality: "0..1:N",
    onDelete: "NO ACTION",
  },
  {
    id: "documents_doc_type_id",
    fromTable: "documents",
    fromColumn: "doc_type_id",
    toTable: "document_types",
    toColumn: "id",
    label: "ประเภทเอกสาร",
    cardinality: "0..1:N",
    onDelete: "NO ACTION",
  },
  {
    id: "documents_created_by",
    fromTable: "documents",
    fromColumn: "created_by",
    toTable: "users",
    toColumn: "id",
    label: "ผู้จัดทำ",
    cardinality: "0..1:N",
    onDelete: "NO ACTION",
  },
  {
    id: "document_files_document_id",
    fromTable: "document_files",
    fromColumn: "document_id",
    toTable: "documents",
    toColumn: "id",
    label: "ไฟล์แนบ",
    cardinality: "1:N",
    onDelete: "CASCADE",
  },
  {
    id: "document_links_document_id",
    fromTable: "document_links",
    fromColumn: "document_id",
    toTable: "documents",
    toColumn: "id",
    label: "ลิงก์แนบ",
    cardinality: "1:N",
    onDelete: "CASCADE",
  },
  {
    id: "doc_ack_document_id",
    fromTable: "document_acknowledgements",
    fromColumn: "document_id",
    toTable: "documents",
    toColumn: "id",
    label: "ติดตามเอกสาร",
    cardinality: "1:N",
    onDelete: "CASCADE",
  },
  {
    id: "doc_ack_local_po_id",
    fromTable: "document_acknowledgements",
    fromColumn: "local_po_id",
    toTable: "local_pos",
    toColumn: "id",
    label: "ส่งถึง ปณ.",
    cardinality: "1:N",
    onDelete: "CASCADE",
  },
  {
    id: "doc_ack_acknowledged_by",
    fromTable: "document_acknowledgements",
    fromColumn: "acknowledged_by",
    toTable: "users",
    toColumn: "id",
    label: "ผู้กดรับทราบ",
    cardinality: "0..1:N",
    onDelete: "SET NULL",
  },
  // Content (News & Popups)
  {
    id: "news_department_id",
    fromTable: "news",
    fromColumn: "department_id",
    toTable: "departments",
    toColumn: "id",
    label: "ข่าวของส่วนงาน",
    cardinality: "0..1:N",
    onDelete: "SET NULL",
  },
  {
    id: "news_created_by",
    fromTable: "news",
    fromColumn: "created_by",
    toTable: "users",
    toColumn: "id",
    label: "ผู้สร้างข่าว",
    cardinality: "0..1:N",
    onDelete: "NO ACTION",
  },
  {
    id: "news_images_news_id",
    fromTable: "news_images",
    fromColumn: "news_id",
    toTable: "news",
    toColumn: "id",
    label: "ภาพประกอบข่าว",
    cardinality: "1:N",
    onDelete: "CASCADE",
  },
  {
    id: "welcome_popups_created_by",
    fromTable: "welcome_popups",
    fromColumn: "created_by",
    toTable: "users",
    toColumn: "id",
    label: "สร้าง/แก้ไขโดย",
    cardinality: "0..1:N",
    onDelete: "SET NULL",
  },
  {
    id: "welcome_popups_updated_by",
    fromTable: "welcome_popups",
    fromColumn: "updated_by",
    toTable: "users",
    toColumn: "id",
    label: "แก้ไขล่าสุดโดย",
    cardinality: "0..1:N",
    onDelete: "SET NULL",
  },
  {
    id: "welcome_popup_images_popup_id",
    fromTable: "welcome_popup_images",
    fromColumn: "popup_id",
    toTable: "welcome_popups",
    toColumn: "id",
    label: "รูปภาพป๊อปอัป",
    cardinality: "1:N",
    onDelete: "CASCADE",
  },
  // Systems & Manuals
  {
    id: "system_categories_department_id",
    fromTable: "system_categories",
    fromColumn: "department_id",
    toTable: "departments",
    toColumn: "id",
    label: "หมวดของส่วนงาน",
    cardinality: "1:N",
    onDelete: "CASCADE",
  },
  {
    id: "systems_manuals_category_id",
    fromTable: "systems_manuals",
    fromColumn: "category_id",
    toTable: "system_categories",
    toColumn: "id",
    label: "อยู่ในหมวดหมู่",
    cardinality: "1:N",
    onDelete: "CASCADE",
  },
  {
    id: "systems_manuals_created_by",
    fromTable: "systems_manuals",
    fromColumn: "created_by",
    toTable: "users",
    toColumn: "id",
    label: "ผู้เพิ่มคู่มือ",
    cardinality: "0..1:N",
    onDelete: "NO ACTION",
  },
  // Executives
  {
    id: "executives_position_id",
    fromTable: "executives",
    fromColumn: "position_id",
    toTable: "executive_positions",
    toColumn: "id",
    label: "ดำรงตำแหน่ง",
    cardinality: "0..1:N",
    onDelete: "SET NULL",
  },
  {
    id: "executives_created_by",
    fromTable: "executives",
    fromColumn: "created_by",
    toTable: "users",
    toColumn: "id",
    label: "สร้าง/แก้ไขโดย",
    cardinality: "0..1:N",
    onDelete: "SET NULL",
  },
  {
    id: "executives_updated_by",
    fromTable: "executives",
    fromColumn: "updated_by",
    toTable: "users",
    toColumn: "id",
    label: "แก้ไขล่าสุดโดย",
    cardinality: "0..1:N",
    onDelete: "SET NULL",
  },
  // Governance
  {
    id: "audit_logs_user_id",
    fromTable: "audit_logs",
    fromColumn: "user_id",
    toTable: "users",
    toColumn: "id",
    label: "ผู้ทำรายการ",
    cardinality: "0..1:N",
    onDelete: "SET NULL",
  },
];

export const WELCOME_POPUP_TRIGGER_SQL = `CREATE OR REPLACE FUNCTION public.fn_ensure_single_active_welcome_popup()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $func$
BEGIN
  IF NEW.is_active = TRUE THEN
    UPDATE public.welcome_popups
    SET is_active = FALSE,
        updated_at = CURRENT_TIMESTAMP
    WHERE id IS DISTINCT FROM NEW.id
      AND is_active = TRUE;
  END IF;
  RETURN NEW;
END;
$func$;

DROP TRIGGER IF EXISTS trg_single_active_welcome_popup ON public.welcome_popups;

CREATE TRIGGER trg_single_active_welcome_popup
BEFORE INSERT OR UPDATE OF is_active
ON public.welcome_popups
FOR EACH ROW
WHEN (NEW.is_active = TRUE)
EXECUTE FUNCTION public.fn_ensure_single_active_welcome_popup();`;

export function generateMermaidErDiagram(): string {
  const lines: string[] = ["erDiagram"];

  for (const table of SCHEMA_TABLES) {
    lines.push(`  ${table.name} {`);
    for (const col of table.columns) {
      const cleanType = col.type.replace(/\([^)]*\)/g, "").replace(/\s+/g, "_");
      const flags: string[] = [];
      if (col.isPk) flags.push("PK");
      if (col.isFk) flags.push("FK");
      if (col.isUnique) flags.push("UK");
      const flagStr = flags.length > 0 ? ` ${flags.join(",")}` : "";
      lines.push(`    ${cleanType} ${col.name}${flagStr}`);
    }
    lines.push("  }");
  }

  lines.push("");
  for (const rel of SCHEMA_RELATIONS) {
    const connector = rel.cardinality === "1:N" ? "||--o{" : "|o--o{";
    lines.push(`  ${rel.toTable} ${connector} ${rel.fromTable} : "${rel.fromColumn}"`);
  }

  return lines.join("\n");
}

