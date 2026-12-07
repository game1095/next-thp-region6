import "dotenv/config";
import bcrypt from "bcrypt";
import { Pool } from "pg";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient, user_role } from "@prisma/client";

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

async function main() {
  console.log("Seeding initial data into db_reg...");

  // 1. Departments (7 ส่วนงานหลัก)
  const defaultDepartments = [
    { code: "รป.", name: "ฝ่ายปฏิบัติการ" },
    { code: "ทข.", name: "ฝ่ายเทคโนโลยีสารสนเทศและการสื่อสาร" },
    { code: "ตล.", name: "ฝ่ายตลาดและการขาย" },
    { code: "อบ.", name: "ฝ่ายอำนวยการและบริการ" },
    { code: "บค.", name: "ฝ่ายบริหารทรัพยากรบุคคล" },
    { code: "ทพ.", name: "ฝ่ายทรัพย์สินและพัสดุ" },
    { code: "กง.", name: "ฝ่ายการเงินและการบัญชี" },
  ];

  const deptMap: Record<string, number> = {};
  for (const dept of defaultDepartments) {
    const record = await prisma.departments.upsert({
      where: { code: dept.code },
      update: { name: dept.name, is_active: true },
      create: { code: dept.code, name: dept.name, is_active: true },
    });
    deptMap[dept.code] = record.id;
  }
  console.log("Departments seeded.");

  // 2. Document Types
  const defaultDocTypes = ["คำสั่ง", "บันทึกข้อความ", "หนังสือเวียน"];
  for (const typeName of defaultDocTypes) {
    const existing = await prisma.document_types.findFirst({
      where: { name: typeName },
    });
    if (!existing) {
      await prisma.document_types.create({
        data: { name: typeName, is_active: true },
      });
    }
  }
  console.log("Document types seeded.");

  // 3. Local POs (ที่ทำการไปรษณีย์)
  const defaultLocalPos = [
    {
      po_code: "65000",
      name: "ปณ.พิษณุโลก",
      province: "พิษณุโลก",
      postcode: "65000",
      contact_info: "055-258-001",
    },
    {
      po_code: "63110",
      name: "ปณ.แม่สอด",
      province: "ตาก",
      postcode: "63110",
      contact_info: "055-531-100",
    },
    {
      po_code: "60000",
      name: "ปณ.นครสวรรค์",
      province: "นครสวรรค์",
      postcode: "60000",
      contact_info: "056-221-001",
    },
    {
      po_code: "62000",
      name: "ปณ.กำแพงเพชร",
      province: "กำแพงเพชร",
      postcode: "62000",
      contact_info: "055-711-001",
    },
    {
      po_code: "66000",
      name: "ปณ.พิจิตร",
      province: "พิจิตร",
      postcode: "66000",
      contact_info: "056-611-001",
    },
    {
      po_code: "64000",
      name: "ปณ.สุโขทัย",
      province: "สุโขทัย",
      postcode: "64000",
      contact_info: "055-611-001",
    },
    {
      po_code: "63000",
      name: "ปณ.ตาก",
      province: "ตาก",
      postcode: "63000",
      contact_info: "055-511-001",
    },
    {
      po_code: "53000",
      name: "ปณ.อุตรดิตถ์",
      province: "อุตรดิตถ์",
      postcode: "53000",
      contact_info: "055-411-001",
    },
    {
      po_code: "67000",
      name: "ปณ.เพชรบูรณ์",
      province: "เพชรบูรณ์",
      postcode: "67000",
      contact_info: "056-711-001",
    },
    {
      po_code: "61000",
      name: "ปณ.อุทัยธานี",
      province: "อุทัยธานี",
      postcode: "61000",
      contact_info: "056-511-001",
    },
  ];

  const poMap: Record<string, number> = {};
  for (const po of defaultLocalPos) {
    const record = await prisma.local_pos.upsert({
      where: { po_code: po.po_code },
      update: {
        name: po.name,
        province: po.province,
        postcode: po.postcode,
        contact_info: po.contact_info,
        is_active: true,
      },
      create: {
        po_code: po.po_code,
        name: po.name,
        province: po.province,
        postcode: po.postcode,
        contact_info: po.contact_info,
        is_active: true,
      },
    });
    poMap[po.po_code] = record.id;
  }
  console.log("Local POs seeded.");

  // 4. System Configs
  const defaultConfigs = [
    {
      config_key: "max_file_size_mb",
      config_value: "20",
      description: "ขนาดไฟล์แนบเอกสารสูงสุดต่อไฟล์ (MB)",
    },
    {
      config_key: "allowed_file_types",
      config_value: "pdf,doc,docx,xls,xlsx,zip,jpg,png",
      description: "ประเภทไฟล์แนบเอกสารที่อนุญาต",
    },
    {
      config_key: "upload_policy_documents",
      config_value: JSON.stringify({
        maxFileSizeMb: 20,
        maxBatchSizeMb: 45,
        maxFilesPerUpload: 10,
        allowedExtensions: ["pdf", "doc", "docx", "xls", "xlsx", "zip", "jpg", "png"],
      }),
      description: "นโยบายอัปโหลดไฟล์หมวดไฟล์แนบเอกสาร",
    },
    {
      config_key: "upload_policy_responses",
      config_value: JSON.stringify({
        maxFileSizeMb: 20,
        maxBatchSizeMb: 20,
        maxFilesPerUpload: 1,
        allowedExtensions: ["pdf"],
      }),
      description: "นโยบายอัปโหลดไฟล์หมวดไฟล์ตอบกลับจากที่ทำการ (ปณ.)",
    },
    {
      config_key: "upload_policy_manuals",
      config_value: JSON.stringify({
        maxFileSizeMb: 20,
        maxBatchSizeMb: 20,
        maxFilesPerUpload: 1,
        allowedExtensions: ["pdf"],
      }),
      description: "นโยบายอัปโหลดไฟล์หมวดไฟล์คู่มือระบบงาน",
    },
    {
      config_key: "upload_policy_news",
      config_value: JSON.stringify({
        maxFileSizeMb: 10,
        maxBatchSizeMb: 40,
        maxFilesPerUpload: 20,
        allowedExtensions: ["jpg", "jpeg", "png", "webp", "gif"],
      }),
      description: "นโยบายอัปโหลดไฟล์หมวดรูปภาพข่าวประชาสัมพันธ์",
    },
    {
      config_key: "upload_policy_popups",
      config_value: JSON.stringify({
        maxFileSizeMb: 10,
        maxBatchSizeMb: 30,
        maxFilesPerUpload: 12,
        allowedExtensions: ["jpg", "jpeg", "png", "webp", "gif"],
      }),
      description: "นโยบายอัปโหลดไฟล์หมวดรูปภาพป๊อปอัปต้อนรับ",
    },
  ];

  for (const cfg of defaultConfigs) {
    await prisma.system_configs.upsert({
      where: { config_key: cfg.config_key },
      update: { config_value: cfg.config_value, description: cfg.description },
      create: cfg,
    });
  }
  console.log("System configs seeded.");

  // 5. Default Users
  const passwordHash = await bcrypt.hash("123456", 10);

  // Admin
  await prisma.users.upsert({
    where: { username: "admin" },
    update: {},
    create: {
      username: "admin",
      password_hash: passwordHash,
      full_name: "ผู้ดูแลระบบ ปข.6",
      phone_number: "055-245-001",
      role: user_role.admin,
      is_active: true,
      theme_preference: "light",
    },
  });

  // Department User (รป.)
  await prisma.users.upsert({
    where: { username: "user_rp" },
    update: {},
    create: {
      username: "user_rp",
      password_hash: passwordHash,
      full_name: "สมชาย ปฏิบัติการ",
      phone_number: "055-245-010",
      role: user_role.department_user,
      department_id: deptMap["รป."],
      is_active: true,
      theme_preference: "light",
    },
  });

  // Local PO User (แม่สอด)
  await prisma.users.upsert({
    where: { username: "user_maesod" },
    update: {},
    create: {
      username: "user_maesod",
      password_hash: passwordHash,
      full_name: "สมศรี ประจำ ปณ.แม่สอด",
      phone_number: "055-531-100",
      role: user_role.local_po_user,
      local_po_id: poMap["63110"],
      is_active: true,
      theme_preference: "light",
    },
  });

  console.log("Users seeded.");

  // 6. Office Contacts (สมุดโทรศัพท์ ปข.6 และที่ทำการ ปณ.)
  const defaultOfficeContacts = [
    {
      office_name: "สำนักงานไปรษณีย์เขต 6",
      postal_code: "65000",
      position_name: "ฝ่ายบริหารงานทั่วไป (อบ.)",
      phone_number: "055-258-001 ต่อ 101",
    },
    {
      office_name: "สำนักงานไปรษณีย์เขต 6",
      postal_code: "65000",
      position_name: "ฝ่ายปฏิบัติการ (รป.)",
      phone_number: "055-258-001 ต่อ 201",
    },
    {
      office_name: "สำนักงานไปรษณีย์เขต 6",
      postal_code: "65000",
      position_name: "ฝ่ายเทคโนโลยีสารสนเทศและการสื่อสาร (ทข.)",
      phone_number: "055-258-002 ต่อ 202",
    },
    {
      office_name: "สำนักงานไปรษณีย์เขต 6",
      postal_code: "65000",
      position_name: "ฝ่ายตลาดและการขาย (ตล.)",
      phone_number: "055-258-003 ต่อ 301",
    },
    {
      office_name: "สำนักงานไปรษณีย์เขต 6",
      postal_code: "65000",
      position_name: "ฝ่ายบริหารทรัพยากรบุคคล (บค.)",
      phone_number: "055-258-001 ต่อ 501",
    },
    {
      office_name: "สำนักงานไปรษณีย์เขต 6",
      postal_code: "65000",
      position_name: "ฝ่ายทรัพย์สินและพัสดุ (ทพ.)",
      phone_number: "055-258-002 ต่อ 601",
    },
    {
      office_name: "สำนักงานไปรษณีย์เขต 6",
      postal_code: "65000",
      position_name: "ฝ่ายการเงินและการบัญชี (กง.)",
      phone_number: "055-258-003 ต่อ 701",
    },
    {
      office_name: "ปณ.พิษณุโลก (สำนักงานใหญ่เขต 6)",
      postal_code: "65000",
      position_name: "งานรับฝากและบริการลูกค้า",
      phone_number: "055-258-001",
    },
    {
      office_name: "ปณ.นครสวรรค์",
      postal_code: "60000",
      position_name: "แผนกไปรษณีย์ด่วนพิเศษ (EMS)",
      phone_number: "056-221-001",
    },
    {
      office_name: "ปณ.แม่สอด",
      postal_code: "63110",
      position_name: "หัวหน้าไปรษณีย์ / งานบริการ",
      phone_number: "055-531-100",
    },
    {
      office_name: "ปณ.ตาก",
      postal_code: "63000",
      position_name: "งานรับฝากและส่งต่อ",
      phone_number: "055-511-001",
    },
    {
      office_name: "ปณ.กำแพงเพชร",
      postal_code: "62000",
      position_name: "งานรับฝากและธุรการ",
      phone_number: "055-711-001",
    },
    {
      office_name: "ปณ.พิจิตร",
      postal_code: "66000",
      position_name: "งานบริการลูกค้า",
      phone_number: "056-611-001",
    },
    {
      office_name: "ปณ.สุโขทัย",
      postal_code: "64000",
      position_name: "งานรับฝากและบริการ",
      phone_number: "055-611-001",
    },
    {
      office_name: "ปณ.อุตรดิตถ์",
      postal_code: "53000",
      position_name: "งานรับฝากและบริการ",
      phone_number: "055-411-001",
    },
    {
      office_name: "ปณ.เพชรบูรณ์",
      postal_code: "67000",
      position_name: "งานรับฝากและส่งต่อ",
      phone_number: "056-711-001",
    },
    {
      office_name: "ปณ.อุทัยธานี",
      postal_code: "61000",
      position_name: "งานบริการลูกค้า",
      phone_number: "056-511-001",
    },
  ];

  for (const c of defaultOfficeContacts) {
    const existing = await prisma.office_contacts.findFirst({
      where: {
        office_name: c.office_name,
        position_name: c.position_name,
      },
    });
    if (!existing) {
      await prisma.office_contacts.create({
        data: c,
      });
    }
  }
  console.log("Office contacts seeded.");

  // 8. Default Executive Positions (ทำเนียบผู้บริหาร ปข.6 — 12 ตำแหน่งมาตรฐาน)
  const defaultExecutivePositions = [
    { code: "ฝปข.6", branch: "top" as const, display_order: 1, is_system: true },
    { code: "ผช.ฝปข.6 (ป)", branch: "left_lead" as const, display_order: 1, is_system: true },
    { code: "ผช.ฝปข.6 (ธ)", branch: "right_lead" as const, display_order: 1, is_system: true },
    { code: "ผรป.", branch: "left" as const, display_order: 1, is_system: true },
    { code: "ผกง.", branch: "left" as const, display_order: 2, is_system: true },
    { code: "ผอบ.", branch: "left" as const, display_order: 3, is_system: true },
    { code: "ผทพ.", branch: "left" as const, display_order: 4, is_system: true },
    { code: "ผทข.", branch: "right" as const, display_order: 1, is_system: true },
    { code: "ผตล.", branch: "right" as const, display_order: 2, is_system: true },
    { code: "ผบค.", branch: "right" as const, display_order: 3, is_system: true },
    { code: "หน.ปจ.", branch: "bottom" as const, display_order: 1, is_system: true },
    { code: "หน.ศป.", branch: "bottom" as const, display_order: 2, is_system: true },
  ];

  for (const pos of defaultExecutivePositions) {
    await prisma.executive_positions.upsert({
      where: { code: pos.code },
      update: {
        branch: pos.branch,
        display_order: pos.display_order,
        is_system: pos.is_system,
        is_active: true,
      },
      create: {
        code: pos.code,
        branch: pos.branch,
        display_order: pos.display_order,
        is_system: pos.is_system,
        is_active: true,
      },
    });
  }
  console.log("Executive positions seeded.");

  console.log("All initial seeding completed successfully!");
}

main()
  .catch((e) => {
    console.error("Error seeding data:", e);
    process.exit(1);
  })
  .finally(async () => {
    await pool.end();
  });
