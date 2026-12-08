"use client";

import React, { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Cpu,
  FolderTree,
  Server,
  KeyRound,
  Database,
  Sprout,
  HardDrive,
  Rocket,
  Wrench,
  AlertTriangle,
  ShieldCheck,
  ChevronDown,
  WifiOff,
  FileCode2,
  CheckCircle2,
} from "lucide-react";
import CodeBlock from "./CodeBlock";
import { WELCOME_POPUP_TRIGGER_SQL } from "./schemaData";
import {
  ENV_VAR_ITEMS,
  PROJECT_TREE_TEXT,
  SEED_ACCOUNTS,
  STORAGE_CATEGORIES_DOC,
  TECH_STACK_ITEMS,
  TROUBLESHOOTING_ITEMS,
} from "./setupGuideData";

const GUIDE_SECTIONS = [
  { id: "setup-stack", label: "สถาปัตยกรรม", icon: Cpu },
  { id: "setup-prereq", label: "01 ข้อกำหนด", icon: Server },
  { id: "setup-install", label: "02 ติดตั้ง", icon: FileCode2 },
  { id: "setup-env", label: "03 ไฟล์ .env", icon: KeyRound },
  { id: "setup-db", label: "04 ฐานข้อมูล", icon: Database },
  { id: "setup-seed", label: "05 Seed", icon: Sprout },
  { id: "setup-storage", label: "06 Storage", icon: HardDrive },
  { id: "setup-deploy", label: "07 Production", icon: Rocket },
  { id: "setup-troubleshoot", label: "08 แก้ปัญหา", icon: Wrench },
] as const;

const TECH_TONE_CLASS: Record<string, string> = {
  sky: "bg-[#e0f2fe] text-[#0369a1] border-[#bae6fd] dark:bg-sky-950/70 dark:text-sky-300 dark:border-sky-800",
  purple:
    "bg-[#f3e8ff] text-[#7e22ce] border-[#e9d5ff] dark:bg-purple-950/70 dark:text-purple-300 dark:border-purple-800",
  emerald:
    "bg-[#ecfdf5] text-[#047857] border-emerald-200 dark:bg-emerald-950/70 dark:text-emerald-300 dark:border-emerald-800",
  amber:
    "bg-[#fef3c7] text-[#b45309] border-[#fde68a] dark:bg-amber-950/70 dark:text-amber-300 dark:border-amber-800",
  orange:
    "bg-[#ffedd5] text-[#c2410c] border-[#fed7aa] dark:bg-orange-950/70 dark:text-orange-300 dark:border-orange-800",
  teal: "bg-[#ccfbf1] text-[#0f766e] border-[#99f6e4] dark:bg-teal-950/70 dark:text-teal-300 dark:border-teal-800",
};

const SEED_SUMMARY_CHIPS = [
  "7 ส่วนงานหลัก ปข.6",
  "3 ประเภทเอกสาร",
  "10 ที่ทำการ ปณ. ตัวอย่าง",
  "5 หมวดนโยบายอัปโหลด",
  "17 สมุดโทรศัพท์",
  "12 ตำแหน่งผู้บริหาร",
] as const;

const ENV_TEMPLATE_CODE = `# 1. PostgreSQL Connection String (จำเป็นต้องระบุ)
DATABASE_URL="postgresql://postgres:YOUR_DB_PASSWORD@localhost:5432/db_reg?schema=public"

# 2. NextAuth.js Base URL (Production ให้เปลี่ยนเป็น URL จริงของเซิร์ฟเวอร์)
NEXTAUTH_URL="http://localhost:3000"

# 3. NextAuth.js JWT Signing Secret (สร้างใหม่ด้วย: openssl rand -base64 32)
NEXTAUTH_SECRET="replace-with-strong-random-32-byte-secret"

# 4. Private Storage Path (ไม่บังคับ — ค่าเริ่มต้นคือ ./storage นอกโฟลเดอร์ public/)
# STORAGE_DIR="/var/data/thp-region6-storage"

# 5. เปิด Client Security Guard ในโหมด Development (ไม่บังคับ — Production เปิดอัตโนมัติ)
# NEXT_PUBLIC_ENABLE_CLIENT_GUARD="false"`;

const PREREQ_CHECK_CMD = `# ตรวจสอบเวอร์ชันเครื่องมือก่อนเริ่มติดตั้ง
node -v         # แนะนำ v20.x LTS หรือ v22.x LTS
npm -v          # แนะนำ v10.x ขึ้นไป
psql --version  # แนะนำ PostgreSQL 15 ขึ้นไป`;

const INSTALL_CMD = `# 1. โคลนโปรเจ็คและเข้าสู่โฟลเดอร์งาน
git clone <REPOSITORY_URL> next-thp-region6
cd next-thp-region6

# 2. ติดตั้ง Dependencies ทั้งหมด (Next.js 16, React 19, Prisma 7, bcrypt)
npm install

# 3. สร้างคีย์ลับ NEXTAUTH_SECRET แบบสุ่มปลอดภัย
openssl rand -base64 32`;

const DB_SETUP_CMD = `# 1. สร้างฐานข้อมูล PostgreSQL (เข้ารหัส UTF8)
psql -U postgres -c "CREATE DATABASE db_reg WITH ENCODING 'UTF8';"

# 2. สร้าง Prisma Client จาก prisma/schema.prisma
#    (อ่าน DATABASE_URL จาก prisma.config.ts)
npx prisma generate

# 3. สร้างตารางทั้ง 19 ตาราง, 3 Enums และ Indexes ลง PostgreSQL
npx prisma db push`;

const SEED_CMD = `# นำเข้าข้อมูลเริ่มต้น (รันซ้ำได้อย่างปลอดภัยด้วย upsert)
npm run db:seed

# หรือรันผ่าน tsx โดยตรง
npx tsx prisma/seed.ts`;

const STORAGE_SETUP_CMD = `# สร้างโฟลเดอร์ Private Storage ครบทั้ง 6 หมวด (นอก public/)
mkdir -p storage/documents storage/responses storage/news storage/manuals storage/popups storage/executives

# กำหนดสิทธิ์บน Linux Server ให้เฉพาะผู้ใช้ที่รัน Node.js อ่าน/เขียนได้
chmod -R 750 storage`;

const DEV_AND_PROD_CMD = `# === โหมดพัฒนา (Development) ===
npm run dev          # เปิดใช้งานที่ http://localhost:3000
npm run lint         # ตรวจสอบมาตรฐานโค้ดด้วย ESLint

# === โหมดขึ้นระบบจริง (Production Build & Start) ===
NODE_ENV=production npx prisma generate
NODE_ENV=production npm run build
NODE_ENV=production npm run start

# === รันต่อเนื่องด้วย PM2 (แนะนำสำหรับ Linux Server) ===
npm install -g pm2
pm2 start npm --name "thp-region6-hub" -- start
pm2 save && pm2 startup`;

const NGINX_CONFIG_SNIPPET = `server {
    listen 80;
    server_name region6.thailandpost.local;

    # ต้องมากกว่า serverActions.bodySizeLimit (50mb) ใน next.config.ts
    client_max_body_size 55M;

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_set_header X-Forwarded-Host $host;
        proxy_read_timeout 120s;
        proxy_send_timeout 120s;
    }
}`;

const BACKUP_CMD = `# 1. สำรองฐานข้อมูล PostgreSQL (Custom Format บีบอัด)
pg_dump -U postgres -Fc db_reg > backup_db_reg_$(date +%Y%m%d_%H%M).dump

# 2. สำรองไฟล์แนบและรูปภาพทั้งหมดใน Private Storage
tar -czf backup_storage_$(date +%Y%m%d_%H%M).tar.gz storage/

# ตัวอย่างการกู้คืนฐานข้อมูล
# pg_restore -U postgres -d db_reg --clean --if-exists backup_db_reg_YYYYMMDD.dump`;

export default function ProjectSetupGuideView() {
  const [openTroubleshootId, setOpenTroubleshootId] = useState<string>(
    TROUBLESHOOTING_ITEMS[0].id,
  );
  const [activeSectionId, setActiveSectionId] = useState<string>("setup-stack");

  useEffect(() => {
    const ids = GUIDE_SECTIONS.map((s) => s.id);
    const elements = ids
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => el !== null);

    if (elements.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort(
            (a, b) => a.boundingClientRect.top - b.boundingClientRect.top,
          );
        if (visible.length > 0) {
          setActiveSectionId(visible[0].target.id);
        }
      },
      {
        rootMargin: "-110px 0px -65% 0px",
        threshold: 0,
      },
    );

    for (const el of elements) {
      observer.observe(el);
    }

    return () => observer.disconnect();
  }, []);

  const scrollToSection = (id: string) => {
    setActiveSectionId(id);
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  return (
    <div className="space-y-6">
      {/* Sticky Glass Quick-Jump Bar (design.md surface-glass) */}
      <div className="sticky top-[64px] z-10 rounded-[14px] border border-[#e2e8f0] dark:border-slate-800 bg-white/88 dark:bg-slate-900/90 backdrop-blur-md shadow-[0_8px_32px_0_rgba(15,23,42,0.06)] px-2.5 py-2">
        <nav
          aria-label="สารบัญคู่มือการติดตั้งระบบ"
          className="flex items-center gap-1 overflow-x-auto no-scrollbar"
        >
          {GUIDE_SECTIONS.map((sec) => {
            const Icon = sec.icon;
            const isActive = activeSectionId === sec.id;
            return (
              <button
                key={sec.id}
                type="button"
                onClick={() => scrollToSection(sec.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[10px] text-xs font-medium whitespace-nowrap transition-all cursor-pointer shrink-0 ${
                  isActive
                    ? "bg-[#e0f2fe] dark:bg-sky-950/80 text-[#0369a1] dark:text-sky-300 font-semibold border border-[#bae6fd] dark:border-sky-800/80 shadow-2xs"
                    : "text-[#64748b] dark:text-slate-400 hover:bg-[#f1f5f9] dark:hover:bg-slate-800 hover:text-[#0f172a] dark:hover:text-white border border-transparent"
                }`}
              >
                <Icon
                  size={13}
                  strokeWidth={1.75}
                  className={
                    isActive
                      ? "text-[#0284c7] dark:text-sky-400"
                      : "text-[#94a3b8]"
                  }
                />
                <span>{sec.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Section 0: Tech Stack & Directory Structure (Balanced 2-Column Bento) */}
      <section
        id="setup-stack"
        className="scroll-mt-32 bg-white dark:bg-slate-900 rounded-[14px] border border-[#e2e8f0] dark:border-slate-800 p-5 sm:p-6 shadow-[0_1px_3px_0_rgba(15,23,42,0.04),0_1px_2px_-1px_rgba(15,23,42,0.02)] space-y-5"
      >
        <div className="flex items-start gap-3 border-b border-[#f1f5f9] dark:border-slate-800 pb-4">
          <div className="w-9 h-9 rounded-[10px] bg-[#e0f2fe] dark:bg-sky-950/60 text-[#0284c7] dark:text-sky-400 border border-[#bae6fd] dark:border-sky-800 flex items-center justify-center shrink-0">
            <Cpu size={18} strokeWidth={1.75} />
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-bold text-[#0f172a] dark:text-white">
              ภาพรวมเทคโนโลยีและโครงสร้างโปรเจ็ค (Tech Stack & Architecture)
            </h2>
            <p className="text-xs sm:text-[13.5px] text-[#64748b] dark:text-slate-400 mt-0.5">
              รายละเอียดเทคโนโลยีหลักตาม package.json และโครงสร้างโฟลเดอร์ของ THP Region 6 Hub
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
          {/* Left: 2x3 Tech Stack Grid */}
          <div className="xl:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-3">
            {TECH_STACK_ITEMS.map((item) => (
              <div
                key={item.name}
                className="p-4 rounded-[12px] border border-[#e2e8f0] dark:border-slate-800 bg-[#f8fafc]/70 dark:bg-slate-800/40 hover:bg-white dark:hover:bg-slate-800/70 hover:border-[#cbd5e1] dark:hover:border-slate-700 hover:shadow-[0_10px_15px_-3px_rgba(15,23,42,0.05)] hover:-translate-y-0.5 transition-all duration-200 space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${TECH_TONE_CLASS[item.tone]}`}
                  >
                    {item.category}
                  </span>
                  <span className="font-mono text-[10.5px] font-semibold text-[#64748b] dark:text-slate-400">
                    {item.version}
                  </span>
                </div>
                <h3 className="text-xs sm:text-[13px] font-bold text-[#0f172a] dark:text-white pt-0.5">
                  {item.name}
                </h3>
                <p className="text-xs text-[#64748b] dark:text-slate-400 leading-relaxed">
                  {item.purpose}
                </p>
              </div>
            ))}
          </div>

          {/* Right: Directory Structure */}
          <div className="xl:col-span-5 space-y-2">
            <div className="flex items-center gap-2 text-xs font-bold text-[#0f172a] dark:text-white">
              <FolderTree
                size={15}
                strokeWidth={1.75}
                className="text-[#0284c7]"
              />
              <span>โครงสร้างโฟลเดอร์หลักของโปรเจ็ค</span>
            </div>
            <CodeBlock
              code={PROJECT_TREE_TEXT}
              language="text"
              title="Directory Structure"
              toastMessage="คัดลอกโครงสร้างโฟลเดอร์แล้ว"
              maxHeightClass="max-h-[385px]"
            />
          </div>
        </div>
      </section>

      {/* Steps 01 & 02 Side-by-Side Bento Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-stretch">
        {/* Step 01: Prerequisites */}
        <section
          id="setup-prereq"
          className="scroll-mt-32 bg-white dark:bg-slate-900 rounded-[14px] border border-[#e2e8f0] dark:border-slate-800 p-5 sm:p-6 shadow-[0_1px_3px_0_rgba(15,23,42,0.04)] flex flex-col justify-between gap-4"
        >
          <div className="space-y-4">
            <div className="flex items-start gap-3 border-b border-[#f1f5f9] dark:border-slate-800 pb-4">
              <div className="w-9 h-9 rounded-[10px] bg-[#f1f5f9] dark:bg-slate-800 text-[#0f172a] dark:text-slate-200 border border-[#e2e8f0] dark:border-slate-700 flex items-center justify-center shrink-0 font-mono text-sm font-bold">
                01
              </div>
              <div>
                <h2 className="text-base font-bold text-[#0f172a] dark:text-white">
                  ข้อกำหนดเบื้องต้น (Prerequisites)
                </h2>
                <p className="text-xs text-[#64748b] dark:text-slate-400 mt-0.5">
                  ซอฟต์แวร์และสภาพแวดล้อมที่ต้องเตรียมบนเครื่องเซิร์ฟเวอร์
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <div className="p-3 rounded-[10px] border border-[#e2e8f0] dark:border-slate-800 bg-[#f8fafc] dark:bg-slate-800/40">
                <span className="font-mono text-xs font-bold text-[#0284c7] dark:text-sky-400 block">
                  Node.js v20+
                </span>
                <p className="text-[11.5px] text-[#475569] dark:text-slate-300 mt-1">
                  รองรับ Next.js 16, React 19 และ npm 10+
                </p>
              </div>
              <div className="p-3 rounded-[10px] border border-[#e2e8f0] dark:border-slate-800 bg-[#f8fafc] dark:bg-slate-800/40">
                <span className="font-mono text-xs font-bold text-[#7e22ce] dark:text-purple-400 block">
                  PostgreSQL 15+
                </span>
                <p className="text-[11.5px] text-[#475569] dark:text-slate-300 mt-1">
                  UTF8, JSONB, Enums และ PL/pgSQL Trigger
                </p>
              </div>
              <div className="p-3 rounded-[10px] border border-[#e2e8f0] dark:border-slate-800 bg-[#f8fafc] dark:bg-slate-800/40">
                <span className="font-mono text-xs font-bold text-[#0f766e] dark:text-teal-400 block">
                  Storage & Build
                </span>
                <p className="text-[11.5px] text-[#475569] dark:text-slate-300 mt-1">
                  พื้นที่สำหรับ storage/ และ build-essential
                </p>
              </div>
            </div>

            <div className="flex items-start gap-2.5 p-3 rounded-[10px] bg-[#eff6ff] dark:bg-sky-950/40 border border-[#bae6fd] dark:border-sky-800/70 text-xs text-[#0369a1] dark:text-sky-300">
              <WifiOff size={15} strokeWidth={1.75} className="shrink-0 mt-0.5" />
              <span>
                <strong>รองรับเครือข่าย Intranet:</strong> ไม่มี External CDN หรือ Google Fonts ที่บล็อกการโหลด ใช้งานได้ลื่นไหลบน LAN ภายใน ปข.6
              </span>
            </div>
          </div>

          <CodeBlock
            code={PREREQ_CHECK_CMD}
            language="bash"
            title="ตรวจสอบเวอร์ชันเครื่องมือ"
          />
        </section>

        {/* Step 02: Clone & Install */}
        <section
          id="setup-install"
          className="scroll-mt-32 bg-white dark:bg-slate-900 rounded-[14px] border border-[#e2e8f0] dark:border-slate-800 p-5 sm:p-6 shadow-[0_1px_3px_0_rgba(15,23,42,0.04)] flex flex-col justify-between gap-4"
        >
          <div className="space-y-3">
            <div className="flex items-start gap-3 border-b border-[#f1f5f9] dark:border-slate-800 pb-4">
              <div className="w-9 h-9 rounded-[10px] bg-[#e0f2fe] dark:bg-sky-950/60 text-[#0284c7] dark:text-sky-400 border border-[#bae6fd] dark:border-sky-800 flex items-center justify-center shrink-0 font-mono text-sm font-bold">
                02
              </div>
              <div>
                <h2 className="text-base font-bold text-[#0f172a] dark:text-white">
                  ดาวน์โหลดโค้ดและติดตั้ง Dependencies
                </h2>
                <p className="text-xs text-[#64748b] dark:text-slate-400 mt-0.5">
                  โคลนซอร์สโค้ด ติดตั้งแพ็กเกจทั้งหมด และสร้างคีย์ลับสำหรับ JWT Session
                </p>
              </div>
            </div>

            <p className="text-xs text-[#475569] dark:text-slate-300 leading-relaxed">
              ติดตั้งแพ็กเกจตาม <code className="font-mono text-[11px] px-1.5 py-0.5 rounded bg-[#f1f5f9] dark:bg-slate-800 text-[#0f172a] dark:text-slate-200">package-lock.json</code>{" "}
              และสร้างค่าสุ่ม 32-byte สำหรับนำไปใส่ในตัวแปร{" "}
              <code className="font-mono text-[11px] px-1.5 py-0.5 rounded bg-[#f1f5f9] dark:bg-slate-800 text-[#0369a1] dark:text-sky-300">NEXTAUTH_SECRET</code>{" "}
              ในขั้นตอนถัดไป
            </p>
          </div>

          <CodeBlock
            code={INSTALL_CMD}
            language="bash"
            title="Clone, Install & Generate Secret"
          />
        </section>
      </div>

      {/* Step 03: Environment Variables (Balanced Side-by-Side Table + .env Template) */}
      <section
        id="setup-env"
        className="scroll-mt-32 bg-white dark:bg-slate-900 rounded-[14px] border border-[#e2e8f0] dark:border-slate-800 p-5 sm:p-6 shadow-[0_1px_3px_0_rgba(15,23,42,0.04)] space-y-5"
      >
        <div className="flex items-start gap-3 border-b border-[#f1f5f9] dark:border-slate-800 pb-4">
          <div className="w-9 h-9 rounded-[10px] bg-[#fef3c7] dark:bg-amber-950/60 text-[#b45309] dark:text-amber-300 border border-[#fde68a] dark:border-amber-800 flex items-center justify-center shrink-0 font-mono text-sm font-bold">
            03
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-bold text-[#0f172a] dark:text-white">
              ตั้งค่าตัวแปรสภาพแวดล้อม (<code className="font-mono text-sm">.env</code>)
            </h2>
            <p className="text-xs sm:text-[13.5px] text-[#64748b] dark:text-slate-400 mt-0.5">
              สร้างไฟล์ <code className="font-mono">.env</code> ที่โฟลเดอร์รากของโปรเจ็ค (ห้าม commit ขึ้น Git)
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
          <div className="xl:col-span-7 overflow-x-auto rounded-[12px] border border-[#e2e8f0] dark:border-slate-800">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#f8fafc] dark:bg-slate-800/60 text-[#64748b] dark:text-slate-400 border-b border-[#e2e8f0] dark:border-slate-800 text-[11px]">
                <tr>
                  <th className="py-2.5 px-3.5 font-semibold">ตัวแปร</th>
                  <th className="py-2.5 px-3.5 font-semibold">ความจำเป็น</th>
                  <th className="py-2.5 px-3.5 font-semibold">คำอธิบาย & ไฟล์ที่เรียกใช้</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#f1f5f9] dark:divide-slate-800">
                {ENV_VAR_ITEMS.map((env) => (
                  <tr
                    key={env.name}
                    className="hover:bg-[#f8fafc] dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <td className="py-2.5 px-3.5 font-mono font-bold text-[#0f172a] dark:text-white whitespace-nowrap align-top">
                      {env.name}
                    </td>
                    <td className="py-2.5 px-3.5 whitespace-nowrap align-top">
                      {env.required ? (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#fef2f2] text-[#dc2626] border border-rose-200 dark:bg-rose-950/70 dark:text-rose-300 dark:border-rose-800">
                          จำเป็น
                        </span>
                      ) : (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#f1f5f9] text-[#64748b] border border-[#e2e8f0] dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700">
                          ไม่บังคับ
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 px-3.5 space-y-1">
                      <p className="text-[#334155] dark:text-slate-200">
                        {env.description}
                      </p>
                      <p className="font-mono text-[10.5px] text-[#64748b] dark:text-slate-400">
                        ใช้ใน: {env.usedIn}
                      </p>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="xl:col-span-5">
            <CodeBlock
              code={ENV_TEMPLATE_CODE}
              language="dotenv"
              title=".env (ตัวอย่างไฟล์พร้อมคัดลอก)"
              toastMessage="คัดลอกตัวอย่างไฟล์ .env แล้ว"
              maxHeightClass="max-h-[420px]"
            />
          </div>
        </div>
      </section>

      {/* Step 04: Database, Prisma 7 & Trigger (Side-by-Side CLI + Trigger SQL) */}
      <section
        id="setup-db"
        className="scroll-mt-32 bg-white dark:bg-slate-900 rounded-[14px] border border-[#e2e8f0] dark:border-slate-800 p-5 sm:p-6 shadow-[0_1px_3px_0_rgba(15,23,42,0.04)] space-y-4"
      >
        <div className="flex items-start gap-3 border-b border-[#f1f5f9] dark:border-slate-800 pb-4">
          <div className="w-9 h-9 rounded-[10px] bg-[#f3e8ff] dark:bg-purple-950/60 text-[#7e22ce] dark:text-purple-300 border border-[#e9d5ff] dark:border-purple-800 flex items-center justify-center shrink-0 font-mono text-sm font-bold">
            04
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-bold text-[#0f172a] dark:text-white">
              สร้างฐานข้อมูล PostgreSQL, Push Schema และติดตั้ง Trigger
            </h2>
            <p className="text-xs sm:text-[13.5px] text-[#64748b] dark:text-slate-400 mt-0.5">
              โปรเจ็คใช้ Prisma 7 ร่วมกับ <code className="font-mono">prisma.config.ts</code> และ <code className="font-mono">@prisma/adapter-pg</code>
            </p>
          </div>
        </div>

        <div className="flex items-start gap-2.5 p-3.5 rounded-[10px] bg-[#f8fafc] dark:bg-slate-800/60 border border-[#e2e8f0] dark:border-slate-700 text-xs text-[#334155] dark:text-slate-300">
          <ShieldCheck
            size={16}
            strokeWidth={1.75}
            className="text-[#0284c7] shrink-0 mt-0.5"
          />
          <div>
            <span className="font-semibold text-[#0f172a] dark:text-white">
              หมายเหตุสถาปัตยกรรม Prisma 7:{" "}
            </span>
            ไฟล์ <code className="font-mono text-[11px]">prisma/schema.prisma</code> ไม่ระบุ{" "}
            <code className="font-mono text-[11px]">url</code> ใน datasource แต่จะอ่านจาก{" "}
            <code className="font-mono text-[11px]">prisma.config.ts</code> สำหรับคำสั่ง CLI และใช้{" "}
            <code className="font-mono text-[11px]">Pool + PrismaPg</code> ใน{" "}
            <code className="font-mono text-[11px]">src/lib/prisma.ts</code> (max pool = 15)
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
          <CodeBlock
            code={DB_SETUP_CMD}
            language="bash"
            title="1) สร้างฐานข้อมูล & Push Schema (19 ตาราง)"
            maxHeightClass="max-h-[300px]"
          />
          <CodeBlock
            code={WELCOME_POPUP_TRIGGER_SQL}
            language="sql"
            title="2) ติดตั้ง Welcome Popup Trigger (psql -U postgres -d db_reg)"
            toastMessage="คัดลอก SQL Trigger แล้ว"
            maxHeightClass="max-h-[300px]"
          />
        </div>
      </section>

      {/* Step 05: Database Seeding & Default Accounts */}
      <section
        id="setup-seed"
        className="scroll-mt-32 bg-white dark:bg-slate-900 rounded-[14px] border border-[#e2e8f0] dark:border-slate-800 p-5 sm:p-6 shadow-[0_1px_3px_0_rgba(15,23,42,0.04)] space-y-5"
      >
        <div className="flex items-start gap-3 border-b border-[#f1f5f9] dark:border-slate-800 pb-4">
          <div className="w-9 h-9 rounded-[10px] bg-[#ecfdf5] dark:bg-emerald-950/60 text-[#047857] dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800 flex items-center justify-center shrink-0 font-mono text-sm font-bold">
            05
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-bold text-[#0f172a] dark:text-white">
              นำเข้าข้อมูลเริ่มต้น (Database Seeding)
            </h2>
            <p className="text-xs sm:text-[13.5px] text-[#64748b] dark:text-slate-400 mt-0.5">
              สคริปต์ <code className="font-mono">prisma/seed.ts</code> จะสร้างข้อมูลตั้งต้นทั้งหมดอย่างปลอดภัยด้วย <code className="font-mono">upsert</code>
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
          <div className="lg:col-span-5">
            <CodeBlock
              code={SEED_CMD}
              language="bash"
              title="รัน Seed ข้อมูลตั้งต้น"
            />
          </div>
          <div className="lg:col-span-7 p-4 rounded-[12px] bg-[#f8fafc] dark:bg-slate-800/40 border border-[#e2e8f0] dark:border-slate-800 space-y-2.5">
            <p className="text-xs font-bold text-[#0f172a] dark:text-white">
              ชุดข้อมูลที่สร้างให้อัตโนมัติหลังรัน Seed:
            </p>
            <div className="flex flex-wrap gap-2">
              {SEED_SUMMARY_CHIPS.map((chip) => (
                <span
                  key={chip}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-white dark:bg-slate-900 text-[#334155] dark:text-slate-200 border border-[#e2e8f0] dark:border-slate-700 shadow-2xs"
                >
                  <CheckCircle2
                    size={12}
                    strokeWidth={2}
                    className="text-[#10b981] shrink-0"
                  />
                  {chip}
                </span>
              ))}
            </div>
          </div>
        </div>

        <div className="space-y-3">
          <h3 className="text-xs font-bold text-[#0f172a] dark:text-white">
            บัญชีผู้ใช้งานเริ่มต้น (Default Accounts)
          </h3>

          <div className="overflow-x-auto rounded-[12px] border border-[#e2e8f0] dark:border-slate-800">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#f8fafc] dark:bg-slate-800/60 text-[#64748b] dark:text-slate-400 border-b border-[#e2e8f0] dark:border-slate-800 text-[11px]">
                <tr>
                  <th className="py-2.5 px-3.5 font-semibold">Username</th>
                  <th className="py-2.5 px-3.5 font-semibold">รหัสผ่านเริ่มต้น</th>
                  <th className="py-2.5 px-3.5 font-semibold">สิทธิ์ (Role)</th>
                  <th className="py-2.5 px-3.5 font-semibold">สังกัด</th>
                  <th className="py-2.5 px-3.5 font-semibold">ขอบเขตการใช้งาน</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#f1f5f9] dark:divide-slate-800">
                {SEED_ACCOUNTS.map((acc) => (
                  <tr
                    key={acc.username}
                    className="hover:bg-[#f8fafc] dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <td className="py-2.5 px-3.5 font-mono font-bold text-[#0f172a] dark:text-white whitespace-nowrap">
                      {acc.username}
                    </td>
                    <td className="py-2.5 px-3.5 font-mono text-[#64748b] dark:text-slate-300 whitespace-nowrap">
                      {acc.password}
                    </td>
                    <td className="py-2.5 px-3.5 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold border ${
                          acc.role === "admin"
                            ? "bg-[#e0f2fe] text-[#0369a1] border-[#bae6fd] dark:bg-sky-950/70 dark:text-sky-300 dark:border-sky-800"
                            : acc.role === "department_user"
                              ? "bg-[#f3e8ff] text-[#7e22ce] border-[#e9d5ff] dark:bg-purple-950/70 dark:text-purple-300 dark:border-purple-800"
                              : "bg-[#fef3c7] text-[#b45309] border-[#fde68a] dark:bg-amber-950/70 dark:text-amber-300 dark:border-amber-800"
                        }`}
                      >
                        {acc.roleThai}
                      </span>
                    </td>
                    <td className="py-2.5 px-3.5 text-[#334155] dark:text-slate-300 whitespace-nowrap">
                      {acc.affiliation}
                    </td>
                    <td className="py-2.5 px-3.5 text-[#64748b] dark:text-slate-400">
                      {acc.capabilities}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex items-start gap-2.5 p-3 rounded-[10px] bg-[#fffbeb] dark:bg-amber-950/40 border border-amber-200/80 dark:border-amber-800/70 text-xs text-amber-800 dark:text-amber-300">
            <AlertTriangle
              size={15}
              strokeWidth={2}
              className="shrink-0 mt-0.5 text-[#f59e0b]"
            />
            <span>
              <strong>คำเตือนด้านความปลอดภัย:</strong> หลังขึ้นระบบ Production ให้เปลี่ยนรหัสผ่านของบัญชี{" "}
              <code className="font-mono font-bold">admin</code> และปิดหรือลบบัญชีทดสอบ{" "}
              <code className="font-mono">user_rp</code> /{" "}
              <code className="font-mono">user_maesod</code> ทันทีผ่านเมนู &ldquo;ผู้ใช้งานและสิทธิ์&rdquo;
            </span>
          </div>
        </div>
      </section>

      {/* Step 06: Private File Storage (Clean 3-Column Bento Grid) */}
      <section
        id="setup-storage"
        className="scroll-mt-32 bg-white dark:bg-slate-900 rounded-[14px] border border-[#e2e8f0] dark:border-slate-800 p-5 sm:p-6 shadow-[0_1px_3px_0_rgba(15,23,42,0.04)] space-y-4"
      >
        <div className="flex items-start gap-3 border-b border-[#f1f5f9] dark:border-slate-800 pb-4">
          <div className="w-9 h-9 rounded-[10px] bg-[#ccfbf1] dark:bg-teal-950/60 text-[#0f766e] dark:text-teal-300 border border-[#99f6e4] dark:border-teal-800 flex items-center justify-center shrink-0 font-mono text-sm font-bold">
            06
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-bold text-[#0f172a] dark:text-white">
              เตรียมโครงสร้างพื้นที่จัดเก็บไฟล์ (Private Storage)
            </h2>
            <p className="text-xs sm:text-[13.5px] text-[#64748b] dark:text-slate-400 mt-0.5">
              ไฟล์อัปโหลดทั้งหมดถูกเก็บนอก <code className="font-mono">public/</code> และให้บริการผ่าน{" "}
              <code className="font-mono">/api/files/[category]/[filename]</code> พร้อมตรวจสิทธิ์ RBAC และสแกน Magic Bytes
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {STORAGE_CATEGORIES_DOC.map((cat) => (
            <div
              key={cat.folder}
              className="p-3.5 rounded-[12px] border border-[#e2e8f0] dark:border-slate-800 bg-[#f8fafc] dark:bg-slate-800/40 hover:border-[#cbd5e1] dark:hover:border-slate-700 transition-colors space-y-1.5"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-xs font-bold text-[#0f172a] dark:text-white truncate">
                  {cat.folder}
                </span>
                <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-white dark:bg-slate-900 text-[#0369a1] dark:text-sky-300 border border-[#e2e8f0] dark:border-slate-700 shrink-0">
                  {cat.defaultLimit}
                </span>
              </div>
              <p className="text-[11.5px] text-[#334155] dark:text-slate-300 leading-relaxed">
                {cat.purpose}
              </p>
              <p className="font-mono text-[10px] text-[#64748b] dark:text-slate-400 truncate">
                {cat.apiPath}
              </p>
            </div>
          ))}
        </div>

        <CodeBlock
          code={STORAGE_SETUP_CMD}
          language="bash"
          title="สร้างโฟลเดอร์ storage/ และตั้งสิทธิ์ (Linux)"
        />
      </section>

      {/* Step 07: Development, Production, Nginx & Backup */}
      <section
        id="setup-deploy"
        className="scroll-mt-32 bg-white dark:bg-slate-900 rounded-[14px] border border-[#e2e8f0] dark:border-slate-800 p-5 sm:p-6 shadow-[0_1px_3px_0_rgba(15,23,42,0.04)] space-y-4"
      >
        <div className="flex items-start gap-3 border-b border-[#f1f5f9] dark:border-slate-800 pb-4">
          <div className="w-9 h-9 rounded-[10px] bg-[#ffedd5] dark:bg-orange-950/60 text-[#c2410c] dark:text-orange-300 border border-[#fed7aa] dark:border-orange-800 flex items-center justify-center shrink-0 font-mono text-sm font-bold">
            07
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-bold text-[#0f172a] dark:text-white">
              การรันพัฒนา (Dev), Production Deployment, Nginx และ Backup
            </h2>
            <p className="text-xs sm:text-[13.5px] text-[#64748b] dark:text-slate-400 mt-0.5">
              คำสั่งรันเซิร์ฟเวอร์ การตั้งค่า Reverse Proxy รองรับไฟล์ 50MB และสคริปต์สำรองข้อมูล
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
          <CodeBlock
            code={DEV_AND_PROD_CMD}
            language="bash"
            title="Development & Production (PM2)"
            maxHeightClass="max-h-[340px]"
          />
          <CodeBlock
            code={NGINX_CONFIG_SNIPPET}
            language="nginx"
            title="/etc/nginx/sites-available/thp-region6"
            toastMessage="คัดลอกการตั้งค่า Nginx แล้ว"
            maxHeightClass="max-h-[340px]"
          />
        </div>

        <CodeBlock
          code={BACKUP_CMD}
          language="bash"
          title="Database & Private Storage Backup Commands (แนะนำสำรองคู่กันทุกวัน)"
          toastMessage="คัดลอกคำสั่งสำรองข้อมูลแล้ว"
        />
      </section>

      {/* Step 08: Troubleshooting */}
      <section
        id="setup-troubleshoot"
        className="scroll-mt-32 bg-white dark:bg-slate-900 rounded-[14px] border border-[#e2e8f0] dark:border-slate-800 p-5 sm:p-6 shadow-[0_1px_3px_0_rgba(15,23,42,0.04)] space-y-4"
      >
        <div className="flex items-start gap-3 border-b border-[#f1f5f9] dark:border-slate-800 pb-4">
          <div className="w-9 h-9 rounded-[10px] bg-[#fef2f2] dark:bg-rose-950/60 text-[#dc2626] dark:text-rose-400 border border-rose-200 dark:border-rose-800 flex items-center justify-center shrink-0 font-mono text-sm font-bold">
            08
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-bold text-[#0f172a] dark:text-white">
              การตรวจสอบและแก้ปัญหาที่พบบ่อย (Troubleshooting)
            </h2>
            <p className="text-xs sm:text-[13.5px] text-[#64748b] dark:text-slate-400 mt-0.5">
              แนวทางแก้ไขข้อผิดพลาดทั่วไปขณะติดตั้งหรือย้ายเครื่องเซิร์ฟเวอร์
            </p>
          </div>
        </div>

        <div className="space-y-2.5">
          {TROUBLESHOOTING_ITEMS.map((item) => {
            const isOpen = openTroubleshootId === item.id;
            return (
              <div
                key={item.id}
                className="rounded-[12px] border border-[#e2e8f0] dark:border-slate-800 overflow-hidden bg-[#f8fafc]/50 dark:bg-slate-800/30"
              >
                <button
                  type="button"
                  onClick={() => setOpenTroubleshootId(isOpen ? "" : item.id)}
                  className="w-full px-4 py-3 text-left flex items-center justify-between gap-3 hover:bg-[#f8fafc] dark:hover:bg-slate-800/60 transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <AlertTriangle
                      size={15}
                      strokeWidth={1.75}
                      className="text-[#f59e0b] shrink-0"
                    />
                    <span className="text-xs sm:text-[13px] font-semibold text-[#0f172a] dark:text-white">
                      {item.symptom}
                    </span>
                  </div>
                  <ChevronDown
                    size={16}
                    strokeWidth={1.75}
                    className={`text-[#64748b] shrink-0 transition-transform duration-200 ${
                      isOpen ? "rotate-180" : ""
                    }`}
                  />
                </button>

                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.18 }}
                      className="overflow-hidden border-t border-[#e2e8f0] dark:border-slate-800 bg-white dark:bg-slate-900"
                    >
                      <div className="p-4 space-y-2.5 text-xs">
                        <div>
                          <span className="font-bold text-[#64748b] dark:text-slate-400">
                            สาเหตุ:{" "}
                          </span>
                          <span className="text-[#334155] dark:text-slate-300">
                            {item.cause}
                          </span>
                        </div>
                        <div>
                          <span className="font-bold text-[#10b981]">
                            วิธีแก้ไข:{" "}
                          </span>
                          <span className="text-[#0f172a] dark:text-slate-100">
                            {item.solution}
                          </span>
                        </div>
                        {item.command && (
                          <div className="pt-1">
                            <CodeBlock
                              code={item.command}
                              language="bash"
                              title="คำสั่งแก้ไข"
                            />
                          </div>
                        )}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
