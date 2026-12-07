export type ChangelogCategory =
  | "feature"
  | "design"
  | "improvement"
  | "security"
  | "fix";

export interface ChangelogItem {
  category: ChangelogCategory;
  title: string;
  detail: string;
}

export interface ChangelogRelease {
  version: string;
  dateLabel: string;
  isoDate: string;
  title: string;
  summary: string;
  highlightTag?: {
    label: string;
    tone: "postal" | "mint" | "sunshine" | "lilac" | "skypop";
  };
  accentHex: string;
  items: ChangelogItem[];
}

export const CHANGELOG_CATEGORY_META: Record<
  ChangelogCategory,
  {
    label: string;
    shortLabel: string;
    badgeBg: string;
    badgeText: string;
    pillInactiveBg: string;
    dotColor: string;
  }
> = {
  feature: {
    label: "ฟีเจอร์ใหม่",
    shortLabel: "ใหม่",
    badgeBg: "bg-[#34D399]",
    badgeText: "text-[#18181B]",
    pillInactiveBg: "bg-[#D1FAE5]",
    dotColor: "#34D399",
  },
  design: {
    label: "หน้าตาเว็บ",
    shortLabel: "ดีไซน์",
    badgeBg: "bg-[#C084FC]",
    badgeText: "text-[#18181B]",
    pillInactiveBg: "bg-[#F3E8FF]",
    dotColor: "#C084FC",
  },
  improvement: {
    label: "ปรับปรุง",
    shortLabel: "ปรับปรุง",
    badgeBg: "bg-[#38BDF8]",
    badgeText: "text-[#18181B]",
    pillInactiveBg: "bg-[#E0F2FE]",
    dotColor: "#38BDF8",
  },
  security: {
    label: "ปลอดภัย",
    shortLabel: "ปลอดภัย",
    badgeBg: "bg-[#FF3B30]",
    badgeText: "text-white",
    pillInactiveBg: "bg-[#FEE2E2]",
    dotColor: "#FF3B30",
  },
  fix: {
    label: "แก้ไข",
    shortLabel: "แก้ไข",
    badgeBg: "bg-[#FFD43B]",
    badgeText: "text-[#18181B]",
    pillInactiveBg: "bg-[#FEF08A]",
    dotColor: "#FFD43B",
  },
};

export const CHANGELOG_CATEGORY_ORDER: readonly ChangelogCategory[] = [
  "feature",
  "design",
  "improvement",
  "security",
  "fix",
] as const;

/**
 * Daily release history of Thailand Post Region 6 Portal
 * Written in short, friendly Thai for all staff members (10 พ.ย. – 8 ธ.ค. 2569).
 */
export const CHANGELOG_RELEASES: readonly ChangelogRelease[] = [
  {
    version: "v2.5",
    dateLabel: "8 ธ.ค. 2569",
    isoDate: "2026-12-08",
    title: "ปฏิทินติดตามกำหนดส่งงาน และระบบส่งไฟล์ตอบกลับ PDF",
    summary:
      "ติดตามงานที่มีกำหนดส่งได้ชัดเจนขึ้น พร้อมแนบและตรวจไฟล์ตอบกลับจากที่ทำการได้ในคลิกเดียว รวมถึงแผนผังฐานข้อมูลและคู่มือติดตั้งระบบสำหรับผู้ดูแล",
    highlightTag: {
      label: "ล่าสุด",
      tone: "postal",
    },
    accentHex: "#FF3B30",
    items: [
      {
        category: "feature",
        title: "ปฏิทินติดตามกำหนดส่งงาน (รายเดือน / รายสัปดาห์ / ขยายเต็มจอ)",
        detail:
          "เพิ่มเมนูปฏิทินติดตามงานใต้งานสารบรรณ ใช้ได้ทั้งผู้ส่งและที่ทำการไปรษณีย์ กรองได้หลายเงื่อนไขพร้อมกัน ค้นหาได้ถึงเนื้อหาเอกสาร และขยายเต็มจอเมื่อมีงานจำนวนมาก",
      },
      {
        category: "feature",
        title: "ส่งไฟล์ตอบกลับเอกสาร และหน้าต่างตรวจไฟล์แบบแบ่งครึ่งจอ",
        detail:
          "ที่ทำการไปรษณีย์แนบไฟล์ PDF ตอบกลับพร้อมตรวจตัวอย่างและระบุหมายเหตุได้ และผู้ส่งคลิกเปิดตรวจไฟล์ของแต่ละ ปณ. จากหน้าปฏิทินได้ทันที สลับดูทีละแห่งได้ต่อเนื่อง",
      },
      {
        category: "feature",
        title: "ตั้งค่านโยบายประเภทและขนาดไฟล์ตอบกลับได้จากหน้า Admin",
        detail:
          "แอดมินกำหนดชนิดไฟล์และขนาดสูงสุดของไฟล์ตอบกลับ ปณ. ได้เอง พร้อมชุดตั้งค่าสำเร็จรูปและช่องลองทดสอบไฟล์ก่อนบันทึก",
      },
      {
        category: "design",
        title: "ปรับโฉมคอลัมน์กำหนดส่งงาน และฟอร์มเพิ่มเอกสารให้ใช้ง่ายขึ้น",
        detail:
          "แสดงกำหนดส่งงานในหน้าเอกสารและแดชบอร์ดให้สะอาด อ่านง่าย แยกงานที่ส่งครบแล้วกับงานเลยกำหนดชัดเจน และแสดงช่องวันกำหนดส่งอัตโนมัติเมื่อเลือก ปณ. ปลายทาง",
      },
      {
        category: "security",
        title: "สแกนความปลอดภัยไฟล์ตอบกลับเชิงลึก & โหลดไฟล์ PDF เร็วขึ้น",
        detail:
          "เก็บไฟล์ตอบกลับในพื้นที่ส่วนตัวจำกัดสิทธิ์เฉพาะผู้เกี่ยวข้อง สแกนป้องกันสคริปต์อันตรายและไฟล์ปลอมแปลงอัตโนมัติ พร้อมสตรีมไฟล์แบบประหยัดหน่วยความจำ",
      },
      {
        category: "feature",
        title: "เมนูโครงสร้างฐานข้อมูล & ติดตั้ง ในระบบผู้ดูแล",
        detail:
          "เพิ่มเมนูใหม่ภายใต้ระบบบริหารจัดการของผู้ดูแล พร้อมรองรับการค้นหาด่วนผ่าน Omni-Search (Ctrl+K) และแสดงจำนวนข้อมูลจริงของแต่ละตารางแบบเรียลไทม์",
      },
      {
        category: "feature",
        title: "แผนผัง ER-Diagram แบบโต้ตอบได้ & พจนานุกรมข้อมูลครบ 19 ตาราง",
        detail:
          "ดูความสัมพันธ์ PK/FK, Enums, Indexes และ Database Trigger ลากจัดตำแหน่ง ซูม ขยายเต็มจอ กรองตามกลุ่มงาน คลิกดูรายละเอียดรายตาราง และคัดลอกโค้ด Mermaid ER ได้ทันที",
      },
      {
        category: "feature",
        title:
          "คู่มือติดตั้งและตั้งค่าโปรเจ็คแบบละเอียด 8 ขั้นตอน พร้อมเช็กลิสต์",
        detail:
          "ครอบคลุมโครงสร้างโฟลเดอร์ การตั้งค่า .env, PostgreSQL & Prisma 7, การรัน Seed, พื้นที่จัดเก็บไฟล์ส่วนตัว, การขึ้นระบบจริง (PM2/Nginx/Backup) และแนวทางแก้ปัญหา พร้อมปุ่มคัดลอกคำสั่งทุกชุด",
      },
    ],
  },
  {
    version: "v2.4",
    dateLabel: "7 ธ.ค. 2569",
    isoDate: "2026-12-07",
    title: "ทำเนียบผู้บริหาร ป๊อปอัปหน้าแรก และเสริมความปลอดภัย",
    summary: "เพิ่มฟีเจอร์ใหม่หลายส่วน พร้อมตั้งโหมดสบายตาเป็นค่าเริ่มต้น",
    highlightTag: {
      label: "ผู้บริหาร & แอดมิน",
      tone: "skypop",
    },
    accentHex: "#38BDF8",
    items: [
      {
        category: "feature",
        title: "ทำเนียบผู้บริหาร ปข.6",
        detail:
          "ดูโครงสร้างผู้บริหาร ตำแหน่ง และหน้าที่รับผิดชอบแบบแผนผัง พร้อมค้นหาได้ทันที",
      },
      {
        category: "feature",
        title: "บันทึกการอัปเดตระบบ (Changelog)",
        detail:
          "เพิ่มปุ่มดูประวัติการอัปเดตตั้งแต่ต้นจนถึงปัจจุบัน เหนือป้าย ฮ.ฮูก",
      },
      {
        category: "feature",
        title: "จัดการป๊อปอัปต้อนรับและเงื่อนไขการอัปโหลดไฟล์",
        detail:
          "แอดมินสร้างประกาศป๊อปอัปหน้าแรก และกำหนดขนาดหรือชนิดไฟล์ที่อนุญาตได้เอง",
      },
      {
        category: "design",
        title: "เปิดโหมดสบายตาเป็นค่าเริ่มต้น & อัปเดตไอคอนเว็บ",
        detail:
          "เข้าหน้าแรกแล้วอ่านสบายตาทันที เปลี่ยนไอคอนเว็บไซต์ใหม่ และจัดเรียงเมนูหลังบ้านให้ใช้ง่ายขึ้น",
      },
      {
        category: "security",
        title: "เสริมความปลอดภัยทั่วระบบ & โหลดหน้าแรกไวขึ้น",
        detail:
          "เพิ่มการตรวจสอบสิทธิ์และคัดกรองข้อมูล ป้องกันการใช้งานไม่ปลอดภัย พร้อมปรับหน้าเว็บให้เปิดเร็วขึ้น",
      },
    ],
  },
  {
    version: "v2.1",
    dateLabel: "2 ธ.ค. 2569",
    isoDate: "2026-12-02",
    title: "จัดหน้าแรกได้เอง โหมดสบายตา และเปลี่ยนรหัสผ่าน",
    summary: "ปรับแต่งหน้าเว็บตามความถนัดของแต่ละคนได้อิสระ",
    highlightTag: {
      label: "ปรับแต่งได้เอง",
      tone: "lilac",
    },
    accentHex: "#C084FC",
    items: [
      {
        category: "feature",
        title: "ปุ่มจัดหน้าแรก แบบ Bento Grid & ขยายเต็มจอ",
        detail:
          "สลับรูปแบบหน้าเว็บ ย้ายตำแหน่ง ซ่อนหรือแสดงหัวข้อ และขยายแต่ละส่วนเต็มจอได้ บันทึกอัตโนมัติในเครื่อง",
      },
      {
        category: "design",
        title: "โหมดสบายตา (Lite Mode)",
        detail:
          "ลดเส้นขอบหนาและปรับขนาดตัวอักษรให้อ่านง่าย เหมาะกับผู้ใช้งานทุกช่วงวัย",
      },
      {
        category: "feature",
        title: "เปลี่ยนรหัสผ่านเอง & กรองเอกสารละเอียดขึ้น",
        detail:
          "เจ้าหน้าที่เปลี่ยนรหัสผ่านได้เอง ค้นหาเอกสารได้หลายเงื่อนไข และดูรายการเอกสารรอรับทราบได้จากแดชบอร์ด",
      },
      {
        category: "design",
        title: "นกฮูก ฮ.ฮูก บินเล่นขอบจอ & เมนูเรียงตามที่จัด",
        detail:
          "เพิ่มลูกเล่นมาสคอตนกฮูกเปิด/ปิดได้ และปรับแถบเมนูด้านบนให้เรียงตรงตามหัวข้อที่จัดไว้",
      },
      {
        category: "fix",
        title: "ปรับข้อความข่าวบนหน้าแรกให้อ่านง่ายขึ้น",
        detail: "แก้ไขการแสดงหัวข้อและย่อหน้าบนการ์ดข่าวให้สวยงามตรงตามต้นฉบับ",
      },
    ],
  },
  {
    version: "v2.0",
    dateLabel: "1 ธ.ค. 2569",
    isoDate: "2026-12-01",
    title: "พลิกโฉมหน้าแรกสไตล์ไปรษณีย์ยุคใหม่ & อัปเกรดหลังบ้าน",
    summary: "ยกเครื่องดีไซน์หน้าเว็บใหม่ทั้งหมด พร้อมตารางค้นหาที่เร็วขึ้น",
    highlightTag: {
      label: "โฉมใหม่",
      tone: "sunshine",
    },
    accentHex: "#FFD43B",
    items: [
      {
        category: "design",
        title: "ดีไซน์หน้าแรกใหม่สไตล์ไปรษณีย์สดใส",
        detail:
          "ปรับหน้าตาใหม่ทั้งหมด อ่านง่าย แยกสีตามส่วนงาน และเพิ่มป้ายเครดิตผู้พัฒนา ฮ.ฮูก",
      },
      {
        category: "feature",
        title: "ค้นหาด่วนจุดเดียว & ปักหมุดระบบที่ใช้ประจำ",
        detail:
          "ค้นหาทั้งระบบงานและหนังสือเวียนจากช่องเดียว พร้อมกดติดดาวปักหมุดระบบโปรดไว้ด้านบน",
      },
      {
        category: "feature",
        title: "ข่าวสารแบบแกลเลอรี & หนังสือเวียนเน้นระดับความเร่งด่วน",
        detail:
          "แสดงข่าวเด่นชัดขึ้น และแยกป้ายสีหนังสือด่วนที่สุด ด่วนมาก และด่วนให้สะดุดตาทันที",
      },
      {
        category: "improvement",
        title: "ตารางค้นหาลื่นไหลขึ้น & กู้คืนเอกสารหลายรายการพร้อมกัน",
        detail:
          "ค้นหาเอกสาร ข่าว และสมุดโทรศัพท์เร็วขึ้น รองรับไฟล์ภาษาไทยเสถียรขึ้น และกู้คืนหรือลบหลายรายการในถังขยะได้",
      },
    ],
  },
  {
    version: "v1.3",
    dateLabel: "30 พ.ย. 2569",
    isoDate: "2026-11-30",
    title: "จัดระเบียบแผงผู้ดูแลระบบใหม่",
    summary: "แยกเมนูหลังบ้านเป็นหมวดหมู่ชัดเจน ดูแลระบบสะดวกขึ้น",
    accentHex: "#38BDF8",
    items: [
      {
        category: "improvement",
        title: "แบ่งหน้าผู้ดูแลระบบเป็นหมวดหมู่ชัดเจน",
        detail:
          "แยกหน้าจัดการผู้ใช้ ส่วนงาน ที่ทำการ ประเภทเอกสาร ถังขยะ และประวัติการใช้งานให้ค้นหาง่าย",
      },
      {
        category: "feature",
        title: "เครื่องมือล้างไฟล์ตกค้าง",
        detail:
          "ช่วยตรวจสอบและลบไฟล์เก่าที่ไม่ได้ใช้งานแล้วเพื่อประหยัดพื้นที่เซิร์ฟเวอร์",
      },
      {
        category: "fix",
        title: "ตรวจทานข้อความและป้ายกำกับทั่วระบบ",
        detail:
          "ปรับคำอธิบายในหน้าฟอร์มและปุ่มต่างๆ ให้สื่อสารชัดเจนเข้าใจตรงกัน",
      },
    ],
  },
  {
    version: "v1.2",
    dateLabel: "18 พ.ย. 2569",
    isoDate: "2026-11-18",
    title: "สมุดโทรศัพท์และข้อมูลติดต่อ ปข.6",
    summary: "รวมเบอร์ติดต่อส่วนงานและที่ทำการไปรษณีย์ในเขต 6 ไว้ที่เดียว",
    accentHex: "#34D399",
    items: [
      {
        category: "feature",
        title: "ระบบจัดการสมุดโทรศัพท์",
        detail:
          "เพิ่ม แก้ไข และค้นหาเบอร์โทรศัพท์ส่วนงานและที่ทำการในระบบหลังบ้านได้ง่าย",
      },
      {
        category: "improvement",
        title: "เปิดสมุดโทรศัพท์ค้นหาและกดโทรจากหน้าแรก",
        detail:
          "เชื่อมข้อมูลเบอร์ติดต่อขึ้นหน้าเว็บหลัก ให้เจ้าหน้าที่ค้นหาเบอร์ได้ทันที",
      },
    ],
  },
  {
    version: "v1.1",
    dateLabel: "15 พ.ย. 2569",
    isoDate: "2026-11-15",
    title: "ส่งหนังสือถึงที่ทำการปลายทาง & ดูภาพข่าวเต็มจอ",
    summary: "ติดตามการรับทราบเอกสารของแต่ละที่ทำการได้ครบถ้วน",
    accentHex: "#38BDF8",
    items: [
      {
        category: "feature",
        title: "ระบุที่ทำการปลายทางและเช็กสถานะรับทราบ",
        detail:
          "เลือกที่ทำการที่ต้องรับหนังสือเวียน และติดตามได้ว่าที่ทำการใดเปิดรับทราบแล้ว",
      },
      {
        category: "feature",
        title: "ดูภาพข่าวขยายเต็มจอ & ตารางสืบค้นข้อมูลหน้าแรก",
        detail:
          "กดดูรูปข่าวขนาดใหญ่ได้เต็มตา พร้อมตารางค้นหาเอกสาร ข่าว ระบบงาน และเบอร์โทร",
      },
    ],
  },
  {
    version: "v1.0",
    dateLabel: "10–12 พ.ย. 2569",
    isoDate: "2026-11-10",
    title: "เปิดตัวพอร์ทัล ปข.6 และระบบหลังบ้านรุ่นแรก",
    summary: "วางรากฐานศูนย์รวมงานสารบรรณ ข่าวสาร และคู่มือปฏิบัติงาน",
    highlightTag: {
      label: "จุดเริ่มต้น",
      tone: "skypop",
    },
    accentHex: "#FFD43B",
    items: [
      {
        category: "feature",
        title: "ระบบสารบรรณ ข่าวสาร และศูนย์รวมคู่มือ",
        detail:
          "เริ่มใช้งานระบบลงหนังสือเวียนแนบไฟล์ PDF โพสต์ข่าวประชาสัมพันธ์ และรวมลิงก์ระบบงาน/คู่มือ",
      },
      {
        category: "feature",
        title: "แดชบอร์ดภาพรวม ค้นหาด่วน และประวัติการใช้งาน",
        detail:
          "มีหน้าสรุปข้อมูลภาพรวม ระบบล็อกอินแยกสิทธิ์ ช่องค้นหาด่วน และบันทึกประวัติการทำงานย้อนหลัง",
      },
    ],
  },
];

export const LATEST_CHANGELOG_VERSION = CHANGELOG_RELEASES[0].version;
export const LATEST_CHANGELOG_DATE = CHANGELOG_RELEASES[0].dateLabel;
export const TOTAL_CHANGELOG_ITEMS = CHANGELOG_RELEASES.reduce(
  (sum, rel) => sum + rel.items.length,
  0,
);
