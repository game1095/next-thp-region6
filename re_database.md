CREATE DATABASE post_office_db
WITH ENCODING = 'UTF8';

BEGIN;

-- ==========================================
-- 1. ENUM TYPES (รองรับการรันซ้ำไม่ Error)
-- ==========================================
DO $$
BEGIN
IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'user_role') THEN
CREATE TYPE public.user_role AS ENUM ('admin', 'department_user', 'local_po_user');
END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'doc_priority') THEN
        CREATE TYPE public.doc_priority AS ENUM ('normal', 'urgent', 'very_urgent', 'most_urgent');
    END IF;

END $$;

-- ==========================================
-- 2. CORE TABLES
-- ==========================================

-- 1. ตารางส่วนงาน
CREATE TABLE IF NOT EXISTS public.departments (
id SERIAL PRIMARY KEY,
code VARCHAR(10) UNIQUE NOT NULL,
name VARCHAR(100) NOT NULL,
is_active BOOLEAN DEFAULT true,
created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 2. ตารางที่ทำการไปรษณีย์ปลายทาง
CREATE TABLE IF NOT EXISTS public.local_pos (
id SERIAL PRIMARY KEY,
po_code VARCHAR(10) UNIQUE NOT NULL,
name VARCHAR(100) NOT NULL,
province VARCHAR(100),
postcode VARCHAR(10),
contact_info VARCHAR(255),
is_active BOOLEAN DEFAULT true,
created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 3. ตารางผู้ใช้งาน (Users)
CREATE TABLE IF NOT EXISTS public.users (
id SERIAL PRIMARY KEY,
username VARCHAR(50) UNIQUE NOT NULL,
password_hash VARCHAR(255) NOT NULL,
full_name VARCHAR(100) NOT NULL,
phone_number VARCHAR(50),
role public.user_role DEFAULT 'department_user',
department_id INT REFERENCES public.departments(id) ON DELETE SET NULL,
local_po_id INT REFERENCES public.local_pos(id) ON DELETE SET NULL,
theme_preference VARCHAR(20) DEFAULT 'light',
is_active BOOLEAN DEFAULT true,
created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 4. ตารางประเภทบันทึก
CREATE TABLE IF NOT EXISTS public.document_types (
id SERIAL PRIMARY KEY,
name VARCHAR(100) NOT NULL,
is_active BOOLEAN DEFAULT true,
created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 5. ตารางเอกสาร/บันทึกข้อความ
CREATE TABLE IF NOT EXISTS public.documents (
id SERIAL PRIMARY KEY,
doc_no VARCHAR(50),
title TEXT NOT NULL,
doc_date DATE DEFAULT CURRENT_DATE,
due_date DATE,
department_id INT REFERENCES public.departments(id),
doc_type_id INT REFERENCES public.document_types(id),
content TEXT,
contact_phone VARCHAR(50),
is_published BOOLEAN DEFAULT false,
priority public.doc_priority DEFAULT 'normal',
is_pinned BOOLEAN DEFAULT false,
created_by INT REFERENCES public.users(id),
created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
deleted_at TIMESTAMP
);

-- 6. ตารางไฟล์แนบของเอกสาร
CREATE TABLE IF NOT EXISTS public.document_files (
id SERIAL PRIMARY KEY,
document_id INT REFERENCES public.documents(id) ON DELETE CASCADE,
file_name VARCHAR(255) NOT NULL,
file_url TEXT NOT NULL,
file_size_kb INT,
created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 7. ตารางลิงก์ของเอกสาร
CREATE TABLE IF NOT EXISTS public.document_links (
id SERIAL PRIMARY KEY,
document_id INT REFERENCES public.documents(id) ON DELETE CASCADE,
link_title VARCHAR(255),
link_url TEXT NOT NULL,
created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 8. ตารางติดตามการรับทราบเอกสาร
CREATE TABLE IF NOT EXISTS public.document_acknowledgements (
id SERIAL PRIMARY KEY,
document_id INT REFERENCES public.documents(id) ON DELETE CASCADE,
local_po_id INT REFERENCES public.local_pos(id) ON DELETE CASCADE,
acknowledged_by INT REFERENCES public.users(id) ON DELETE SET NULL,
acknowledged_at TIMESTAMP,
is_acknowledged BOOLEAN DEFAULT false,
response_file_name VARCHAR(255),
response_file_url TEXT,
response_file_size_kb INT,
response_file_sha256 VARCHAR(64),
response_note VARCHAR(500),
UNIQUE(document_id, local_po_id)
);

-- 9. ตารางข่าวสาร
CREATE TABLE IF NOT EXISTS public.news (
id SERIAL PRIMARY KEY,
title VARCHAR(255) NOT NULL,
content TEXT NOT NULL,
cover_image_url TEXT,
department_id INT REFERENCES public.departments(id) ON DELETE SET NULL,
created_by INT REFERENCES public.users(id),
is_published BOOLEAN DEFAULT false,
created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
deleted_at TIMESTAMP
);

-- 10. ตารางไฟล์ภาพของข่าวสาร
CREATE TABLE IF NOT EXISTS public.news_images (
id SERIAL PRIMARY KEY,
news_id INT NOT NULL REFERENCES public.news(id) ON DELETE CASCADE,
image_url TEXT NOT NULL,
file_name VARCHAR(255) NOT NULL,
file_size_kb INT,
caption VARCHAR(255),
display_order INT DEFAULT 0,
is_cover BOOLEAN DEFAULT false,
created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 11. ตารางหมวดหมู่ระบบงาน
CREATE TABLE IF NOT EXISTS public.system_categories (
id SERIAL PRIMARY KEY,
name VARCHAR(100) NOT NULL,
department_id INT REFERENCES public.departments(id) ON DELETE CASCADE,
display_order INT DEFAULT 0,
created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 12. ตารางระบบงานและคู่มือ
CREATE TABLE IF NOT EXISTS public.systems_manuals (
id SERIAL PRIMARY KEY,
title VARCHAR(255) NOT NULL,
category_id INT REFERENCES public.system_categories(id) ON DELETE CASCADE,
link_url TEXT,
manual_file_url TEXT,
is_active BOOLEAN DEFAULT true,
created_by INT REFERENCES public.users(id),
created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 13. ตารางตั้งค่าระบบ
CREATE TABLE IF NOT EXISTS public.system_configs (
id SERIAL PRIMARY KEY,
config_key VARCHAR(50) UNIQUE NOT NULL,
config_value TEXT NOT NULL,
description TEXT
);

-- 14. ตาราง Audit Logs
CREATE TABLE IF NOT EXISTS public.audit_logs (
id SERIAL PRIMARY KEY,
user_id INT REFERENCES public.users(id) ON DELETE SET NULL,
action VARCHAR(50) NOT NULL,
table_name VARCHAR(50) NOT NULL,
record_id INT,
details JSONB,
ip_address VARCHAR(45),
created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ==========================================
-- 3. WELCOME POPUP TABLES & TRIGGER
-- ==========================================

-- 15. ตารางหลักเก็บชุดข้อมูล Welcome Popup
CREATE TABLE IF NOT EXISTS public.welcome_popups (
id SERIAL PRIMARY KEY,
title VARCHAR(255) NOT NULL,
subtitle VARCHAR(255),
details TEXT NOT NULL,
is_active BOOLEAN NOT NULL DEFAULT FALSE,
created_by INTEGER REFERENCES public.users(id) ON DELETE SET NULL ON UPDATE NO ACTION,
updated_by INTEGER REFERENCES public.users(id) ON DELETE SET NULL ON UPDATE NO ACTION,
created_at TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
updated_at TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 16. ตารางเก็บรูปภาพของแต่ละ Popup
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

-- ฟังก์ชันบังคับให้เปิดใช้งาน Popup ได้เพียง 1 ชุดเสมอ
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

-- ==========================================
-- 4. INDEXES
-- ==========================================
CREATE INDEX IF NOT EXISTS idx_news_images_news_id
ON public.news_images (news_id);

CREATE INDEX IF NOT EXISTS idx_news_images_is_cover
ON public.news_images (news_id, is_cover);

CREATE INDEX IF NOT EXISTS idx_welcome_popups_active_updated
ON public.welcome_popups (is_active, updated_at DESC);

CREATE INDEX IF NOT EXISTS idx_welcome_popup_images_popup_order
ON public.welcome_popup_images (popup_id, display_order ASC);

CREATE INDEX IF NOT EXISTS idx_welcome_popup_images_url
ON public.welcome_popup_images (image_url);

CREATE INDEX IF NOT EXISTS idx_documents_deleted_due_date
ON public.documents (deleted_at, due_date);

CREATE INDEX IF NOT EXISTS idx_documents_dept_deleted_due_date
ON public.documents (department_id, deleted_at, due_date);

CREATE INDEX IF NOT EXISTS idx_doc_ack_po_status
ON public.document_acknowledgements (local_po_id, is_acknowledged);

CREATE INDEX IF NOT EXISTS idx_doc_ack_response_url
ON public.document_acknowledgements (response_file_url);

-- ==========================================
-- 5. SEED DATA (ทำงานเฉพาะเมื่อตารางยังว่าง)
-- ==========================================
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

COMMIT;
