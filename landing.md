# Ultra-Detailed UI/UX Design Specification (Handoff Ready)

## โครงการ: พอร์ทัลดิจิทัล สำนักงานไปรษณีย์เขต 6 (Thailand Post Region 6)

**Design Direction:** Tactile Pop & Friendly Postal (Modern Neo-Brutalism Lite) + Senior-Friendly **Lite Mode** (ค่าเริ่มต้น)

**Version:** 3.2 (Current Complete Edition — รวม Navbar, Dual Theme, Customizable Layout / Bento Grid Studio, Hero, Systems, News A4 Gallery, Documents Feed, Modals, Welcome Popup, Floating Widgets & Footer)

**Last Synced with Codebase:** 20 ธ.ค. 2569 (`src/app/(landing)/page.tsx`, `src/components/landing/*`, `src/app/globals.css`)

---

## 1. Design Philosophy & Dual Visual Theme

แนวทางการออกแบบผสมผสาน **ความสนุกและเป็นมิตร (Playfulness)** เข้ากับ **ความเป็นระเบียบระดับองค์กร (Enterprise Clarity)** โดยหยิบยกอัตลักษณ์ไปรษณีย์ (โปสการ์ด, แสตมป์, สติกเกอร์พัสดุด่วน, แถบซองจดหมายอากาศ Air Mail) มาตีความใหม่ผ่านภาษา **Tactile UI** และรองรับการสลับธีม 2 รูปแบบจากเมนู **จัดหน้า** โดยยึด **Lite Mode เป็นค่าเริ่มต้น** เพื่อให้เจ้าหน้าที่ทุกช่วงวัย (โดยเฉพาะวัย 50–60 ปี) ใช้งานได้สบายตา

### หลักการสำคัญ 4 ประการ

1. **Physicality & Tactility (จับต้องได้จริง):** ทุกองค์ประกอบที่กดได้มี "น้ำหนัก" และ "มิติ" ผ่านเส้นขอบสีเข้มและเงาแบบ Offset (ใน Tactile Pop) หรือเงาซ้อนนุ่มสบายตา (ใน Lite Mode) พร้อมการยุบตัวเมื่อกด
2. **Controlled Whimsy (ขี้เล่นอย่างมีขอบเขต):** ใช้การเอียงองศาเล็กน้อย (`-3deg` ถึง `12deg`) เฉพาะกับสติกเกอร์ แท็ก และกรอบภาพ Polaroid/ตราประทับเท่านั้น (และถูกปรับตั้งตรง `0deg` อัตโนมัติใน Lite Mode) ห้ามเอียงตารางข้อมูลหรือเนื้อหาที่ต้องอ่านยาวๆ
3. **Color-Coded Scannability (แยกหมวดหมู่ด้วยสี):** ใช้สี Candy-Coated แยกตามส่วนงาน ประเภทเอกสาร และชั้นความเร็ว เพื่อให้กวาดสายตาหาสิ่งที่ต้องการได้ทันที
4. **High-Contrast & Senior-Friendly Readability:** ใช้พื้นหลังกระดาษครีมอุ่น (`#FAF8F5`) แทนสีขาวจ้า พร้อมตัวอักษรชาร์โคล (`#18181B`) คอนทราสต์สูง และใน Lite Mode จะขยายขนาดฟอนต์เล็กสุดขึ้นอัตโนมัติ

### การเปรียบเทียบ 2 สไตล์การแสดงผล (`liteMode`)

| คุณสมบัติ | **Lite Mode (ค่าเริ่มต้น / `liteMode: true`)** | **Tactile Pop (`liteMode: false`)** |
| :--- | :--- | :--- |
| CSS Class | `.landing-tactile-canvas.landing-lite-mode` | `.landing-tactile-canvas` |
| `data-landing-theme` | `"lite"` | `"tactile"` |
| พื้นหลัง Canvas | สีครีมอุ่นเรียบ `#FAF8F5` (ปิด Dot Grid) | สีครีมอุ่น `#FAF8F5` + Dot Grid `24px × 24px` (`#D4D4D8`) |
| Air Mail Stripe | สีละมุน (`#E5484D` / `#5EB1EF`, `opacity: 0.88`, ขอบล่าง `1px #E5DFD6`) | สีสด (`#FF3B30` / `#38BDF8`, ขอบล่าง `2px #18181B`) |
| เส้นขอบการ์ด | `1px solid #E3DDD4` (Hairline กระดาษอุ่น) | `2px solid #18181B` |
| เงา (Elevation) | Soft Layered Shadow (`0 2px 8px -2px rgba(24,24,27,0.05)`) | Hard Offset Shadow (`4px 4px 0px #18181B`, Hover `7px 7px 0px`) |
| การเอียงสติกเกอร์ | ตั้งตรงทั้งหมด (`rotate: 0deg !important`) | เอียงขี้เล่น (`-3deg` ถึง `12deg`) |
| พื้นผิว Section / Sticky Note | `#FFFDF8` → `#FFFFFF`, `#FEF08A` → `#FFFBEB`, `#F3E8FF` → `#FAF6FF` | สีพาสเทลเต็มโทน (`#FFFDF8`, `#FEF08A`, `#F3E8FF`) |
| เส้นประ Divider | เส้นทึบบาง `#EDE8E0` | เส้นประ `2px dashed #E4E4E7` |
| ขนาดฟอนต์เล็กสุด | อัปสเกลอัตโนมัติ (`10px` → `11.5px`, `11px` → `12.5px`, `12px` → `13px`, `13px` → `14px`, `14px` → `15px`) | ขนาดตามสเปกมาตรฐาน |

---

## 2. Design Tokens (System Foundation)

Token ทั้งหมดถูกกำหนดไว้ใน `@theme` ของ [src/app/globals.css](file:///home/game/workspace/next-thp-region6/src/app/globals.css) และ helper กลางใน [src/components/landing/tactileTheme.ts](file:///home/game/workspace/next-thp-region6/src/components/landing/tactileTheme.ts)

### 2.1 Core Color System

| Token Name | Hex Code | CSS Variable / Tailwind | การใช้งานหลัก |
| :--- | :--- | :--- | :--- |
| `bg-canvas` | `#FAF8F5` | `--color-cream` / `bg-[#FAF8F5]` | พื้นหลังหลักทั้งหน้าเว็บ (Warm Cream Paper) |
| `bg-shell` | `#FFFDF8` | `bg-[#FFFDF8]` | พื้นหลัง Section Shell, Hero, Drawer, Welcome Popup |
| `bg-dot-pattern` | `#D4D4D8` | CSS `radial-gradient` | จุด Dot Grid `24px` (Tactile Pop เท่านั้น) |
| `surface-white` | `#FFFFFF` | `bg-white` | พื้นหลังการ์ด, Navbar, Input, Modal header |
| `ink-primary` | `#18181B` | `--color-tactile-ink` / `text-[#18181B]` | ข้อความหลัก, เส้นขอบ, เงา Offset, Footer background |
| `ink-secondary` | `#52525B` | `text-neutral-600` (`#3F3F46` ใน Lite) | คำอธิบายรอง, เนื้อหาข่าว |
| `ink-muted` | `#71717A` | `text-neutral-500` (`#52525B` ใน Lite) | วันที่, Metadata, Label |
| `brand-postal` | `#FF3B30` | `--color-postal` / `bg-[#FF3B30]` | Primary CTA, ป้าย `ด่วนที่สุด!`, ข่าวสารฯ Ribbon, Footer Shadow |
| `accent-sunshine` | `#FFD43B` | `--color-sunshine` / `bg-[#FFD43B]` | ระบบงานฯ Ribbon, ไฮไลต์คำ `"เขต 6"`, ปุ่ม 1545, ปุ่ม **จัดหน้า** |
| `accent-sticky` | `#FEF08A` | `--color-sticky` / `bg-[#FEF08A]` | แถบรายการโปรด (Pinned Favorites Sticky Note), กล่องรายละเอียด Popup |
| `accent-skypop` | `#38BDF8` | `--color-skypop` / `bg-[#38BDF8]` | แสตมป์ข่าวเด่น, Footer divider, ปุ่ม Changelog |
| `accent-mint` | `#34D399` | `--color-mint` / `bg-[#34D399]` | ระบบสารบรรณ Ribbon, สถานะเปิดใช้งาน, แท็กระเบียบ |
| `accent-lilac` | `#C084FC` | `--color-lilac` / `bg-[#C084FC]` | แท็กคำสั่ง, ปุ่มโทรศัพท์ Active, การ์ดข่าวรองใบที่ 2 (`#F3E8FF`) |

### 2.2 Department Color-Coding (`tactileTheme.ts`)

| รหัสส่วนงาน | Solid (`bg`) | Soft (`softBg`) | Accent Hex |
| :--- | :--- | :--- | :--- |
| **กง.** | `#FFD43B` | `#FEF08A` | `#FFD43B` |
| **รป.** | `#38BDF8` | `#E0F2FE` | `#38BDF8` |
| **ทข.** | `#C084FC` | `#F3E8FF` | `#C084FC` |
| **บค.** | `#34D399` | `#D1FAE5` | `#34D399` |
| **อบ.** | `#FB923C` | `#FFEDD5` | `#FB923C` |
| **ตล.** | `#F472B6` | `#FCE7F3` | `#F472B6` |
| **ทพ.** | `#A3E635` | `#ECFCCB` | `#A3E635` |
| *ส่วนงานอื่นๆ* | Hash fallback (`#FFD43B`, `#38BDF8`, `#34D399`, `#C084FC`) | ตามชุดสีที่สุ่มได้แบบคงที่ | — |

### 2.3 Document Type & Priority Badges

* **ประเภทเอกสาร (`getTactileDocTypeClass`):**
  * `บันทึกข้อความ`: `bg-[#38BDF8]/30 text-[#18181B]`
  * `คำสั่ง`: `bg-[#C084FC]/35 text-[#18181B]`
  * `ระเบียบ` / `ประกาศ`: `bg-[#34D399]/35 text-[#18181B]`
  * `หนังสือเวียน` / `หนังสือภายนอก`: `bg-[#FFD43B]/45 text-[#18181B]`
  * *อื่นๆ:* `bg-[#FAF8F5] text-[#18181B]`
* **ชั้นความเร็ว (`PRIORITY_FILTER_OPTIONS`):**
  * `most_urgent` (`ด่วนที่สุด!`): `#FF3B30`, ตัวหนังสือขาว, เอียง `-2deg`, ไอคอน `urgent-bolt`
  * `very_urgent` (`ด่วนมาก`): `#FB923C`, ตัวหนังสือดำ, ไอคอน `very-urgent-flame`
  * `urgent` (`ด่วน`): `#FFD43B`, ตัวหนังสือดำ, ไอคอน `urgent-clock`
  * `normal` (`ปกติ`): ไม่แสดง pill ในการ์ด / `#FAF8F5` ในตัวกรอง

### 2.4 Typography Scale (Intranet-Safe Font Stack)

* **หมายเหตุสำคัญ:** ถอด external Google Fonts `@import` ออกจาก `globals.css` เพื่อป้องกันเครื่อง Intranet/LAN ค้างจากการรอ TCP timeout โดยกำหนด fallback stack ที่รองรับ Windows/macOS/Linux ภาษาไทยครบถ้วน:
  * **Display / Headings (`.font-display-prompt`):** `'Prompt', 'IBM Plex Sans Thai', 'Leelawadee UI', 'Sarabun', 'Thonburi', 'Noto Sans Thai', -apple-system, BlinkMacSystemFont, sans-serif` (Weights: `600`, `700`, `800`)
  * **Body / UI Text (`.font-body-thai`):** `'IBM Plex Sans Thai', 'Inter', 'Leelawadee UI', 'Sarabun', 'Thonburi', 'Noto Sans Thai', -apple-system, BlinkMacSystemFont, sans-serif` (Weights: `400`, `500`, `600`, `700`)
  * **Numbers / Codes / Dates (`font-mono`):** `'JetBrains Mono', 'Cascadia Code', 'Fira Code', ui-monospace, SFMono-Regular, Menlo, monospace` (Weights: `500`, `700`)

| Element | Font Family | Desktop Size | Mobile Size | Weight | Line Height | Letter Spacing |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Hero H1** | `Prompt` | `38px–40px` | `26px–30px` | `800` | `1.16` | `-0.02em` |
| **Section H2** | `Prompt` | `36px` (`24px–26px` Bento) | `24px` (`18.5px–22px` Bento) | `800` | `1.20` | `-0.015em` |
| **Modal H2** | `Prompt` | `22px` | `16px–17px` | `800` | `1.20` | `-0.01em` |
| **Card Title H3** | `Prompt` | `17px–18.5px` | `16px–17px` | `700` | `1.32` | `-0.01em` |
| **Body Default** | `IBM Plex Sans Thai` | `14px–15.5px` | `14px` | `400`–`500` | `1.55–1.70` | `0` |
| **Badge / Pill / Sticker** | `Prompt` / `Mono` | `11px–12px` | `10px–11px` | `700` | `1.00` | `0.02em` |

### 2.5 Borders, Elevation & Shadows

* **Border Radius:**
  * Outer Containers (Hero, Section Shell, Footer, Modals): `rounded-[26px]` (Mobile) / `rounded-[36px]` (Desktop), Welcome Popup `rounded-[38px]`, Bento Tile `rounded-[32px]`
  * Cards / Drawer: `rounded-3xl` (`24px`), Drawer `rounded-l-[24px] sm:rounded-l-[28px]`
  * Buttons, Inputs, Icon Boxes: `rounded-2xl` (`16px`) / `rounded-xl` (`12px`)
  * Small Badges, Stickers: `rounded-lg` (`8px`) – `rounded-xl` (`12px`)
  * Status Pills / Stamp 1545 / Dividers: `rounded-full` (`9999px`)
* **Shadow Tokens (`globals.css`):**
  * `--shadow-tactile-xs`: `2px 2px 0px #18181B` (Badges/Stickers)
  * `--shadow-tactile-sm`: `3px 3px 0px #18181B` (Buttons/Inputs)
  * `--shadow-tactile-md`: `4px 4px 0px #18181B` (Standard Cards, Navbar)
  * `--shadow-tactile-lg`: `7px 7px 0px #18181B` (Card Hover)
  * `--shadow-tactile-xl`: `8px 8px 0px #18181B` (Hero, Modals)
  * `--shadow-tactile-red`: `6px 6px 0px #FF3B30` (Footer Card)
* **Motion & Spring Physics:**
  * Bouncy Easing: `--ease-bouncy: cubic-bezier(0.34, 1.56, 0.64, 1)`
  * `.tactile-card`: Hover `translate(-2px, -3px)` + `7px 7px 0px` (`250ms`)
  * `.tactile-btn`: Hover `translate(-1px, -1px)` + `4px 4px 0px` (`150ms`), Active `translate(2px, 2px)` + `1px 1px 0px` (`100ms`)
  * `.tactile-btn-xs`: Hover `translate(-1px, -1px)` + `3px 3px 0px`, Active `translate(1px, 1px)` + `0px 0px 0px`
  * `.tactile-sticker`: Hover `rotate(0deg) scale(1.03)` (`250ms`)
  * Drawer / Collapsible Sections: `cubic-bezier(0.22, 1, 0.36, 1)` (`240ms–260ms`), รองรับ `useReducedMotion()` และ `@media (prefers-reduced-motion: reduce)`

---

## 3. Global Shell, Layout Grid & Iconography

### 3.1 Container & Grid

* **Max Container Width:** `max-w-7xl mx-auto` (`1280px`)
* **Horizontal Padding:** `px-3` (Mobile) / `sm:px-6` (Tablet/Desktop)
* **Root Shell:** `LandingCanvasShell` (`min-h-screen w-full overflow-x-clip`) อ่านค่า `liteMode` จาก `localStorage` ผ่าน `useSyncExternalStore` แบบ SSR-safe
* **Data Freshness:** `export const revalidate = 60;` (ISR 60 วินาที) โหลดข้อมูลขนานผ่าน `Promise.all` สำหรับ `getSystemsAndManuals()`, `getLatestNews(12)`, `getPublicDocuments({ page: 1, limit: 10 })`, `getPublicDocumentFilterOptions()`, และ `getActiveWelcomePopup()`

### 3.2 Postal Section Divider (`PostalSectionDivider`)

คั่นระหว่างแต่ละส่วนด้วยเส้นแนวนอนบาง `border-t border-[#18181B]/15` และ Pill กลางแสดงลำดับกับชื่อภาษาอังกฤษ (`01 • SYSTEMS & MANUALS`, `02 • NEWS & UPDATES`, `03 • DOCUMENTS`, `04 • CONTACT & PORTAL` หรือ `01–03 • BENTO SUMMARY WORKSPACE` ในโหมด Bento)

### 3.3 Air Mail Stripe Pattern (`.airmail-stripe`)

ใช้คาดด้านบนสุดของ Hero, Footer, Welcome Popup, Executive Directory Modal, Phone Directory Modal, Fullscreen Top Bar และ Layout Drawer (`h-2` ถึง `h-3.5` พร้อมเส้นล่าง `border-b-2 border-[#18181B]`)

### 3.4 Bespoke Duotone SVG Icon Set (`TactileIcon.tsx`)

Unified `24×24` optical grid, stroke `#18181B` (`2px`, rounded caps & joins) รองรับการปรับ `inkColor` และ `accentColor` ทั้งหมด **20 ไอคอน**:
`postal-stamp`, `airmail`, `apps`, `megaphone`, `circular`, `web-system`, `pdf-doc`, `manual-book`, `star-pin`, `hotline`, `pin-hq`, `clock-badge`, `building-dept`, `filter-deck`, `staff-shield`, `urgent-bolt`, `very-urgent-flame`, `urgent-clock`, `executives`, `changelog`

### 3.5 Overlay & Z-Index Layering

| Layer | Z-Index | Components |
| :--- | :--- | :--- |
| Main Sections | `z-0` | Systems, News, Documents (`relative isolate`) |
| Live Search Dropdown | `z-30` | Hero Instant Search Popover |
| Floating Trigger & Dock | `z-40` | ปุ่ม **จัดหน้า** (ขอบขวา), Bottom-Right Dock (Changelog + ฮ.ฮูก Credit Badge) |
| Floating Navbar | `z-50` | `LandingNavbar` + Mobile Drawer |
| Fullscreen Section View | `z-[80]` | Fullscreen Overlay (รองรับกด `ESC` เพื่อออก) |
| Layout Drawer | `z-[95]` | Right-Side Drawer **จัดหน้าแรกของคุณ** |
| Directory & Reader Modals | `z-[105]` | `PhoneDirectoryModal`, `ExecutiveDirectoryModal`, `WelcomePopup`, News/PDF Modals (เรนเดอร์ผ่าน `LandingModalPortal` พร้อม `data-landing-overlay="true"`) |

---

## 4. Section-by-Section Detailed Specification

### 4.0 Floating Tactile Navbar (`LandingNavbar.tsx`)

* **ตำแหน่ง:** `fixed inset-x-0 z-50` ปรับระยะขอบบนจาก `top-3 sm:top-5` เป็น `top-2.5 sm:top-3` เมื่อเลื่อนลงเกิน `36px`
* **Container:** แคปซูลสีขาว `h-[58px] sm:h-[62px] rounded-2xl border-2 border-[#18181B] shadow-[4px_4px_0px_#18181B]` ซ่อนได้จากเมนู **จัดหน้า** (`hideNavbar`)
* **ซ้าย:** ปุ่ม Hamburger (Mobile `< 1024px`) + Brand Stamp สี `#FF3B30` เอียง `-3deg` + ข้อความ `ไปรษณีย์เขต 6` / `REGION 6 PORTAL`
* **กลาง (Desktop `>= 1024px`):** ลำดับ 3 ลิงก์หลัก **ซิงก์กับลำดับ Section ที่ผู้ใช้จัดเองอัตโนมัติ** (`motion.li layout`):
  1. `ระบบงาน / คู่มือ` (Active: `#FFD43B`)
  2. `ข่าวสารล่าสุด` (Active: `#38BDF8`)
  3. `ระบบสารบรรณ` (Active: `#34D399`)
  4. `หมายเลขโทรศัพท์` — เปิด `PhoneDirectoryModal` (Active: `#C084FC/60`, prefetch `getOfficeContacts` เมื่อ hover/focus)
  5. `ทำเนียบผู้บริหาร` — เปิด `ExecutiveDirectoryModal` (Active: `#FF3B30/20`, prefetch `getPublicExecutives` เมื่อ hover/focus)
* **ขวา:** ปุ่ม `เข้าสู่ระบบเจ้าหน้าที่` (`bg-[#18181B]` hover `#FF3B30`, ย่อเป็น `เจ้าหน้าที่` บนจอเล็ก/lg) — **เมื่อเข้าสู่ระบบแล้ว** จะแสดงเป็น **Postal Profile Capsule** พื้นหลังครีมอุ่น (`bg-[#FAF8F5]`) พร้อม Avatar ตัวอักษรย่อแยกสีตามส่วนงาน/บทบาท (`getTactileDeptStyle`, `#FFD43B` สำหรับ Admin, `#38BDF8` สำหรับ ปณ.) จุดสถานะออนไลน์ `#34D399` และชื่อเต็ม + สังกัด 2 บรรทัด เมื่อคลิกจะเปิด Popover คาดแถบ `.airmail-stripe` แสดงข้อมูลบัญชีเต็มพร้อมปุ่มลัด `เข้าสู่แดชบอร์ด`, `ระบบงานสารบรรณ` และ `ออกจากระบบ`
* **Mobile Drawer (`< 1024px`):** การ์ดสีขาว `rounded-3xl` เรียงปุ่มสีพาสเทลตามลำดับ Section + ปุ่ม `หมายเลขโทรศัพท์ที่ทำการ` + ปุ่ม `ทำเนียบผู้บริหาร ปข.6` + การ์ดโปรไฟล์ผู้ใช้คาดแถบ `.airmail-stripe` พร้อมปุ่ม `เข้าสู่แดชบอร์ด` และ `ออกจากระบบ` (เมื่อล็อกอินแล้ว) หรือปุ่ม `เข้าสู่ระบบเจ้าหน้าที่` เต็มแถว

### 4.1 Hero Section (`HeroSection.tsx`)

* **Container:** Postcard `#FFFDF8` `rounded-[26px] sm:rounded-[36px]`, `border-2`, `shadow-[5px_5px_0px_#18181B] sm:shadow-[8px_8px_0px_#18181B]` คาดด้านบนด้วย `.airmail-stripe` ซ่อนได้จากเมนู **จัดหน้า** (`hideHero`)
* **Grid Layout:** 12-Column Split แบบสมดุล **`lg:col-span-6` / `lg:col-span-6`**
* **ฝั่งซ้าย (Typography & Universal Search):**
  1. Sticker Badge: `THAILAND POST • REGION 6` (`bg-[#FF3B30]`, ตัวขาว, เอียง `-1deg`)
  2. Headline H1: `สำนักงานไปรษณีย์` + กล่องสติกเกอร์ `[เขต 6]` (`bg-[#FFD43B]`, เอียง `-2deg`, Hover ตั้งตรง `0deg`)
  3. Subtitle: เน้นคำสำคัญ 3 จุดด้วยขีดเส้นใต้สีแดง (`decoration-[#FF3B30] decoration-2 underline-offset-4`) — **ระบบงานและคู่มือ · ข่าวสารล่าสุด และ ระบบสารบรรณ**
  4. **Chunky Universal Search Bar:** `h-[52px] rounded-2xl bg-white shadow-[4px_4px_0px_#18181B]` + ปุ่ม `ค้นหาเลย!` (`bg-[#FF3B30]`) พร้อม **Live Instant Search Popover** แสดงผลลัพธ์ระบบงานสูงสุด 4 รายการ และปุ่มเลือกว่าจะค้นหาต่อใน `ระบบงาน` หรือ `หนังสือเวียน` (ส่ง event `thp-region6:universal-search` พร้อมขยาย Section ปลายทางให้อัตโนมัติ)
  5. **Quick Jump Pills:** `ระบบงาน` (`#FFD43B/45`), `ข่าวสารล่าสุด` (`#38BDF8/35`), `ระบบสารบรรณ` (`#34D399/35`)
* **ฝั่งขวา (Interactive 3D WebGL Polaroid Building Showcase — R3F):**
  1. **Floating Round Stamp (`CALL 1545`):** วงกลม `80px × 80px` สี `#FFD43B` เส้นประด้านใน เอียง `12deg` ที่มุมขวาบน (ซ่อนบนมือถือ `< 640px`, คลิกโทร `tel:1545`)
  2. **Postcard Frame:** พื้นหลัง `#FAF8F5` `rounded-[22px] sm:rounded-[28px]` เอียง `1deg` (Hover `0deg`)
  3. **Interactive WebGL Diorama (`HeroBuildingScene3D.tsx` + `hero3dTextures.ts`):** แบบจำลอง 3 มิติสไตล์ **Tactile Postal Toybox / Clay Matte** ที่ใช้ชุดสีเดียวกับ `landing.md` (Warm Cream `#FFFDF8` / `#FAF8F5`, Postal Red `#FF3B30`, Sunshine `#FFD43B`, Sky Pop `#38BDF8`, Mint `#34D399`, Lilac `#C084FC`) พร้อมเส้นตัดขอบ `<Edges>` ที่ **ซิงก์กับ Lite Mode / Tactile Pop อัตโนมัติ** แสดงอาคารสำนักงานไปรษณีย์เขต 6 (ครีบกันแดดเฉียงชั้น 2, ป้ายแดง `"สำนักงานไปรษณีย์เขต 6"`, ตู้ไปรษณีย์แดงหน้าอาคาร, ลานจอดรถพร้อมรถสีพาสเทลและรถตู้ไปรษณีย์, เสาธงชาติไทยโบกสะบัด, สวนและองค์พระสีทอง, ก้อนเมฆนุ่มลอยบนฟ้าคราม) รองรับเมาส์ Parallax, ลากหมุน/ซูม (`OrbitControls`), ปุ่มสลับแสง **`กลางวัน` / `ยามเย็น`**, รีเซ็ตมุมกล้อง และ Fallback เป็น `/images/hero.webp` อัตโนมัติหากไม่รองรับ WebGL พร้อมป้ายมุมซ้ายล่าง **`Nakhon Sawan`**

### 4.2 ระบบงานและคู่มือปฏิบัติงาน (`SystemsManualsSection.tsx`)

* **Section Shell:** `#FFFDF8` พร้อมแถบริบบอนด้านบนสี `#FFD43B` (Sunshine), Sticker `SYSTEMS & MANUALS` เอียง `-1deg`, รองรับปุ่ม **ขยายเต็มจอ** และพับเก็บหัวข้อได้
* **Pinned Favorites Board (Sticky Note Launchpad):** กระดานทางลัดสี `#FEF08A` (`#FFFBEB` ใน Lite Mode) พร้อม Sticker `star-pin` สี `#FFD43B`, ปุ่มคำแนะนำกดดาวเมื่อยังไม่มีรายการ และเมื่อปักหมุดแล้วจะแสดงเป็นการ์ดทางลัดแบบ Grid (`1–4` คอลัมน์) แยกไอคอน `WEB` / `PDF`, แท็กสีส่วนงาน, ปุ่มเปิดด่วน, ปุ่มถอดหมุดรายใบ, ปุ่ม **`ซ่อนระบบงานอื่น` / `แสดงระบบงานและคู่มืออื่น`** (บันทึกลง `localStorage` key `thp_region6_hide_other_systems_v1` และเปิดกลับอัตโนมัติเมื่อล้างรายการโปรดหรือค้นหาจาก Hero) และปุ่ม `ล้างทั้งหมด` (บันทึกลง `localStorage` key `thp_region6_favorite_systems_v1`, sync ข้ามแท็บผ่าน `useSyncExternalStore`)
* **2-Column Airy Launcher Workspace:**
  * **Left Rail:** รายการส่วนงานทั้งหมด พร้อมตัวนับจำนวนรายการที่ตรงกับคำค้นหา และตัวกรองหมวดหมู่ย่อยภายในส่วนงาน
  * **Right Workspace:**
    * ช่องค้นหา (รับ event จาก Hero Universal Search) + ตัวกรองประเภท (`ทั้งหมด` / `ระบบงาน` / `คู่มือ`) + ปุ่มสลับมุมมอง **`Card` (ค่าเริ่มต้น)** / **`Compact`**
    * แยกป้ายประเภท `WEB SYSTEM` (`link_url`) และ `MANUAL PDF` (`manual_file_url`) พร้อมปุ่มดาว `★`/`☆` ปักหมุดรายการโปรด
    * **Auto Pagination:** Card `[6, 12, 24]`, Compact `[12, 24, 48]`
    * **In-App PDF Viewer Modal:** เปิดอ่านไฟล์คู่มือ PDF ได้ทันทีในหน้าเว็บ (ปิดด้วย `ESC`) พร้อมปุ่มดาวน์โหลด

### 4.3 ข่าวสารและประชาสัมพันธ์ล่าสุด (`LatestNewsSection.tsx`)

* **Section Shell:** `#FFFDF8` พร้อมแถบริบบอนด้านบนสี `#FF3B30` (Postal Red), Sticker `NEWS & UPDATES` เอียง `1deg`, ปุ่ม `ดูข่าวทั้งหมด →` และปุ่ม **ขยายเต็มจอ**
* **Asymmetric 12-Column A4 Poster Gallery (`gap-5`):**
  * **Featured Story (`lg:col-span-7`):** การ์ดแนวนอนแบ่ง `5/7`
    * ซ้าย: กรอบโปสเตอร์แนวตั้ง **สัดส่วน A4 จริง (`aspect-[210/297]`)** บนพื้นหลัง `#FAF8F5` (`object-contain`), Stamp Badge มุมซ้ายบน `{deptCode} • ข่าวเด่น` (`#38BDF8`, เอียง `-2deg`), ป้ายจำนวนรูปภาพมุมขวาล่างถ้ามีหลายภาพ
    * ขวา: วันที่ + ชื่อส่วนงาน -> พาดหัว -> Rich Text Preview -> ชื่อผู้โพสต์ (Avatar `#FFD43B`) + `อ่านต่อเลย →`
  * **Secondary News Stack (`lg:col-span-5`):** การ์ดแนวตั้ง 2 ใบซ้อนกัน (ใบที่ 1 พื้นหลัง `#FFFFFF`, ใบที่ 2 พื้นหลัง `#F3E8FF` Soft Lilac) พร้อม Mini A4 Poster ด้านซ้าย (`w-[72px]–[98px]`)
* **Modals:**
  * **All News Archive Modal (`ดูข่าวทั้งหมด`)** แสดงข่าวที่ดึงมาทั้งหมด (สูงสุด 12 รายการล่าสุด)
  * **Rich News Reader Modal** แสดงเนื้อหา Rich HTML ที่ผ่าน `sanitizeRichHtml` พร้อมแกลเลอรีเลื่อนซ้าย/ขวา

### 4.4 ระบบสารบรรณ (`PublicDocumentsSection.tsx`)

* **Section Shell:** `#FFFDF8` พร้อมแถบริบบอนด้านบนสี `#34D399` (Mint), Sticker `DOCUMENTS`, Powered by **TanStack Query v5** (`usePublicDocuments`) + **TanStack Table v9** (`rowSortingFeature`, `rowPaginationFeature`)
* **Filter & Toolbar Deck:**
  * ช่องค้นหา (รองรับคำค้นหาจาก Hero Universal Search, debounce)
  * **`TactileMultiSelect` Portaled Dropdowns** (เลือกได้หลายค่าพร้อมกัน ไม่โดน `overflow-hidden` บัง) สำหรับ **ส่วนงาน** และ **ประเภทเอกสาร**
  * ปุ่มกรอง **ชั้นความเร็ว** (`ด่วนที่สุด`, `ด่วนมาก`, `ด่วน`, `ปกติ`)
  * กรอง **ช่วงวันที่** (`startDate` – `endDate`)
  * **Active Filter Chips** แสดงกลุ่มตัวกรองที่เปิดใช้อยู่พร้อมปุ่มลบทีละตัว และปุ่มรีเซ็ตทั้งหมด
* **Express Data Table (5 คอลัมน์) + Mobile Card Layout:**
  * รองรับการเรียงลำดับคอลัมน์, Pagination `[10, 20, 50]` รายการต่อหน้า, สถานะ Pin, Badge ชั้นความเร็ว/ประเภท/ส่วนงาน, จำนวนไฟล์แนบและลิงก์แนบ
* **Document Detail Modal:** แสดงรายละเอียดเต็มที่ผ่าน `sanitizeRichHtml` / `sanitizeHref`, รายการไฟล์แนบ PDF พร้อมปุ่มดูตัวอย่างในหน้าต่างและดาวน์โหลด, และลิงก์ที่เกี่ยวข้อง

### 4.5 Bento Grid Workspace Mode (`BentoSummaryTiles.tsx`)

เปิดใช้ผ่านปุ่ม **จัดหน้า → Bento Grid** โดยแสดง Sections `01–03` เป็นการ์ดสรุปย่อใน `grid-cols-1 lg:grid-cols-12` ที่ปรับขนาดแต่ละใบได้อิสระ 4 ระดับ:
* `sm` (เล็ก) = `lg:col-span-4` → Tile mode `compact`
* `md` (ครึ่ง) = `lg:col-span-6` → Tile mode `medium`
* `lg` (กว้าง) = `lg:col-span-8` → Tile mode `medium`
* `full` (เต็ม) = `lg:col-span-12` → Tile mode `wide`
* **Default Bento Sizes:** ระบบงานฯ (`lg`), ข่าวสารฯ (`sm`), ระบบสารบรรณ (`full`)
* **Quick Presets:** `2:1 + เต็ม` (`lg, sm, full`), `ครึ่ง + เต็ม` (`md, md, full`), `3 ช่องเท่ากัน` (`sm, sm, sm`)
* แต่ละ Tile ใช้ `BentoTileShell` (Color ribbon + Order badge + Summary view) และมีปุ่มเปิด **Fullscreen Overlay (`z-[80]`)** เพื่อดูเนื้อหาเต็มรูปแบบโดยไม่ต้องออกจากโหมด Bento

### 4.6 Customizable Layout Drawer (`CustomizableLandingSections.tsx`)

* **Floating Trigger Button:** ติดขอบขวาตรงกลางจอ (`top-1/2 right-0 -translate-y-1/2`) สี `#FFD43B` ชื่อ **`จัดหน้า`** (แสดง Badge `ซ่อน N` หรือ `Lite` และจุดแดงเมื่อมีการปรับแต่งจากค่าเริ่มต้น) เข้าถึงได้ตลอดเวลาแม้ซ่อน Navbar
* **Right-Side Drawer (`max-w-[388px]`) แบ่ง 4 โซนกระชับ:**
  1. **รูปแบบหน้าเว็บ:** Wireframe Picker เลือกระหว่าง `แบบมาตรฐาน` (`stack`) / `Bento Grid` (`bento`)
  2. **สไตล์การแสดงผล:** เลือกระหว่าง `Lite Mode` (คลีน • ค่าเริ่มต้น) / `Tactile Pop` (สีสันสดใส)
  3. **แสดง / ซ่อนส่วนประกอบหน้าเว็บ (2×2 `QuickToggleTile`):** แถบเมนูบน (`hideNavbar`), ส่วนต้อนรับ (`hideHero`), ป๊อปอัปผู้บริหาร (`hidePresidentModal`), ส่วนติดต่อท้ายเว็บ (`hideFooter`) + สวิตช์เสริมเต็มแถว **นกฮูก ฮ.ฮูก บินเล่นขอบจอ** (`showRoamingOwl`)
  4. **ลำดับหัวข้อเนื้อหา / ลำดับและขนาดการ์ด Bento:** รองรับ **Drag & Drop** + ปุ่ม `ขึ้น/ลง`, Live Mini Bento Blueprint Preview, ปุ่มพับ/ขยายเนื้อหาแต่ละหัวข้อ (โหมดมาตรฐาน) หรือปุ่มเลือกขนาด 4 ระดับ (โหมด Bento)
* **Footer Bar:** ปุ่ม `สลับชุดขนาด` (Bento) หรือ `ซ่อน/แสดงหัวข้อทั้งหมด` (Standard), ปุ่ม `คืนค่าเริ่มต้น`, และแถบสถานะบันทึกอัตโนมัติใน `localStorage` (`thp_region6_landing_sections_v1`)

### 4.7 Footer (`LandingFooter.tsx`)

* **Container:** การ์ดสีดำชาร์โคล `bg-[#18181B]` `rounded-[26px] sm:rounded-[36px]`, `border-2 border-[#18181B]`, เงาสีแดงสด `shadow-[5px_5px_0px_#FF3B30] sm:shadow-[6px_6px_0px_#FF3B30]` คาดด้านบนด้วย `.airmail-stripe` (ระยะ `pb-36 sm:pb-40` เพื่อเว้นที่ให้ Bottom-Right Dock) ซ่อนได้จากเมนู **จัดหน้า** (`hideFooter`)
* **12-Column Grid:**
  * **Col 1–5 (Brand):** สติกเกอร์ `THAILAND POST • REGION 6`, ชื่อหน่วยงาน, คำอธิบาย และปุ่ม `Contact Center 1545` (`bg-[#FFD43B]`, เงาสีแดง `#FF3B30`)
  * **Col 6–8 (เมนูลัดด่วน):** ไอคอน `TactileIcon` บนพื้นหลังขาวมน (`bg-white/95`) ลิงก์ไป `#systems-manuals`, `#latest-news`, `#public-documents` และ `/login`
  * **Col 9–12 (ติดต่อสำนักงานเขต 6):** ที่อยู่ `สำนักงานไปรษณีย์เขต 6 อำเภอเมืองนครสวรรค์ จังหวัดนครสวรรค์ 60000` และเวลาทำการ `จันทร์ – ศุกร์ 08:30 – 16:30 น.` (สี `#34D399`)
* **Bottom Bar:** ลิขสิทธิ์ด้านซ้าย + ปุ่ม pill `↑ กลับขึ้นด้านบน` (Hover สี `#FFD43B`)

---

## 5. Interactive Modals & Deferred Floating Widgets

### 5.1 President Welcome Popup (`PresidentWelcomePopup.tsx` + `WelcomePopupCard.tsx`)

* โหลดแบบ `dynamic(..., { ssr: false })` เฉพาะเมื่อมี popup ที่เปิดใช้งานอยู่ (`getActiveWelcomePopup()`) และไม่ถูกซ่อนใน `hidePresidentModal`
* การ์ดโปสการ์ด `#FFFDF8` คาด `.airmail-stripe`, แบ่ง 12 คอลัมน์:
  * **ซ้าย (5 cols):** Polaroid Portrait รองรับหลายรูปพร้อมเอฟเฟกต์ **Pixel Morph Grid (4×3)** เปลี่ยนภาพอัตโนมัติ (Hold `2.2s`, Morph `~1.4s`) หรือคลิกสลับเร็ว (`~0.8s`), ตรวจสอบความปลอดภัย URL (`isSafePopupImageSrc`)
  * **ขวา (7 cols):** Headline แบบ Adaptive Typography ตามความยาวข้อความ + กล่องรายละเอียด Sticky Note (`#FEF08A`, เลื่อนภายในได้พร้อม gradient fade cue และ sanitize ด้วย `sanitizePopupDetailsHtml`, ขีดเส้นใต้สี `#FF3B30`)

### 5.2 Phone Directory Modal (`PhoneDirectoryModal.tsx`)

* เปิดจาก Navbar (`หมายเลขโทรศัพท์`) แบบ lazy-loaded `dynamic(..., { ssr: false })`, สูง `95dvh` เต็มหน้าจอ, คาด `.airmail-stripe`
* ค้นหาได้ทั้งชื่อที่ทำการ, รหัส ปณ., ตำแหน่ง, หรือเบอร์โทรศัพท์ พร้อมตัวกรองจังหวัดและปุ่มโทรด่วน `สายด่วน 1545`

### 5.3 Executive Directory Modal (`ExecutiveDirectoryModal.tsx` + `ExecutiveOrgChartView.tsx`)

* เปิดจาก Navbar (`ทำเนียบผู้บริหาร`) แบบ lazy-loaded `dynamic(..., { ssr: false })`, `max-w-6xl h-[95dvh]`
* ค้นหาชื่อ/ตำแหน่ง/หน้าที่ พร้อมผังองค์กรแยกสีตามสายงาน (Tactile Pop variant):
  * `top`: `#FF3B30` badge / `#FEF08A` gradient card
  * `left_lead`: `#38BDF8` badge / sky gradient card
  * `right_lead`: `#FFD43B` badge / sunshine gradient card
  * `left`: `#38BDF8/35` badge, `right`: `#34D399/55` badge, `bottom`: `#FB923C/70` badge, `other`: `#F3E8FF/45` card

### 5.4 Bottom-Right Dock & Companion Widgets (`LandingDeferredWidgets.tsx`)

* Deferred ด้วย `dynamic(..., { ssr: false })` เพื่อไม่ให้เพิ่มขนาด SSR/Hydration bundle หลัก
* วางซ้อนใน Dock มุมขวาล่าง (`fixed right-3 bottom-3 sm:right-6 sm:bottom-6 z-40`):
  1. **Changelog Trigger (`LandingChangelogWidget.tsx`):** ปุ่ม `พวกเราทำอะไรไปแล้วบ้าง` พร้อมเวอร์ชันล่าสุด (`LATEST_CHANGELOG_VERSION`), จุดแดงกระพริบ `NEW` เมื่อยังไม่เคยเปิดดูเวอร์ชันล่าสุด (`thp_region6_changelog_seen_version`), และ Modal ประวัติอัปเดตพร้อมค้นหา/กรองหมวดหมู่/สลับเรียงลำดับ/Quick-jump เวอร์ชัน
  2. **Hor-Hook Credit Badge (`HorHookCreditBadge.tsx`):** ป้ายเครดิต `Craft and Design by ฮ.ฮูก` พร้อม SVG Character นกฮูก **ฮ.ฮูก** และหน้าต่างแนะนำตัว
  3. **Roaming Hor-Hook Owl (`RoamingHorHookOwl.tsx`):** เปิด/ปิดได้จากเมนู **จัดหน้า** (`showRoamingOwl`, ค่าเริ่มต้น `false`) ซ่อนอัตโนมัติขณะเปิดโหมดเต็มจอ

---

## 6. Persistent Client Preferences (`localStorage`)

| Key | เจ้าของ | ค่าเริ่มต้น | หน้าที่ |
| :--- | :--- | :--- | :--- |
| `thp_region6_landing_sections_v1` | `landingSectionPrefs.ts` | `liteMode: true`, `layoutMode: "stack"`, ลำดับ `systems → news → docs`, `showRoamingOwl: false` | เก็บรูปแบบหน้า สไตล์ การซ่อน/แสดง ลำดับ Section และขนาด Bento |
| `thp_region6_favorite_systems_v1` | `SystemsManualsSection.tsx` | `[]` | เก็บ ID ระบบงาน/คู่มือที่ปักหมุดไว้ในแถบ Sticky Note |
| `thp_region6_changelog_seen_version` | `LandingChangelogWidget.tsx` | `null` | จำเวอร์ชัน Changelog ล่าสุดที่ผู้ใช้เปิดอ่านแล้ว |

---

## 7. Responsive Behavior Guidelines

| Breakpoint | การปรับ Layout หลัก |
| :--- | :--- |
| **Mobile (`< 640px`)** | • Navbar ยุบเป็น Mobile Drawer, ย่อป้ายโปรไฟล์ผู้ใช้เป็นชื่อ + Avatar 1 บรรทัด<br>• Hero ยุบเป็น 1 คอลัมน์, ซ่อนตราประทับวงกลม `CALL 1545`, ปุ่มค้นหาเต็มความกว้าง<br>• News Featured แสดงโปสเตอร์ A4 ด้านบนข้อความด้านล่าง<br>• Documents Feed ปรับเป็น Card layout อ่านง่าย<br>• Footer ยุบเป็น 1 คอลัมน์พร้อม `pb-36` กันบัง Dock |
| **Tablet (`640px – 1023px`)** | • Navbar ยังใช้ Mobile Drawer (`lg:hidden`) และแสดง Postal Profile Capsule แบบ 2 บรรทัด (ชื่อ + สังกัด)<br>• Hero แสดงตราประทับ `CALL 1545`, ช่องค้นหากับปุ่มวางแนวนอนคู่กัน<br>• News Secondary การ์ด 2 ใบเรียงคู่กัน (`sm:grid-cols-2`) |
| **Desktop (`>= 1024px`)** | • Navbar แสดง 5 เมนูกลางเต็มรูปแบบ พร้อม Postal Profile Capsule + Account Popover (หรือปุ่ม `เจ้าหน้าที่` / `เข้าสู่ระบบเจ้าหน้าที่`)<br>• Hero 12-Col (`6/6`), News Asymmetric 12-Col (`7/5`), Bento Grid 12-Col (`4`/`6`/`8`/`12`)<br>• Systems Launcher แสดง Left Rail + Right Workspace ข้างกัน |

---

## 8. Accessibility (a11y) & Security Checklist

1. **Color Contrast:** ข้อความหลัก `#18181B` บน `#FAF8F5`, `#FFFFFF`, `#FFD43B`, `#38BDF8`, `#34D399` ผ่านเกณฑ์ WCAG AA/AAA ทั้งใน Lite Mode และ Tactile Pop
2. **Keyboard Navigation & Focus Ring:** ปุ่ม/ลิงก์หลักทุกตัวมี `focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#FF3B30]/40` และ Modal/Drawer/Fullscreen ทุกตัวปิดได้ด้วยปุ่ม `ESC` (พร้อมเช็ก `[data-landing-overlay="true"]` เพื่อไม่ให้ปิดผิดชั้น)
3. **Reduced Motion:** รองรับ `prefers-reduced-motion` ทั้งระดับ CSS และ Framer Motion (`useReducedMotion()`)
4. **Sanitization & Safe URLs:** เนื้อหา Rich HTML ผ่าน `sanitizeRichHtml()` / `sanitizePopupDetailsHtml()`, ลิงก์ผ่าน `sanitizeHref()`, และรูปภาพ Popup ผ่าน `isSafePopupImageSrc()` (อนุญาตเฉพาะ `/api/files/popups/`, `/images/`, `blob:`)
5. **Offline / Intranet Resilience:** ไม่โหลด Google Fonts จาก CDN ภายนอก และใช้ `dynamic(..., { ssr: false })` กับ Modal/Widget ขนาดใหญ่เพื่อให้โหลดหน้าแรกเร็ว

---

## 9. File Map & Tailwind v4 Token Reference

### แผนผังไฟล์หน้า Landing Page

| ไฟล์ | บทบาท |
| :--- | :--- |
| [src/app/(landing)/page.tsx](file:///home/game/workspace/next-thp-region6/src/app/(landing)/page.tsx) | Server Component หลัก (ISR 60s, parallel data fetching) |
| [src/app/globals.css](file:///home/game/workspace/next-thp-region6/src/app/globals.css) | `@theme` tokens, `.airmail-stripe`, `.tactile-*`, `.landing-lite-mode`, `.welcome-popup-*` |
| [src/components/landing/LandingCanvasShell.tsx](file:///home/game/workspace/next-thp-region6/src/components/landing/LandingCanvasShell.tsx) | Root canvas wrapper ที่สลับ `liteMode` |
| [src/components/landing/LandingNavbar.tsx](file:///home/game/workspace/next-thp-region6/src/components/landing/LandingNavbar.tsx) | Floating navbar + Mobile Drawer + Lazy Modal triggers |
| [src/components/landing/HeroSection.tsx](file:///home/game/workspace/next-thp-region6/src/components/landing/HeroSection.tsx) | Postcard Hero + Universal Search + Polaroid HQ (`Nakhon Sawan`) |
| [src/components/landing/CustomizableLandingSections.tsx](file:///home/game/workspace/next-thp-region6/src/components/landing/CustomizableLandingSections.tsx) | ปุ่ม **จัดหน้า**, Layout Drawer 4 โซน, Fullscreen View, Stack/Bento Controller |
| [src/components/landing/landingSectionPrefs.ts](file:///home/game/workspace/next-thp-region6/src/components/landing/landingSectionPrefs.ts) | Schema, default preferences (`liteMode: true`), `localStorage` sync store |
| [src/components/landing/BentoSummaryTiles.tsx](file:///home/game/workspace/next-thp-region6/src/components/landing/BentoSummaryTiles.tsx) | `BentoTileShell`, `SystemsBentoTile`, `NewsBentoTile`, `DocumentsBentoTile` |
| [src/components/landing/SystemsManualsSection.tsx](file:///home/game/workspace/next-thp-region6/src/components/landing/SystemsManualsSection.tsx) | Sticker & Toybox Launcher + Pinned Favorites Sticky Note + PDF Viewer |
| [src/components/landing/LatestNewsSection.tsx](file:///home/game/workspace/next-thp-region6/src/components/landing/LatestNewsSection.tsx) | A4 Poster Stamp Gallery + Archive Modal + News Reader Modal |
| [src/components/landing/PublicDocumentsSection.tsx](file:///home/game/workspace/next-thp-region6/src/components/landing/PublicDocumentsSection.tsx) | Express Parcel Feed (TanStack Query v5 + Table v9 + Multi-select Filters) |
| [src/components/landing/LandingFooter.tsx](file:///home/game/workspace/next-thp-region6/src/components/landing/LandingFooter.tsx) | Dark charcoal Air Mail Card Footer |
| [src/components/landing/PhoneDirectoryModal.tsx](file:///home/game/workspace/next-thp-region6/src/components/landing/PhoneDirectoryModal.tsx) | สมุดโทรศัพท์ ปข.6 แบบเต็มจอ |
| [src/components/landing/ExecutiveDirectoryModal.tsx](file:///home/game/workspace/next-thp-region6/src/components/landing/ExecutiveDirectoryModal.tsx) / [ExecutiveOrgChartView.tsx](file:///home/game/workspace/next-thp-region6/src/components/landing/ExecutiveOrgChartView.tsx) | ทำเนียบผู้บริหารและผังองค์กร |
| [src/components/landing/PresidentWelcomePopup.tsx](file:///home/game/workspace/next-thp-region6/src/components/landing/PresidentWelcomePopup.tsx) / [WelcomePopupCard.tsx](file:///home/game/workspace/next-thp-region6/src/components/landing/WelcomePopupCard.tsx) | ป๊อปอัปต้อนรับ + Pixel Morph Portrait 4×3 |
| [src/components/landing/LandingDeferredWidgets.tsx](file:///home/game/workspace/next-thp-region6/src/components/landing/LandingDeferredWidgets.tsx) | Dock มุมขวาล่างรวม Changelog + ฮ.ฮูก Credit Badge |
| [src/components/landing/LandingChangelogWidget.tsx](file:///home/game/workspace/next-thp-region6/src/components/landing/LandingChangelogWidget.tsx) / [changelogData.ts](file:///home/game/workspace/next-thp-region6/src/components/landing/changelogData.ts) | ประวัติการอัปเดตระบบ |
| [src/components/landing/HorHookCreditBadge.tsx](file:///home/game/workspace/next-thp-region6/src/components/landing/HorHookCreditBadge.tsx) / [RoamingHorHookOwl.tsx](file:///home/game/workspace/next-thp-region6/src/components/landing/RoamingHorHookOwl.tsx) | เครดิตและมาสคอตนกฮูก ฮ.ฮูก |
| [src/components/landing/TactileIcon.tsx](file:///home/game/workspace/next-thp-region6/src/components/landing/TactileIcon.tsx) | Bespoke Duotone SVG Icon Set (20 ไอคอน) |
| [src/components/landing/tactileTheme.ts](file:///home/game/workspace/next-thp-region6/src/components/landing/tactileTheme.ts) | Dept/DocType style helpers + `UNIVERSAL_SEARCH_EVENT` |

### Tailwind v4 `@theme` Reference (`src/app/globals.css`)

```css
@theme {
  /* Landing Page Design System V3.2 — Tactile Pop & Friendly Postal */
  --color-cream: #FAF8F5;
  --color-tactile-ink: #18181B;
  --color-postal: #FF3B30;
  --color-sunshine: #FFD43B;
  --color-sticky: #FEF08A;
  --color-skypop: #38BDF8;
  --color-mint: #34D399;
  --color-lilac: #C084FC;

  --shadow-tactile-xs: 2px 2px 0px #18181B;
  --shadow-tactile-sm: 3px 3px 0px #18181B;
  --shadow-tactile-md: 4px 4px 0px #18181B;
  --shadow-tactile-lg: 7px 7px 0px #18181B;
  --shadow-tactile-xl: 8px 8px 0px #18181B;
  --shadow-tactile-red: 6px 6px 0px #FF3B30;

  --ease-bouncy: cubic-bezier(0.34, 1.56, 0.64, 1);

  --font-display: 'Prompt', 'IBM Plex Sans Thai', 'Leelawadee UI', 'Sarabun', 'Thonburi', 'Noto Sans Thai', -apple-system, BlinkMacSystemFont, sans-serif;
  --font-body: 'IBM Plex Sans Thai', 'Inter', 'Leelawadee UI', 'Sarabun', 'Thonburi', 'Noto Sans Thai', -apple-system, BlinkMacSystemFont, sans-serif;
  --font-mono: 'JetBrains Mono', 'Cascadia Code', 'Fira Code', ui-monospace, SFMono-Regular, Menlo, monospace;
}
```
