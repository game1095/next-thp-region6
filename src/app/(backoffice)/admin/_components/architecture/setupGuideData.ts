export interface TechStackItem {
  category: string;
  name: string;
  version: string;
  purpose: string;
  tone: "sky" | "purple" | "emerald" | "amber" | "orange" | "teal";
}

export interface EnvVarItem {
  name: string;
  required: boolean;
  example: string;
  description: string;
  usedIn: string;
}

export interface SeedAccountItem {
  username: string;
  password: string;
  role: "admin" | "department_user" | "local_po_user";
  roleThai: string;
  affiliation: string;
  capabilities: string;
}

export interface StorageCategoryDoc {
  folder: string;
  apiPath: string;
  purpose: string;
  defaultLimit: string;
}

export interface TroubleshootingItem {
  id: string;
  symptom: string;
  cause: string;
  solution: string;
  command?: string;
}

export interface SetupChecklistItem {
  id: string;
  stepNumber: number;
  title: string;
  summary: string;
}

export const TECH_STACK_ITEMS: TechStackItem[] = [
  {
    category: "Framework",
    name: "Next.js (App Router + Turbopack)",
    version: "16.4.6",
    purpose: "Full-stack React Framework ใช้ Server Components, Server Actions และ Proxy Middleware (src/proxy.ts)",
    tone: "sky",
  },
  {
    category: "UI & Runtime",
    name: "React & TypeScript",
    version: "React 19.3 / TS 5",
    purpose: "พัฒนา UI แบบ Strict Type-Safe รองรับทั้งหน้าสาธารณะ (Landing) และหลังบ้าน (Backoffice)",
    tone: "sky",
  },
  {
    category: "Database & ORM",
    name: "PostgreSQL + Prisma 7 (@prisma/adapter-pg)",
    version: "Prisma 7.10.1 / pg 8.23",
    purpose: "ฐานข้อมูลเชิงสัมพันธ์ 19 ตาราง 3 Enums เชื่อมต่อผ่าน Driver Adapter และ Connection Pool",
    tone: "purple",
  },
  {
    category: "Authentication",
    name: "NextAuth.js v4 + bcrypt",
    version: "4.24.15 / bcrypt 6.0",
    purpose: "Credentials Login แบบ JWT Session อายุ 12 ชม. พร้อม Revalidate สถานะผู้ใช้จากฐานข้อมูลทุก 60 วินาที",
    tone: "amber",
  },
  {
    category: "Styling & Design",
    name: "Tailwind CSS v4 + MUI + Framer Motion",
    version: "TW 4.3.3 / MUI 9.5",
    purpose: "ยึดระบบออกแบบตาม design.md (Prompt/Inter, Lucide Icons, SweetAlert2, Light/Dark Mode)",
    tone: "teal",
  },
  {
    category: "Data & Search",
    name: "TanStack Query / Table + cmdk",
    version: "Query v5 / Table v9",
    purpose: "จัดการแคชข้อมูลฝั่ง Client ตารางข้อมูลขนาดใหญ่ และ Omni-Search (Ctrl+K)",
    tone: "emerald",
  },
];

export const ENV_VAR_ITEMS: EnvVarItem[] = [
  {
    name: "DATABASE_URL",
    required: true,
    example: 'postgresql://postgres:1234@localhost:5432/db_reg?schema=public',
    description: "Connection String สำหรับเชื่อมต่อไปยังฐานข้อมูล PostgreSQL",
    usedIn: "prisma.config.ts, src/lib/prisma.ts, prisma/seed.ts",
  },
  {
    name: "NEXTAUTH_URL",
    required: true,
    example: "http://localhost:3000",
    description: "URL หลักของเว็บแอปพลิเคชัน (Production ให้เปลี่ยนเป็น https://your-domain.thailandpost.co.th)",
    usedIn: "NextAuth.js Callback & Session",
  },
  {
    name: "NEXTAUTH_SECRET",
    required: true,
    example: "<random-32-byte-base64-string>",
    description: "คีย์ลับสำหรับลงนามและเข้ารหัส JWT Token (ห้ามใช้ค่าตัวอย่างบน Production)",
    usedIn: "src/lib/auth.ts, src/proxy.ts",
  },
  {
    name: "STORAGE_DIR",
    required: false,
    example: "./storage",
    description: "พาธโฟลเดอร์เก็บไฟล์อัปโหลดแบบ Private นอก public/ (ค่าเริ่มต้นคือ <root>/storage)",
    usedIn: "src/lib/storage.ts",
  },
  {
    name: "NEXT_PUBLIC_ENABLE_CLIENT_GUARD",
    required: false,
    example: "false",
    description: "ตั้งเป็น true หากต้องการทดสอบระบบป้องกันฝั่ง Client ในโหมด dev (โหมด production เปิดอัตโนมัติ)",
    usedIn: "src/components/shared/ClientSecurityGuard.tsx",
  },
  {
    name: "NODE_ENV",
    required: false,
    example: "production",
    description: "โหมดการทำงาน (production จะปิดปุ่ม Quick Login, ตัด console.log และเปิด Client Guard อัตโนมัติ)",
    usedIn: "next.config.ts, src/lib/prisma.ts, LoginClient.tsx",
  },
];

export const SEED_ACCOUNTS: SeedAccountItem[] = [
  {
    username: "admin",
    password: "123456",
    role: "admin",
    roleThai: "ผู้ดูแลระบบส่วนกลาง",
    affiliation: "สำนักงานไปรษณีย์เขต 6",
    capabilities: "เข้าถึงทุกเมนู จัดการผู้ใช้ ส่วนงาน ป๊อปอัป ทำเนียบผู้บริหาร นโยบายอัปโหลด ถังขยะ และ Audit Logs",
  },
  {
    username: "user_rp",
    password: "123456",
    role: "department_user",
    roleThai: "เจ้าหน้าที่ส่วนงาน",
    affiliation: "ฝ่ายปฏิบัติการ (รป.)",
    capabilities: "ออกบันทึกข้อความ/คำสั่ง จัดการข่าวประชาสัมพันธ์ คู่มือ และติดตามการส่งไฟล์ตอบกลับในส่วนงานตนเอง",
  },
  {
    username: "user_maesod",
    password: "123456",
    role: "local_po_user",
    roleThai: "เจ้าหน้าที่ ปณ. ปลายทาง",
    affiliation: "ปณ.แม่สอด (63110)",
    capabilities: "รับทราบบันทึกข้อความ ดูปฏิทินงานที่ต้องส่ง และอัปโหลดไฟล์ PDF ตอบกลับ (ตรวจความปลอดภัย PDF อัตโนมัติ)",
  },
];

export const STORAGE_CATEGORIES_DOC: StorageCategoryDoc[] = [
  {
    folder: "storage/documents/",
    apiPath: "/api/files/documents/[filename]",
    purpose: "ไฟล์แนบบันทึกข้อความและคำสั่ง (PDF, Office, ZIP, รูปภาพ)",
    defaultLimit: "สูงสุด 20 MB/ไฟล์ · 10 ไฟล์/ครั้ง",
  },
  {
    folder: "storage/responses/",
    apiPath: "/api/files/responses/[filename]",
    purpose: "ไฟล์ PDF ตอบกลับจาก ปณ. ปลายทาง (ตรวจ Magic Bytes + %%EOF + สแกน Script + SHA-256)",
    defaultLimit: "PDF เท่านั้น · สูงสุด 20 MB/ไฟล์",
  },
  {
    folder: "storage/manuals/",
    apiPath: "/api/files/manuals/[filename]",
    purpose: "ไฟล์คู่มือปฏิบัติงาน PDF (ให้บริการทั้งหน้าสาธารณะ /manuals และหลังบ้าน)",
    defaultLimit: "PDF เท่านั้น · สูงสุด 20 MB/ไฟล์",
  },
  {
    folder: "storage/news/",
    apiPath: "/api/files/news/[filename]",
    purpose: "รูปภาพหน้าปกและแกลเลอรีข่าวประชาสัมพันธ์",
    defaultLimit: "JPG/PNG/WEBP/GIF · สูงสุด 10 MB/ภาพ",
  },
  {
    folder: "storage/popups/",
    apiPath: "/api/files/popups/[filename]",
    purpose: "รูปภาพประกอบป๊อปอัปต้อนรับหน้าแรก (Welcome Popup)",
    defaultLimit: "JPG/PNG/WEBP/GIF · สูงสุด 10 MB/ภาพ",
  },
  {
    folder: "storage/executives/",
    apiPath: "/api/files/executives/[filename]",
    purpose: "รูปถ่ายทำเนียบผู้บริหารสำนักงานไปรษณีย์เขต 6",
    defaultLimit: "JPG/PNG/WEBP",
  },
];

export const PROJECT_TREE_TEXT = `next-thp-region6/
├── prisma/
│   ├── schema.prisma          # Single Source of Truth (19 Models, 3 Enums)
│   └── seed.ts                # สคริปต์สร้างข้อมูลเริ่มต้น (ส่วนงาน, ปณ., ผู้ใช้, ตำแหน่งผู้บริหาร)
├── prisma.config.ts           # Prisma 7 CLI Configuration (อ่าน DATABASE_URL)
├── next.config.ts             # Security Headers, Server Actions bodySizeLimit (50mb), Turbopack
├── storage/                   # Private Storage นอก public/ (ไม่เปิดให้เข้าถึงตรง)
│   ├── documents/             # ไฟล์แนบเอกสารสารบรรณ
│   ├── responses/             # ไฟล์ PDF ตอบกลับจาก ปณ. ปลายทาง
│   ├── manuals/               # ไฟล์คู่มือปฏิบัติงาน PDF
│   ├── news/                  # รูปภาพข่าวประชาสัมพันธ์
│   ├── popups/                # รูปภาพป๊อปอัปต้อนรับ
│   └── executives/            # รูปถ่ายทำเนียบผู้บริหาร
├── public/                    # Static Assets สาธารณะ (hero.webp, icons)
└── src/
    ├── proxy.ts               # Next.js 16 Proxy: Auth/RBAC Guard, Rate Limiting, Anti-Scraping
    ├── actions/               # Server Actions ("use server") สำหรับ Database Mutations ทั้งหมด
    ├── app/
    │   ├── (landing)/         # หน้าแรกพอร์ทัลสาธารณะ ปข.6
    │   ├── (public)/manuals/  # หน้าคลังคู่มือสาธารณะ
    │   ├── (auth)/login/      # หน้าเข้าสู่ระบบ
    │   ├── (backoffice)/      # ระบบหลังบ้าน (Dashboard, Documents, News, Systems, Contacts, Admin)
    │   └── api/
    │       ├── auth/          # NextAuth.js Route Handler
    │       └── files/         # Secure Private File Serving Endpoint (RBAC + Inline/Download)
    ├── components/            # Layout, UI Primitives (design.md), Shared (OmniSearch)
    ├── hooks/                 # TanStack Query Custom Hooks
    ├── lib/                   # prisma.ts, auth.ts, storage.ts, audit.ts, upload-policy.ts, sanitize.ts
    └── providers/             # AuthProvider, QueryProvider, AppThemeProvider, UploadPolicyProvider`;

export const SETUP_CHECKLIST: SetupChecklistItem[] = [
  {
    id: "prereq",
    stepNumber: 1,
    title: "ติดตั้ง Node.js v20+ และ PostgreSQL 15+",
    summary: "ตรวจสอบเวอร์ชัน Node, npm และ PostgreSQL บนเครื่องเป้าหมาย",
  },
  {
    id: "install",
    stepNumber: 2,
    title: "โคลนโปรเจ็คและติดตั้ง Dependencies",
    summary: "รัน npm install เพื่อติดตั้งแพ็กเกจทั้งหมดรวมถึง bcrypt และ Prisma 7",
  },
  {
    id: "env",
    stepNumber: 3,
    title: "สร้างไฟล์ .env และกำหนดคีย์ลับ",
    summary: "ตั้งค่า DATABASE_URL, NEXTAUTH_URL และสุ่ม NEXTAUTH_SECRET ใหม่",
  },
  {
    id: "db",
    stepNumber: 4,
    title: "สร้างฐานข้อมูล Push Schema และติดตั้ง Trigger",
    summary: "สร้าง DB db_reg, รัน prisma generate, prisma db push และติดตั้ง Welcome Popup Trigger",
  },
  {
    id: "seed",
    stepNumber: 5,
    title: "นำเข้าข้อมูลเริ่มต้น (npm run db:seed)",
    summary: "สร้างส่วนงาน ปข.6 ที่ทำการ ปณ. นโยบายอัปโหลด ตำแหน่งผู้บริหาร และบัญชีผู้ใช้เริ่มต้น",
  },
  {
    id: "storage",
    stepNumber: 6,
    title: "เตรียมโฟลเดอร์ storage/ และสิทธิ์ไฟล์",
    summary: "สร้างโฟลเดอร์ย่อยทั้ง 6 หมวดพร้อมกำหนดสิทธิ์อ่าน/เขียนสำหรับ Process ผู้รันแอป",
  },
  {
    id: "run",
    stepNumber: 7,
    title: "ทดสอบรัน Dev / Build Production & Reverse Proxy",
    summary: "ทดสอบเข้าสู่ระบบ เปลี่ยนรหัสผ่าน admin และตั้งค่า Nginx + PM2 สำหรับ Production",
  },
];

export const TROUBLESHOOTING_ITEMS: TroubleshootingItem[] = [
  {
    id: "prisma-generate",
    symptom: "เกิด Error: @prisma/client did not initialize yet หรือ PrismaClientInitializationError",
    cause: "ยังไม่ได้รัน prisma generate หลังติดตั้งแพ็กเกจ หรือ DATABASE_URL ในไฟล์ .env ไม่ถูกต้อง / PostgreSQL ยังไม่ทำงาน",
    solution: "ตรวจสอบว่า PostgreSQL Service กำลังทำงาน ตรวจสอบค่า DATABASE_URL ใน .env แล้วสั่งสร้าง Prisma Client ใหม่",
    command: "npx prisma generate && npx prisma db push",
  },
  {
    id: "nginx-413",
    symptom: "อัปโหลดไฟล์ขนาดใหญ่ (10–45 MB) แล้วขึ้น HTTP 413 Request Entity Too Large",
    cause: "next.config.ts ตั้งค่า serverActions.bodySizeLimit ไว้ที่ 50mb แล้ว แต่ Reverse Proxy (Nginx) มีค่าเริ่มต้นเพียง 1MB",
    solution: "เพิ่ม client_max_body_size 55M; และ proxy_read_timeout 120s; ในบล็อก server ของ Nginx แล้ว reload Nginx",
    command: "sudo nginx -t && sudo systemctl reload nginx",
  },
  {
    id: "nextauth-redirect",
    symptom: "เข้าสู่ระบบสำเร็จแต่ถูกเด้งกลับหน้า /login หรือ Cookie ไม่ถูกบันทึก",
    cause: "ค่า NEXTAUTH_URL ไม่ตรงกับ URL/Protocol ที่เปิดใช้งานจริง หรือ Reverse Proxy ไม่ได้ส่ง Header X-Forwarded-Proto และ X-Forwarded-Host",
    solution: "ตั้งค่า NEXTAUTH_URL ให้ตรงกับโดเมนจริง (เช่น https://...) และตรวจสอบว่า Nginx ส่ง proxy_set_header Host และ X-Forwarded-Proto ครบถ้วน",
  },
  {
    id: "storage-permission",
    symptom: "อัปโหลดไฟล์แนบหรือรูปภาพไม่สำเร็จ (EACCES: permission denied)",
    cause: "บัญชีผู้ใช้ระบบ (OS User) ที่รัน Next.js / PM2 ไม่มีสิทธิ์เขียนไฟล์ลงในโฟลเดอร์ storage/ หรือ STORAGE_DIR",
    solution: "สร้างโฟลเดอร์ย่อยครบทั้ง 6 หมวด และกำหนดเจ้าของสิทธิ์ (chown) ให้ตรงกับผู้ใช้ที่รันโปรเซส Node.js",
    command: "mkdir -p storage/{documents,responses,news,manuals,popups,executives} && chmod -R 750 storage",
  },
  {
    id: "bcrypt-linux",
    symptom: "npm install ล้มเหลวตอนคอมไพล์แพ็กเกจ bcrypt บน Linux Server",
    cause: "เครื่องเซิร์ฟเวอร์ยังไม่ได้ติดตั้ง build tools พื้นฐานสำหรับ Native Addon (node-gyp)",
    solution: "ติดตั้ง build-essential และ python3 (สำหรับ Ubuntu/Debian) ก่อนรัน npm install ใหม่",
    command: "sudo apt-get update && sudo apt-get install -y build-essential python3 && npm rebuild bcrypt",
  },
];

