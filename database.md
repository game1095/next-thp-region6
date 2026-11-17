CREATE TYPE user_role AS ENUM ('admin', 'department_user', 'local_po_user');
CREATE TYPE doc_priority AS ENUM ('normal', 'urgent', 'very_urgent', 'most_urgent');

-- 1. ตารางส่วนงาน (ข้อ 1 และ 6: Department Isolation & Management)
CREATE TABLE departments (
id SERIAL PRIMARY KEY,
code VARCHAR(10) UNIQUE NOT NULL, -- เช่น รป., ทข.
name VARCHAR(100) NOT NULL,
is_active BOOLEAN DEFAULT true,
created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 2. ตารางที่ทำการไปรษณีย์ปลายทาง (ข้อ 3: สำหรับระบบ Tracking ว่าส่งให้ใคร)
CREATE TABLE local_pos (
id SERIAL PRIMARY KEY,
po_code VARCHAR(10) UNIQUE NOT NULL,
name VARCHAR(100) NOT NULL, -- เช่น ปณ.แม่สอด
province VARCHAR(100),
postcode VARCHAR(10),
contact_info VARCHAR(255),
is_active BOOLEAN DEFAULT true,
created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- อัปเดตเฉพาะตารางที่ 3. ตารางผู้ใช้งาน (Users)
CREATE TABLE users (
id SERIAL PRIMARY KEY,
username VARCHAR(50) UNIQUE NOT NULL,
password_hash VARCHAR(255) NOT NULL,
full_name VARCHAR(100) NOT NULL,
phone_number VARCHAR(50),
role user_role DEFAULT 'department_user',
department_id INT REFERENCES departments(id) ON DELETE SET NULL,
local_po_id INT REFERENCES local_pos(id) ON DELETE SET NULL,
theme_preference VARCHAR(20) DEFAULT 'light', -- ✨ เพิ่มคอลัมน์นี้สำหรับเก็บค่า Dark/Light mode
is_active BOOLEAN DEFAULT true,
created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 4. ตารางประเภทบันทึก (ข้อ 3.5 และ 6: คำสั่ง/บันทึกข้อความ ให้ Admin เพิ่ม/ลบได้)
CREATE TABLE document_types (
id SERIAL PRIMARY KEY,
name VARCHAR(100) NOT NULL, -- 'คำสั่ง', 'บันทึกข้อความ'
is_active BOOLEAN DEFAULT true,
created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 5. ตารางเอกสาร/บันทึกข้อความ (ข้อ 3: ครบทุกฟิลด์ตามร่าง)
CREATE TABLE documents (
id SERIAL PRIMARY KEY,
doc_no VARCHAR(50), -- 3.1 เลขที่เอกสาร
title TEXT NOT NULL, -- 3.2 ชื่อเรื่อง
doc_date DATE DEFAULT CURRENT_DATE, -- 3.3 ลงวันที่ (Default ปัจจุบัน)
department_id INT REFERENCES departments(id), -- 3.4 แผนก
doc_type_id INT REFERENCES document_types(id), -- 3.5 ประเภทบันทึก
content TEXT, -- 3.6 รายละเอียด
contact_phone VARCHAR(50), -- 3.7 หมายเลขโทรศัพท์ติดต่อ
is_published BOOLEAN DEFAULT false, -- 3.8 สถานะ publish / unpublish
priority doc_priority DEFAULT 'normal', -- 3.9 ชั้นความเร็ว
is_pinned BOOLEAN DEFAULT false, -- 3.x Pin & Priority
created_by INT REFERENCES users(id),
created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
deleted_at TIMESTAMP -- 3.x Soft Delete
);

-- 6. ตารางไฟล์แนบของเอกสาร (ข้อ 3.10: 1 บันทึกแนบได้หลายไฟล์)
CREATE TABLE document_files (
id SERIAL PRIMARY KEY,
document_id INT REFERENCES documents(id) ON DELETE CASCADE,
file_name VARCHAR(255) NOT NULL,
file_url TEXT NOT NULL, -- แนะนำให้เก็บ URL ที่ชี้ไปที่ MinIO
file_size_kb INT,
created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 7. ตารางลิงก์ของเอกสาร (ข้อ 3.11: 1 บันทึกแนบได้หลายลิงก์)
CREATE TABLE document_links (
id SERIAL PRIMARY KEY,
document_id INT REFERENCES documents(id) ON DELETE CASCADE,
link_title VARCHAR(255),
link_url TEXT NOT NULL,
created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 8. ตารางติดตามการรับทราบเอกสาร (ข้อ 3: Acknowledgement ว่าส่งให้ใคร และ ปณ. กดรับทราบ)
CREATE TABLE document_acknowledgements (
id SERIAL PRIMARY KEY,
document_id INT REFERENCES documents(id) ON DELETE CASCADE,
local_po_id INT REFERENCES local_pos(id) ON DELETE CASCADE, -- ระบุว่าส่งให้ ปณ. ไหนบ้าง
acknowledged_by INT REFERENCES users(id) ON DELETE SET NULL, -- ใครเป็นคนกดรับทราบ
acknowledged_at TIMESTAMP,
is_acknowledged BOOLEAN DEFAULT false,
UNIQUE(document_id, local_po_id)
);

-- 9. ตารางข่าวสาร (ข้อ 4: CRUD News & Department-Tagged)
CREATE TABLE news (
id SERIAL PRIMARY KEY,
title VARCHAR(255) NOT NULL,
content TEXT NOT NULL,
cover_image_url TEXT,
department_id INT REFERENCES departments(id) ON DELETE SET NULL,
created_by INT REFERENCES users(id),
is_published BOOLEAN DEFAULT false,
created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
deleted_at TIMESTAMP
);

-- 10. ตารางหมวดหมู่ระบบงาน (ข้อ 5: จัดหมวดหมู่ขึ้นอยู่กับส่วนงาน)
CREATE TABLE system_categories (
id SERIAL PRIMARY KEY,
name VARCHAR(100) NOT NULL,
department_id INT REFERENCES departments(id) ON DELETE CASCADE, -- ผูกกับส่วนงาน
display_order INT DEFAULT 0,
created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 11. ตารางระบบงานและคู่มือ (ข้อ 5: CRUD Systems)
CREATE TABLE systems_manuals (
id SERIAL PRIMARY KEY,
title VARCHAR(255) NOT NULL,
category_id INT REFERENCES system_categories(id) ON DELETE CASCADE,
link_url TEXT,
manual_file_url TEXT,
is_active BOOLEAN DEFAULT true,
created_by INT REFERENCES users(id),
created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 12. ตารางตั้งค่าระบบ (ข้อ 6: Admin Customize เช่น ขนาดไฟล์แนบ ไม่เกิน 10MB/20MB)
CREATE TABLE system_configs (
id SERIAL PRIMARY KEY,
config_key VARCHAR(50) UNIQUE NOT NULL,
config_value TEXT NOT NULL,
description TEXT
);

-- 13. ตาราง Audit Logs (ข้อ 6: ประวัติใครทำอะไร เวลาใด)
CREATE TABLE audit_logs (
id SERIAL PRIMARY KEY,
user_id INT REFERENCES users(id) ON DELETE SET NULL,
action VARCHAR(50) NOT NULL,
table_name VARCHAR(50) NOT NULL,
record_id INT,
details JSONB,
ip_address VARCHAR(45),
created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 1. เพิ่มฟิลด์ข้อมูลที่อยู่และการติดต่อ ให้กับตารางที่ทำการไปรษณีย์ (local_pos)
ALTER TABLE local_pos
ADD COLUMN province VARCHAR(100),
ADD COLUMN postcode VARCHAR(10),
ADD COLUMN contact_info VARCHAR(255);

-- 2. เพิ่มฟิลด์เก็บหมายเลข IP ให้กับตารางประวัติระบบ (audit_logs)
ALTER TABLE audit_logs
ADD COLUMN ip_address VARCHAR(45);

-- สร้างตารางเก็บไฟล์ภาพจริงของข่าวสาร (1 ข่าว มีได้หลายภาพ)
CREATE TABLE news_images (
id SERIAL PRIMARY KEY,
news_id INT NOT NULL REFERENCES news(id) ON DELETE CASCADE,
image_url TEXT NOT NULL, -- URL / Path ไฟล์ในเซิร์ฟเวอร์ (เช่น /uploads/news/xxxx.webp)
file_name VARCHAR(255) NOT NULL, -- ชื่อไฟล์ดั้งเดิม (เช่น activity_post_1.jpg)
file_size_kb INT, -- ขนาดไฟล์เพื่อการตรวจสอบ Storage Quota ตาม function.md ข้อ 6.2
caption VARCHAR(255), -- คำอธิบายใต้ภาพ (สำหรับ Carousel / Gallery)
display_order INT DEFAULT 0, -- ลำดับการเรียงภาพ (0 คือภาพแรก)
is_cover BOOLEAN DEFAULT false, -- ภาพหน้าปกหลัก (true = ปกข่าว)
created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ดัชนีเพื่อเพิ่มความเร็วในการ Query ดึงภาพของแต่ละข่าว
CREATE INDEX idx_news_images_news_id ON news_images(news_id);
CREATE INDEX idx_news_images_is_cover ON news_images(news_id, is_cover);

CREATE TABLE office_contacts (
id INT AUTO_INCREMENT PRIMARY KEY,
office_name VARCHAR(255) NOT NULL COMMENT 'ที่ทำการ',
postal_code VARCHAR(10) NOT NULL COMMENT 'รหัสไปรษณีย์',
position_name VARCHAR(255) NOT NULL COMMENT 'ตำแหน่ง',
phone_number VARCHAR(50) NOT NULL COMMENT 'เบอร์โทร',
created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);
