# Ultra-Detailed UI/UX Design Specification (Handoff Ready)

## โครงการ: พอร์ทัลดิจิทัล สำนักงานไปรษณีย์เขต 6 (Thailand Post Region 6)

**Design Direction:** Tactile Pop & Friendly Postal (Modern Neo-Brutalism Lite)

**Version:** 3.1 (Complete Edition — รวม Hero, Systems, News, Documents, Footer)

## 1. Design Philosophy & Core Principles

แนวทางการออกแบบนี้ผสมผสาน **ความสนุกและเป็นมิตร (Playfulness)** เข้ากับ **ความเป็นระเบียบระดับองค์กร (Enterprise Clarity)** โดยหยิบยกอัตลักษณ์ของกิจการไปรษณีย์ (โปสการ์ด, แสตมป์, สติกเกอร์พัสดุด่วน, แถบซองจดหมายอากาศ) มาตีความใหม่ผ่านภาษาการออกแบบ **Tactile UI**

### หลักการสำคัญ 4 ประการ

1. **Physicality & Tactility (จับต้องได้จริง):** ทุกองค์ประกอบที่กดได้ต้องมี "น้ำหนัก" และ "มิติ" ผ่านเส้นขอบสีเข้ม (`2px solid #18181B`) และเงาทึบแบบ Offset (`4px 4px 0px`) เมื่อกดลงไปปุ่มต้องยุบตัวเหมือนกดปุ่มจริง

2. **Controlled Whimsy (ขี้เล่นอย่างมีขอบเขต):** ใช้การเอียงองศาเล็กน้อย (`-2deg` ถึง `2deg`) เฉพาะกับสติกเกอร์ แท็ก และกรอบรูป Polaroid เท่านั้น ห้ามเอียงตารางข้อมูลหรือเนื้อหาที่ต้องอ่านยาวๆ

3. **Color-Coded Scannability (แยกหมวดหมู่ด้วยสี):** ใช้สีสดใสระดับ Candy-Coated แยกตามส่วนงานและประเภทเอกสาร เพื่อให้เจ้าหน้าที่กวาดสายตาหาสิ่งที่ต้องการได้ในเสี้ยววินาที

4. **High-Contrast Readability (อ่านง่ายสบายตา):** ใช้พื้นหลังสีครีมอุ่น (`#FAF8F5`) แทนสีขาวจ้า เพื่อลดอาการล้าสายตาจากการทำงานหน้าจอทั้งวัน และตัดด้วยตัวอักษรสีดำชาร์โคล (`#18181B`) ที่มีความคมชัดสูง

## 2. Design Tokens (System Foundation)

### 2.1 Color System

| Token Name | Hex Code | Tailwind Class | การใช้งานหลัก | 
| ----- | ----- | ----- | ----- | 
| `bg-canvas` | `#FAF8F5` | `bg-[#FAF8F5]` | พื้นหลังหลักของทั้งหน้าเว็บ (Warm Cream) | 
| `bg-dot-pattern` | `#D4D4D8` | Custom CSS | สีของลายจุดพื้นหลัง (Dot Grid 24px) | 
| `surface-white` | `#FFFFFF` | `bg-white` | พื้นหลังการ์ดหลัก, ช่องกรอกข้อมูล | 
| `ink-primary` | `#18181B` | `text-[#18181B]` | ข้อความหลัก, เส้นขอบ (`border-2`), เงา Offset | 
| `ink-secondary` | `#52525B` | `text-neutral-600` | คำอธิบายรอง, เนื้อหาข่าว | 
| `ink-muted` | `#71717A` | `text-neutral-500` | วันที่, Metadata, ข้อความกำกับ | 
| `brand-postal` | `#FF3B30` | `bg-[#FF3B30]` | ปุ่ม Primary CTA, สติกเกอร์ `ด่วนที่สุด!`, Hover Accent | 
| `accent-sunshine` | `#FFD43B` | `bg-[#FFD43B]` | ส่วนการเงิน (`กง.`), ไฮไลต์คำ, ปุ่มดาวรายการโปรด | 
| `accent-sticky` | `#FEF08A` | `bg-[#FEF08A]` | พื้นหลังแถบ Pinned Favorites (Sticky Note) | 
| `accent-skypop` | `#38BDF8` | `bg-[#38BDF8]` | ส่วนระบบไปรษณีย์ (`รป.`), แท็กบันทึกข้อความ | 
| `accent-mint` | `#34D399` | `bg-[#34D399]` | แท็กคู่มือ PDF, สถานะเปิดทำการ, ระเบียบ | 
| `accent-lilac` | `#C084FC` | `bg-[#C084FC]` | แท็กคำสั่ง, การ์ดข่าวรองพิเศษ (`#F3E8FF` สำหรับพื้นหลัง) | 

### 2.2 Typography Scale

ใช้ชุดฟอนต์ 3 ตระกูลเพื่อแยกบทบาทอย่างชัดเจน:

* **Display / Headings:** `Prompt` (Weights: `600`, `700`, `800`) — ทรงกลมมน เป็นมิตร มีพลัง

* **Body / UI Text:** `IBM Plex Sans Thai` (Weights: `400`, `500`, `600`, `700`) — อ่านง่ายมากในขนาดเล็ก เป็นระเบียบ

* **Code / Numbers / Dates:** `JetBrains Mono` (Weights: `500`, `700`) — ใช้กับเลขที่หนังสือ (`ปณภ.6/ว.104`), รหัสหน่วยงาน (`กง.`, `รป.`), เวลาทำการ

| Element | Font Family | Desktop Size | Mobile Size | Weight | Line Height | Letter Spacing | 
| ----- | ----- | ----- | ----- | ----- | ----- | ----- | 
| **Hero H1** | `Prompt` | `54px` (`3.375rem`) | `36px` (`2.25rem`) | `800` | `1.12` | `-0.02em` | 
| **Section H2** | `Prompt` | `36px` (`2.25rem`) | `28px` (`1.75rem`) | `800` | `1.20` | `-0.015em` | 
| **Card Title H3** | `Prompt` | `20px–24px` | `18px` | `700` | `1.30` | `-0.01em` | 
| **Body Large** | `IBM Plex Sans Thai` | `18px` | `16px` | `400` | `1.60` | `0` | 
| **Body Default** | `IBM Plex Sans Thai` | `14px–16px` | `14px` | `400` | `1.55` | `0` | 
| **Badge / Pill** | `Prompt` / `Mono` | `12px` | `11px` | `700` | `1.00` | `0.02em` | 

### 2.3 Elevation, Borders & Shadows (Tactile Physics)

ไม่ใช้เงาฟุ้ง (Blur Shadow) แต่ใช้ **Hard Offset Shadow** ทั้งหมด:

* **Standard Border:** `2px solid #18181B`

* **Dashed Divider (ภายในกาด):** `2px dashed #E4E4E7`

* **Shadow Levels:**

  * `shadow-xs` (Badges/Stickers): `2px 2px 0px #18181B`

  * `shadow-sm` (Buttons/Inputs): `3px 3px 0px #18181B`

  * `shadow-md` (Standard Cards): `4px 4px 0px #18181B`

  * `shadow-lg` (Hero/Footer Container & Hover Card): `7px 7px 0px #18181B` หรือ `8px 8px 0px #18181B`

  * `shadow-footer-pop`: `6px 6px 0px #FF3B30` (เงาสีแดงตัดกับ Footer สีดำ)

### 2.4 Border Radius System

* **Outer Containers (Hero, Footer):** `36px` (`rounded-[36px]`)

* **Standard Cards (App, News, Doc Row):** `24px` (`rounded-3xl`)

* **Buttons, Inputs, Icon Boxes:** `16px` (`rounded-2xl`)

* **Small Badges, Stickers:** `8px`–`12px` (`rounded-lg` / `rounded-xl`)

* **Status Pills / Avatars:** `9999px` (`rounded-full`)

### 2.5 Motion & Spring Physics

* **Bouncy Easing Curve:** `cubic-bezier(0.34, 1.56, 0.64, 1)` (ให้ความรู้สึกเด้งเล็กน้อยแบบสปริง)

* **Card Hover State:** `transform: translate(-2px, -3px); box-shadow: 7px 7px 0px #18181B;` (Duration: `250ms`)

* **Button Hover State:** `transform: translate(-1px, -1px); box-shadow: 4px 4px 0px #18181B;` (Duration: `150ms`)

* **Button Active (Pressed) State:** `transform: translate(2px, 2px); box-shadow: 1px 1px 0px #18181B;` (Duration: `100ms`)

* **Sticker Hover:** จาก `rotate(-2deg)` หรือ `rotate(2deg)` กลับมาเป็น `rotate(0deg)`

## 3. Global Canvas & Reusable Primitives

### 3.1 Dot-Grid Canvas Background

```
body {
  background-color: #FAF8F5;
  background-image: radial-gradient(#D4D4D8 1.2px, transparent 1.2px);
  background-size: 24px 24px;
}

```

### 3.2 Air Mail Stripe Pattern (กิมมิกแถบซองจดหมายอากาศ)

ใช้พาดด้านบนสุดของ **Hero Container** และ **Footer Container** (ความสูง `12px` / `h-3` พร้อม `border-b-2 border-[#18181B]`):

```
.airmail-stripe {
  background: repeating-linear-gradient(
    -45deg,
    #FF3B30, #FF3B30 14px,
    #FAF8F5 14px, #FAF8F5 24px,
    #38BDF8 24px, #38BDF8 38px,
    #FAF8F5 38px, #FAF8F5 48px
  );
}

```

### 3.3 Layout Grid & Spacing

* **Max Container Width:** `1152px` (`max-w-6xl mx-auto`)

* **Horizontal Padding:** `16px` (Mobile) / `24px` (Desktop)

* **Vertical Section Gap:** `80px` (`space-y-20`)

## 4. Section-by-Section Detailed Specification

### 4.0 Hero Section (Playful Postcard & Stamp Hero)

* **Container:** การ์ดสีขาวขนาดใหญ่ `rounded-[36px]`, `border-2 border-ink`, `shadow-[8px_8px_0px_#18181B]` ด้านบนสุดคาดด้วย `.airmail-stripe`

* **Internal Padding:** `24px` (Mobile) / `40px` (Tablet) / `48px` (Desktop)

* **Grid Layout:** 12-Column Grid (`gap-8 lg:gap-10 items-center`)

#### ฝั่งซ้าย (7 Columns — Typography & Universal Search)

1. **Top Sticker Row:**

   * Badge 1: `📮 THAILAND POST • REGION 6` (พื้นหลัง `brand-postal`, ตัวหนังสือขาว, เอียง `-1deg`, `shadow-xs`)

   * Badge 2: `● พิษณุโลก • ภาคเหนือตอนล่าง` (พื้นหลัง `accent-mint/40`, จุดสีเขียวกระพริบ `animate-pulse`, เอียง `1deg`)

2. **Main Headline:**

   * ข้อความ: `สำนักงานไปรษณีย์ [เขต 6]`

   * คำว่า **"เขต 6"** หุ้มด้วยกล่องสติกเกอร์สี `accent-sunshine`, `border-2`, `shadow-sm`, `rounded-2xl`, เอียง `-2deg`

3. **Subtitle:** คำอธิบายสั้นกระชับ พร้อมขีดเส้นใต้เน้นคำสำคัญด้วย `underline decoration-[#FF3B30] decoration-2 underline-offset-4`

4. **Chunky Universal Search Bar:**

   * ช่อง Input พื้นหลัง `bg-canvas`, `border-2`, `shadow-md`, `rounded-2xl` (Focus แล้วเปลี่ยนพื้นหลังเป็น `bg-sunshine/15`)

   * ปุ่ม `ค้นหาเลย!` สี `brand-postal` ตัวหนังสือขาว กดยุบได้ (`tactile-btn`)

5. **Quick Jump Pills:** ปุ่มทางลัดเลื่อนไปยัง Section ต่างๆ (`🚀 ระบบงาน`, `📣 ข่าวสารล่าสุด`, `📑 หนังสือเวียน`) ใช้พื้นหลังพาสเทลอ่อน (`sunshine/40`, `skypop/30`, `mint/30`)

#### ฝั่งขวา (5 Columns — Polaroid Building Frame)

1. **Floating Round Stamp (มุมขวาบน):** วงกลมขนาด `80px x 80px` สี `accent-sunshine`, `border-2`, เอียง `12deg` แสดงข้อความ `CALL 1545` (Hover แล้วหมุนกลับมา `0deg`)

2. **Postcard Frame:** กรอบพื้นหลัง `bg-canvas`, `p-3.5`, `rounded-[28px]`, `border-2`, `shadow-[6px_6px_0px_#18181B]`, เอียง `1deg` (Hover แล้วตั้งตรง `0deg`)

3. **Photo Area:** สัดส่วน `4:3`, `rounded-2xl`, `border-2`, มีป้าย `📍 PHITSANULOK HQ` สีขาวขอบดำลอยอยู่มุมซ้ายล่าง

4. **Caption & Staff Login Strip:** ด้านล่างภาพแสดงวันเวลาทำการ (`จันทร์ – ศุกร์ 08:30 – 16:30 น.`) คู่กับปุ่ม `เข้าสู่ระบบเจ้าหน้าที่ →` สีดำ (Hover เป็นสีแดง)

### 4.1 ระบบงานและคู่มือปฏิบัติงาน (Sticker & Toybox Launcher)

* **Section Header:**

  * ด้านซ้าย: Sticker Tag `🚀 SYSTEMS & MANUALS` (สี `sunshine` เอียง `-1deg`) + H2 + คำอธิบาย

  * ด้านขวา: **Chunky Filter Pills** (`ทั้งหมด`, `กง. การเงินฯ`, `รป. ระบบไปรษณีย์ฯ`)

    * *Active State:* พื้นหลังสี `ink-primary` ตัวหนังสือขาว

    * *Inactive State:* พื้นหลังสีประจำหน่วยงาน (`sunshine` / `skypop`) ตัวหนังสือดำ

* **Pinned Favorites Bar (Sticky Note):**

  * กล่องแนวนอนเต็มความกว้าง พื้นหลัง `#FEF08A`, `rounded-3xl`, `border-2`, `shadow-md`, `p-5`

  * ด้านซ้าย: ไอคอนดาวในกล่องขาวเอียง `-3deg` + ชื่อหัวข้อ "รายการโปรดของคุณ (Pinned)"

  * ด้านขวา: รายการปุ่มทางลัดสีขาว (`tactile-btn`) กดเปิดระบบได้ทันที

  * *Empty State:* หากยังไม่ได้ปักหมุด ให้แสดงข้อความจางๆ ว่า *"กดปุ่มดาว ☆ บนการ์ดระบบงาน เพื่อปักหมุดทางลัดไว้ตรงนี้"*

* **App Cards Grid:** `grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6`

  * **Card Anatomy:**

    * *Top Row:* ไอคอนขนาด `56px x 56px` (`rounded-2xl`, `border-2`, พื้นหลังสีตามหมวดหมู่, Hover แล้วหมุน `6deg`) | ด้านขวาเป็นสติกเกอร์ส่วนงาน (`กง.`/`รป.`) + ปุ่มดาว `★`/`☆` (`36px x 36px`)

    * *Middle:* แท็กประเภท (`WEB SYSTEM` / `MANUAL PDF` ฟอนต์ Mono) + ชื่อระบบ (H3) + คำอธิบาย 2 บรรทัด

    * *Bottom (คั่นด้วยเส้นประ `border-t-2 border-dashed`):* ชื่อเต็มส่วนงานด้านซ้าย + ปุ่ม `เปิดใช้งาน ↗` สีดำด้านขวา

### 4.2 ข่าวสารและประชาสัมพันธ์ล่าสุด (Postal Stamp Gallery)

* **Section Header:** Sticker Tag `📣 NEWS & UPDATES` (สี `postal` ตัวหนังสือขาว เอียง `1deg`) + H2 + ปุ่ม `ดูข่าวทั้งหมด →`

* **Asymmetric 12-Column Grid (`gap-6`):**

  * **Featured Story (7 Columns):**

    * ภาพปกความสูง `256px–288px` (`border-b-2 border-ink`), Hover แล้วภาพซูม `scale-105 duration-500`

    * **Stamp Badge (มุมซ้ายบนของภาพ):** `📮 รป. • ข่าวเด่น` พื้นหลัง `skypop`, ขอบดำ, เอียง `-2deg`

    * เนื้อหา: วันที่ + ส่วนงาน (Mono) -> พาดหัวขนาด `24px` -> คำโปรย 2–3 บรรทัด -> เส้นประคั่น -> ชื่อผู้โพสต์ + ลิงก์ `อ่านต่อเลย →` สีแดง

  * **Secondary News Stack (5 Columns):**

    * การ์ดแนวตั้ง 2 ใบซ้อนกัน (`flex flex-col gap-6`), สูงเท่ากันเพื่อรับกับความสูงของข่าวเด่นด้านซ้าย

    * *Visual Variety:* การ์ดใบที่ 1 ใช้พื้นหลังสีขาว (`bg-white`), การ์ดใบที่ 2 ใช้พื้นหลังสีม่วงอ่อนพาสเทล (`bg-[#F3E8FF]`) เพื่อสร้างจังหวะสีที่ไม่จำเจ

### 4.3 หนังสือเวียนและบันทึกข้อความ (Express Parcel Feed)

* **Section Header:** Sticker Tag `📑 DOCUMENTS & CIRCULARS` (สี `mint` เอียง `-1deg`) + H2 + ช่องค้นหาเอกสาร (`w-full md:w-72`, `rounded-2xl`, `border-2`, `shadow-sm`)

* **Feed Container:** เปลี่ยนจากตาราง HTML แบบเดิม เป็น **Card Stack (`space-y-4`)** โดยแต่ละเอกสารคือ 1 `tactile-card` (`rounded-3xl`, `p-5 sm:px-6`)

* **Document Row Anatomy (Flexbox):**

  1. **Date & Code Box (ซ้ายสุด, `w-36`):** กล่องสีครีม `bg-canvas`, `rounded-2xl`, `border-2` แสดงเลขที่หนังสือ (Mono Bold) ด้านบน และวันที่ด้านล่าง

  2. **Content & Status (ตรงกลาง):**

     * *Badge Row:* แสดงระดับความเร่งด่วน + ประเภทเอกสาร + ส่วนงาน + จำนวนไฟล์แนบ (`📎 1 ไฟล์แนบ` / `🔗 1 ลิงก์แนบ`)

     * **Urgency Visual Hierarchy:**

       * `ด่วนที่สุด`: สติกเกอร์สี `brand-postal` ตัวหนังสือขาว ขอบดำ `shadow-xs` เอียง `-2deg` พร้อมไอคอน `⚡ ด่วนที่สุด!`

       * `ด่วนมาก`: สติกเกอร์สีส้มสด (`#FB923C`) ตัวหนังสือดำ ขอบดำ

       * `ด่วน`: สติกเกอร์สีเหลือง (`#FFD43B`) ตัวหนังสือดำ ขอบดำ

     * *Document Title:* ชื่อเรื่องขนาด `16px–18px` Font `Prompt` Bold

  3. **Action Button (ขวาสุด):** ปุ่ม `เปิดดูเอกสาร ↗` (Default พื้นขาวขอบดำ / Hover เป็นพื้นดำหรือแดงสำหรับเอกสารด่วน)

### 4.4 Footer (Playful Air Mail Card Footer)

* **Container:** การ์ดสีดำชาร์โคล (`bg-[#18181B]`) ขนาดใหญ่ `rounded-[36px]`, `border-2 border-ink`, เงาสีแดงสด `shadow-[6px_6px_0px_#FF3B30]`

* **Top Edge:** คาดด้วยแถบ `.airmail-stripe` (`h-3`)

* **Content Grid (12 Columns, `p-8 sm:p-12`):**

  * **Col 1–5 (Brand):** สติกเกอร์ `📮 THAILAND POST • REGION 6` + ชื่อหน่วยงาน + คำอธิบาย + ปุ่ม `📞 Contact Center 1545` สีเหลือง `accent-sunshine` ตัวหนังสือดำ (`tactile-btn`)

  * **Col 6–8 (Quick Links):** หัวข้อสี `sunshine` + ลิงก์พร้อม Emoji นำหน้า

  * **Col 9–12 (Contact):** หัวข้อสี `skypop` + ที่อยู่และเวลาทำการ

* **Bottom Bar (`border-t border-white/15 pt-6`):** ลิขสิทธิ์ด้านซ้าย + ปุ่ม `↑ กลับขึ้นด้านบน` ทรง Pill ด้านขวา

## 5. Responsive Behavior Guidelines

| Breakpoint | Grid & Layout Adaptation | 
| ----- | ----- | 
| **Mobile (`< 640px`)** | • Hero ยุบเป็น 1 คอลัมน์ (Typography อยู่บน, Polaroid อยู่ล่าง) ซ่อนสติกเกอร์วงกลม `1545` เพื่อไม่ให้บังภาพ | 

• ปุ่มค้นหาขยายเต็มความกว้าง (`w-full`)

• Document Row ปรับกล่องเลขที่หนังสือเป็นแนวนอนด้านบนชื่อเรื่อง และปุ่ม `เปิดดูเอกสาร` ชิดขวา |
| **Tablet (`640px – 1023px`)** | • App Cards แสดงผลแบบ 2 คอลัมน์ (`sm:grid-cols-2`)

• ข่าวสารยังคงเรียงแนวตั้ง (Featured ด้านบน, Secondary 2 ใบเรียงคู่กันด้านล่าง) |
| **Desktop (`>= 1024px`)** | • แสดงผลเต็มรูปแบบ 12-Column Asymmetric Grid ทั้งใน Hero (7/5) และ News (7/5)

• App Cards แสดงผลแบบ 3 คอลัมน์ (`lg:grid-cols-3`) |

## 6. Accessibility (a11y) & Polish Checklist

1. **Color Contrast:** ข้อความหลัก (`#18181B`) บนพื้นหลังครีม (`#FAF8F5`), ขาว (`#FFFFFF`), เหลือง (`#FFD43B`), ฟ้า (`#38BDF8`) และมิ้นต์ (`#34D399`) ผ่านเกณฑ์ **WCAG AA/AAA** ทั้งหมด

2. **Keyboard Focus State:** ทุกปุ่มและลิงก์ต้องมี `focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#FF3B30]/40` เพื่อรองรับการใช้งานผ่านคีย์บอร์ด

3. **Reduced Motion:** รองรับผู้ใช้ที่ปิดแอนิเมชันในระบบปฏิบัติการ:

   ```
   @media (prefers-reduced-motion: reduce) {
     .tactile-card, .tactile-btn, * {
       transition: none !important;
       animation: none !important;
     }
   }
   
   ```

## 7. Developer Handoff: Tailwind Config Snippet

สามารถนำค่าด้านล่างไปวางใน `tailwind.config.js` เพื่อเริ่มพัฒนาได้ทันที:

```
// tailwind.config.js
module.exports = {
  theme: {
    extend: {
      fontFamily: {
        display: ['"Prompt"', 'sans-serif'],
        sans: ['"IBM Plex Sans Thai"', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
      },
      colors: {
        cream: '#FAF8F5',
        ink: '#18181B',
        postal: '#FF3B30',
        sunshine: '#FFD43B',
        skypop: '#38BDF8',
        mint: '#34D399',
        lilac: '#C084FC',
      },
      boxShadow: {
        'tactile-xs': '2px 2px 0px #18181B',
        'tactile-sm': '3px 3px 0px #18181B',
        'tactile-md': '4px 4px 0px #18181B',
        'tactile-lg': '7px 7px 0px #18181B',
        'tactile-xl': '8px 8px 0px #18181B',
        'tactile-red': '6px 6px 0px #FF3B30',
      },
      transitionTimingFunction: {
        'bouncy': 'cubic-bezier(0.34, 1.56, 0.64, 1)',
      },
    },
  },
}

```