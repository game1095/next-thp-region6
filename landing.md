HP Region 6: Production-Ready UI/UX Design Specification

Project: สำนักงานไปรษณีย์ เขต 6 (ปข.6) — Information Logistics Portal

Design System: THP Region 6 Pastel Bento v2.0 (Bulletproof Edition)

Aesthetic: Soft Neo-Brutalism × Airy Pastel Bento

Target Standard: WCAG 2.1 AA Compliant • Zero Layout Shift (CLS = 0) • Defensive UI Ready

1. Design Tokens (Production CSS Variables)

กำหนดค่าตัวแปรทั้งหมดให้เป็น Single Source of Truth เพื่อป้องกันสีเพี้ยน ระยะห่างไม่เท่ากัน หรือความคมชัดไม่ผ่านมาตรฐาน

1.1 Color System & Contrast Verification

:root {
/_ --- Brand & Core Actions --- _/
--color-primary: #9C3535; /_ THP Crimson (Contrast vs White: 6.4:1 - AA/AAA) _/
--color-primary-hover: #822828; /_ Hover state _/
--color-primary-active: #6B1F1F; /_ Active/Pressed state _/
--color-primary-soft: #FDECEC; /_ Soft tint background _/

--color-secondary: #445A7E; /_ Slate Navy (Contrast vs White: 7.1:1 - AAA) _/
--color-secondary-soft: #EDF2FA;

--color-tertiary: #0D6A40; /_ Mint Forest / Online Status (Contrast vs White: 6.8:1) _/
--color-tertiary-soft: #E6F6EE;

/_ --- Surfaces & Neutrals --- _/
--bg-canvas: #F7F4F2; /_ Warm Off-White Canvas _/
--bg-surface: #FFFFFF; /_ Main Bento Card Surface _/
--bg-surface-subtle: #FAF8F7; /_ Inner Row / Table Hover Surface _/
--bg-glass: rgba(255, 255, 255, 0.90);

/_ --- Ink & Borders --- _/
--ink-primary: #1E242B; /_ Primary Text & Main Border (Soft Charcoal) _/
--ink-secondary: #4A5568; /_ Body Text (Contrast vs White: 7.5:1) _/
--ink-muted: #64748B; /_ Metadata, Dates (Contrast vs White: 4.7:1 - AA) _/
--border-strong: #1E242B; /_ Outer Bento Card & Primary CTA _/
--border-subtle: rgba(30, 36, 43, 0.12); /_ Inner Dividers & Soft Rows _/

/_ --- Semantic Status (สารบรรณ & แจ้งเตือน) --- _/
--status-urgent-bg: #FEE2E2; /_ ด่วนที่สุด _/
--status-urgent-text: #991B1B;
--status-urgent-dot: #DC2626;

--status-high-bg: #FEF3C7; /_ ด่วน _/
--status-high-text: #92400E;
--status-high-dot: #D97706;

--status-normal-bg: #E0F2FE; /_ ทั่วไป _/
--status-normal-text: #075985;
--status-normal-dot: #0284C7;
}

1.2 7-Division Semantic Pastel Matrix (คุมค่า Contrast ทุกส่วนงาน)

กำหนดชุดสี 3 ค่า (Background / Border / Text) สำหรับ 7 ส่วนงานหลัก เพื่อให้แยกแยะได้ทันทีและอ่านง่ายแม้ในจอที่สีซีด:

รหัส

ชื่อส่วนงาน

Background (--div-bg)

Border (--div-border)

Text / Badge (--div-text)

รป.

ระบบปฏิบัติการและสารสนเทศ

#FCE7F3 (Soft Rose)

#F472B6

#9D174D

ตล.

การตลาดและการขาย

#FFEDD5 (Soft Apricot)

#FB923C

#9A3412

ทข.

ทีมขายและดูแลลูกค้า

#FEF3C7 (Soft Butter)

#FBBF24

#92400E

บค.

บริการหลังการขายและคุณภาพ

#DCFCE7 (Soft Mint)

#4ADE80

#166534

อบ.

อำนวยการและบุคคล

#E0F2FE (Soft Sky)

#38BDF8

#075985

ทพ.

ทรัพย์สินและพัสดุ

#F3E8FF (Soft Lavender)

#C084FC

#6B21A8

กง.

การเงินและบัญชี

#CCFBF1 (Soft Teal)

#2DD4BF

#115E59

1.3 Typography Scale (Thai-Optimized)

Font Family:

Primary (Thai + Latin): 'Noto Sans Thai', 'IBM Plex Sans Thai', sans-serif

Monospace (ตัวเลข/รหัส/เบอร์ต่อ): 'Source Code Pro', 'JetBrains Mono', monospace

กฎเหล็กภาษาไทย: ห้ามตั้ง line-height ต่ำกว่า 1.35 สำหรับหัวข้อ และ 1.6 สำหรับเนื้อหา เพื่อป้องกันสระบน/ล่างและวรรณยุกต์ชนกันหรือถูกตัดขอบ (overflow: hidden)

Numeric Alignment: บังคับใช้ font-variant-numeric: tabular-nums; กับตัวเลข KPI, วันที่ พ.ศ., จำนวนฉบับ และหมายเลขโทรศัพท์

Token

Size

Weight

Line Height

การใช้งาน

display-lg

32px (2rem)

700

1.3

ตัวเลข KPI (9, 86, 16)

headline-lg

24px (1.5rem)

700

1.35

ชื่อหน่วยงานใน Hero (สำนักงานไปรษณีย์ เขต 6)

headline-md

18px (1.125rem)

700

1.4

หัวข้อ Bento Card (ข่าวประชาสัมพันธ์, สารบรรณ ปข.6)

title-md

15px (0.9375rem)

600

1.5

พาดหัวข่าวเด่น, ชื่อผู้บริหาร

body-md

14px (0.875rem)

400

1.6

เนื้อหาข่าว, ชื่อเรื่องสารบรรณ, ปุ่มส่วนงาน

body-sm

13px (0.8125rem)

400

1.5

คำอธิบายรอง, เบอร์โทรศัพท์

label-sm

11px (0.6875rem)

600

1.2

Badge (รป., NEW, ด่วนที่สุด)

1.4 Elevation, Radius & Z-Index Scale

Radius: --radius-card: 24px, --radius-inner: 16px, --radius-pill: 12px, --radius-full: 9999px

Shadow:

--shadow-card: 4px 4px 0px #1E242B; (Bento Card หลัก)

--shadow-btn: 3px 3px 0px #1E242B; (ปุ่ม Primary & Active Pill)

--shadow-btn-pressed: 1px 1px 0px #1E242B; (สถานะกำลังกด)

Z-Index Layers:

z-0: Canvas & Hero Background Image

z-10: Hero Gradient Scrim

z-20: Hero Floating Cards & Bento Cards

z-30: Sticky Header / Quick Search Bar (ถ้ามี)

z-40: Tooltips & Dropdowns

z-50: Modals & Toast Notifications (เช่น แจ้งเตือนคัดลอกเบอร์โทร)

2. Responsive Bento Grid Architecture

กำหนดโครงสร้าง Grid ให้รองรับทุกขนาดหน้าจอโดยไม่เกิดการบีบอัด (Squishing) หรือสกรอลล์แนวนอน (Horizontal Overflow)

Container: max-width: 1360px; margin: 0 auto; padding: 24px; (Mobile: padding: 12px;)

Grid Gap: Desktop 20px | Tablet 16px | Mobile 14px

Breakpoint

Row 1 (Hero)

Row 2 (Main Content)

Row 3 (Operations)

Desktop (>= 1200px)

12 cols (Full Width)

News (6 cols) • Divisions (3 cols) • Executive (3 cols)

E-Saraban (8 cols) • Phone Dir (4 cols)

Tablet (768px - 1199px)

12 cols (Stack KPI below Title)

News (12 cols)

Divisions (6 cols) • Executive (6 cols) | E-Saraban (12 cols)

Phone Dir (12 cols, 2-col inner grid) |
| Mobile (< 768px) | 12 cols (Compact Hero min-h: 360px) | Stack 12 cols ทุกการ์ดตามลำดับความสำคัญ | Stack 12 cols ทุกการ์ด (E-Saraban filter เป็น Horizontal Scroll) |

3. Component Specifications & State Matrix

3.1 Interactive States (มาตรฐานทุกปุ่มและการ์ดที่คลิกได้)

Default: ขอบและเงาตามระดับชั้น (Hierarchy)

Hover: transform: translate(-1px, -1px); เงาขยายเพิ่ม 1px + เปลี่ยนสีพื้นหลังเล็กน้อย (transition: 150ms cubic-bezier(0.22, 1, 0.36, 1))

Active (Pressed): transform: translate(2px, 2px); เงาหดเหลือ 1px 1px 0px ให้ความรู้สึกเหมือนกดปุ่มจริง

Focus-Visible (Keyboard A11y): outline: 3px solid #445A7E; outline-offset: 2px; (ห้ามปิด outline โดยเด็ดขาด)

Disabled: opacity: 0.45; cursor: not-allowed; box-shadow: none; transform: none;

3.2 Section-by-Section Functional Specs

Hero Section:

ภาพพื้นหลังใช้ object-fit: cover; object-position: center 35%; เพื่อรักษาตำแหน่งอาคาร ปข.6 และธงชาติไม่ให้ถูกตัดหัวบนจอกว้าง

ด้านล่างของภาพใส่ linear-gradient(to top, rgba(30,36,43,0.45) 0%, transparent 55%) เพื่อให้การ์ดกระจกฝ้า (Frosted Glass) ด้านหน้าตัดกับพื้นหลังชัดเจน

คลังระบบงาน (7 ส่วนงาน):

แสดงครบทั้ง 7 ส่วนงาน (รป., ตล., ทข., บค., อบ., ทพ., กง.)

ปุ่มมีความสูงขั้นต่ำ 44px (Touch Target มาตรฐานมือถือ)

วางโครงสร้างภายในเป็น Flexbox: [Badge รหัส 36px] [ชื่อส่วนงาน flex-1 truncate] [Chevron > 16px]

สารบรรณ ปข.6 (E-Saraban):

ด้านซ้ายเป็น Filter Tabs ที่คลิกกรองรายการด้านขวาได้ทันที (ทั้งหมด, ด่วนที่สุด, ด่วน, ทั่วไป)

ด้านขวาจำกัดแสดงสูงสุด 8 รายการ ต่อหน้า (หรือใส่ Scrollbar แบบบาง max-height: 360px; overflow-y: auto;) เพื่อไม่ให้การ์ดยืดยาวเกินการ์ดสมุดโทรศัพท์ด้านข้าง

หมายเลขโทรศัพท์ ปข.6:

เพิ่ม Mini Search Input ด้านบน กรองแบบ Real-time จากชื่อฝ่ายหรือเลขต่อ

คลิกที่การ์ดหรือปุ่ม Copy -> คัดลอกเบอร์โทรลง Clipboard + แสดง Toast มุมขวาล่าง คัดลอก "055-258-001 ต่อ 101" แล้ว นาน 2.5 วินาที

4. Defensive UI & Edge-Case Handling (จุดป้องกันการพังของข้อมูล 100%)

ส่วนนี้คือเกราะป้องกันไม่ให้หน้าเว็บพังเมื่อเชื่อมต่อกับข้อมูลจริง (Real API / CMS)

4.1 Text Overflow & Thai Word-Wrapping (ป้องกันข้อความล้นกรอบ)

ภาษาไทยไม่มีช่องว่างระหว่างคำ หากข้อความยาวเกินไปจะดัน Bento Card จนเบี้ยว ต้องบังคับใช้กฎดังนี้:

หัวข้อข่าวเด่น (Featured News Title): จำกัดสูงสุด 2 บรรทัด (display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden;)

เนื้อหาย่อข่าวเด่น: จำกัดสูงสุด 3 บรรทัด

รายการข่าวย่อย & รายการสารบรรณ: จำกัด 1 บรรทัด (white-space: nowrap; overflow: hidden; text-overflow: ellipsis;) พร้อมใส่ title="ชื่อเรื่องเต็ม" เพื่อให้เอาเมาส์ชี้แล้วอ่านตัวเต็มได้

ชื่อผู้บริหาร & ตำแหน่ง: ใส่ word-break: break-word; overflow-wrap: anywhere; และจำกัดความกว้างให้อยู่ในกรอบการ์ดเสมอ

4.2 Numeric & Counter Overflow (ป้องกันตัวเลขทะลุกล่อง)

KPI ตัวเลข (9 จังหวัด, 86 แห่ง): ใช้ min-width: 0 บน Flex child และรองรับตัวเลขได้ถึง 4 หลัก (เช่น 1,250) หากเกิน 9,999 ให้ย่อเป็น 9.9k+

Badge จำนวนฉบับ (5 ฉบับ, 16 ฉบับ): กำหนด white-space: nowrap; flex-shrink: 0; เพื่อไม่ให้คำว่า "ฉบับ" ตกบรรทัด

4.3 Image Aspect Ratio & Broken Image Fallback (ป้องกันรูปเพี้ยน/รูปแตก)

รูปข่าวเด่น: บังคับ aspect-ratio: 4 / 5; (หรือ 16 / 10 บนมือถือ) + object-fit: cover; ห้ามปล่อยความสูงอัตโนมัติตามไฟล์รูปที่อัปโหลด

รูปผู้บริหาร: บังคับ aspect-ratio: 4 / 5; object-fit: cover; object-position: top center; (เพื่อไม่ให้ตัดศีรษะผู้บริหาร)

Fallback กรณีรูปโหลดไม่ขึ้น (onError):

ข่าวเด่น: แสดงพื้นหลังสี --bg-surface-subtle พร้อมไอคอนโลโก้ ปข.6 จางๆ ตรงกลาง

ผู้บริหาร: แสดง Avatar สีพาสเทลพร้อมอักษรย่อชื่อ (Initials) หรือไอคอน User Silhouette

4.4 Empty States (กรณีไม่มีข้อมูล)

ห้ามปล่อยกล่องว่างโล่งเด็ดขาด ต้องแสดง Empty State ที่สื่อสารชัดเจน:

ไม่มีข่าวประชาสัมพันธ์: แสดงไอคอนเอกสาร + ข้อความ "ยังไม่มีข่าวประชาสัมพันธ์ในขณะนี้"

กรองสารบรรณแล้วไม่พบ (เช่น ด่วนที่สุด = 0 ฉบับ): แสดงไอคอนเช็คถูกสีเขียว + "ไม่มีหนังสือด่วนที่สุดค้างดำเนินการ"

ค้นหาเบอร์โทรศัพท์ไม่พบ: แสดง "ไม่พบหมายเลขที่ตรงกับคำค้นหา" + ปุ่ม ล้างการค้นหา

4.5 Loading States (Skeleton Screens — ป้องกันหน้าเว็บกระตุก)

ขณะดึงข้อมูลจาก API ให้แสดง Shimmer Skeleton ที่มีขนาด ความสูง และ border-radius เท่ากับข้อมูลจริงเป๊ะๆ (เช่น Skeleton ข่าวเด่น 1 ก้อน + แถวข่าว 3 แถว, Skeleton สารบรรณ 8 แถว) เพื่อรักษาค่า CLS (Cumulative Layout Shift) = 0

4.6 Error & Offline States (กรณีระบบล่มหรือเน็ตหลุด)

API Error รายโมดูล (Partial Failure): หาก API ของ "สารบรรณ" ล่ม ให้แสดงกล่อง Error เฉพาะในการ์ดสารบรรณ (พร้อมปุ่ม ลองใหม่อีกครั้ง ↻) โดยที่การ์ดข่าว, คลังระบบงาน และเบอร์โทร ยังต้องใช้งานได้ตามปกติ (ห้ามพังทั้งหน้า)

Offline Indicator: หากตรวจพบ navigator.onLine === false ให้เปลี่ยนป้ายมุมซ้ายบนของ Hero จาก ● THP REGION 6 • ONLINE (สีเขียว) เป็น ● OFFLINE MODE (สีส้ม/แดง) ทันที

5. Accessibility & Performance Checklist (ก่อนขึ้น Production)

[ ] Reduced Motion: รองรับ @media (prefers-reduced-motion: reduce) โดยปิดแอนิเมชันจุด Pulse และลด Transition ของปุ่ม

[ ] Keyboard Navigation: สามารถกด Tab ไล่ตั้งแต่ปุ่มเข้าสู่ระบบ -> ข่าว -> 7 ส่วนงาน -> ปุ่มเปลี่ยนหน้าผู้บริหาร -> แท็บสารบรรณ -> ช่องค้นหาเบอร์โทร ได้อย่างเป็นลำดับ

[ ] Touch Targets: ปุ่มและลิงก์ทุกตัวบนมือถือมีพื้นที่กดอย่างน้อย 44px × 44px

[ ] Font Loading: ใช้ font-display: swap; สำหรับ Noto Sans Thai เพื่อไม่ให้เกิดหน้าขาวระหว่างรอโหลดฟอนต์

[ ] Image Optimization: ภาพ Hero ควรแปลงเป็น .webp หรือ .avif ขนาดไม่เกิน 250KB และใส่ fetchpriority="high" เพื่อทำคะแนน LCP (Largest Contentful Paint) ให้อยู่ในเกณฑ์สีเขียว
