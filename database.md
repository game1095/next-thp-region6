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
due_date DATE, -- วันที่กำหนดส่งงาน (ถ้ามี)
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
response_file_name VARCHAR(255), -- ชื่อไฟล์ PDF ตอบกลับจาก ปณ. ปลายทาง
response_file_url TEXT, -- URL ไฟล์ตอบกลับใน private storage (/api/files/responses/...)
response_file_size_kb INT,
response_file_sha256 VARCHAR(64), -- SHA-256 checksum สำหรับตรวจสอบความถูกต้องของไฟล์
response_note VARCHAR(500), -- หมายเหตุประกอบการส่งไฟล์ตอบกลับ (ถ้ามี)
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
id SERIAL PRIMARY KEY,
office_name VARCHAR(255) NOT NULL,
postal_code VARCHAR(10) NOT NULL,
position_name VARCHAR(255) NOT NULL,
phone_number VARCHAR(50) NOT NULL,
created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

------ welcome popup -----

DO $migration$
BEGIN
-- 1. ตารางหลักเก็บชุดข้อมูล Welcome Popup (เก็บได้หลายชุด)
CREATE TABLE IF NOT EXISTS public.welcome_popups (
id SERIAL PRIMARY KEY,
title VARCHAR(255) NOT NULL,
subtitle VARCHAR(255),
details TEXT NOT NULL, -- เก็บ HTML ที่ผ่านการ Sanitize เช่น <strong>, <u>, <br>
is_active BOOLEAN NOT NULL DEFAULT FALSE,
created_by INTEGER REFERENCES public.users(id) ON DELETE SET NULL ON UPDATE NO ACTION,
updated_by INTEGER REFERENCES public.users(id) ON DELETE SET NULL ON UPDATE NO ACTION,
created_at TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
updated_at TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

    CREATE INDEX IF NOT EXISTS idx_welcome_popups_active_updated
        ON public.welcome_popups (is_active, updated_at DESC);

    -- 2. ตารางเก็บรูปภาพของแต่ละ Popup (1 Popup มีได้หลายภาพ และเรียงลำดับได้)
    CREATE TABLE IF NOT EXISTS public.welcome_popup_images (
        id SERIAL PRIMARY KEY,
        popup_id INTEGER NOT NULL REFERENCES public.welcome_popups(id) ON DELETE CASCADE ON UPDATE NO ACTION,
        image_url TEXT NOT NULL,
        file_name VARCHAR(255) NOT NULL,
        file_size_kb INTEGER,
        alt_text VARCHAR(255),
        display_order INTEGER NOT NULL DEFAULT 0,
        created_at TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE INDEX IF NOT EXISTS idx_welcome_popup_images_popup_order
        ON public.welcome_popup_images (popup_id, display_order ASC);

    CREATE INDEX IF NOT EXISTS idx_welcome_popup_images_url
        ON public.welcome_popup_images (image_url);

    -- 3. ฟังก์ชันและ Trigger บังคับให้มี Popup ที่เปิดใช้งาน (is_active = TRUE) ได้เพียง 1 ชุดเสมอ
    CREATE OR REPLACE FUNCTION public.fn_ensure_single_active_welcome_popup()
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
    EXECUTE FUNCTION public.fn_ensure_single_active_welcome_popup();

    -- 4. เพิ่มข้อมูลเริ่มต้นชุดที่ 1 (ทำงานเฉพาะเมื่อตารางยังว่าง ป้องกันข้อมูลซ้ำเมื่อเผลอรันซ้ำ)
    WITH inserted_popup AS (
        INSERT INTO public.welcome_popups (title, subtitle, details, is_active)
        SELECT
            'นายเจษฎา สมงาม',
            'ผู้อำนวยการฝ่ายไปรษณีย์เขต 6 (ฝปข.6)',
            'ยินดีต้อนรับสู่ <strong><u>พอร์ทัลดิจิทัล สำนักงานไปรษณีย์เขต 6</u></strong> ศูนย์รวมระบบงาน คู่มือปฏิบัติงาน ข่าวสาร และระบบสารบรรณ เพื่อสนับสนุนการปฏิบัติงานของทุกที่ทำการอย่างรวดเร็วและมีประสิทธิภาพ',
            TRUE
        WHERE NOT EXISTS (
            SELECT 1 FROM public.welcome_popups
        )
        RETURNING id
    )
    INSERT INTO public.welcome_popup_images (popup_id, image_url, file_name, alt_text, display_order)
    SELECT id, '/images/president.jpeg', 'president.jpeg', 'นายเจษฎา สมงาม (ภาพถ่าย)', 0
    FROM inserted_popup
    UNION ALL
    SELECT id, '/images/president_anime.jpeg', 'president_anime.jpeg', 'นายเจษฎา สมงาม (ภาพอนิเมะ)', 1
    FROM inserted_popup;

END
$migration$;
