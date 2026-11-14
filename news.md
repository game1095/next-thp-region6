# UI/UX Redesign Specification: Section ข่าวประชาสัมพันธ์ (ปข.6)

## 1. Design Concept & Direction
- **Theme:** Modern Corporate Editorial (สะอาด ทันสมัย น่าเชื่อถือ และดึงดูดสายตาด้วยภาพ)
- **Color Palette:**
  - **Primary Accent:** Thailand Post Red (`#ED1C24` / `red-600`) ใช้เฉพาะจุดเน้นสำคัญ (Active Tab, Featured Badge, Hover State)
  - **Surface & Background:** พื้นหลัง Section ใช้สีเทาอมฟ้าอ่อนมาก (`bg-slate-50/70`) เพื่อให้ตัวการ์ดสีขาว (`bg-white`) ลอยเด่นขึ้นมาอย่างมีมิติโดยไม่ต้องใช้เส้นขอบหนา
  - **Department Semantic Colors:**
    - `กง.` (ส่วนการเงินและบัญชี): Amber (`bg-amber-50 text-amber-700 border-amber-200/60`)
    - `รป.` (ส่วนระบบไปรษณีย์และสารสนเทศ): Sky/Blue (`bg-sky-50 text-sky-700 border-sky-200/60`)
    - ส่วนงานอื่นๆ: กำหนดคู่สี Pastel Soft + Text เข้มในโทนเดียวกัน

---

## 2. การแก้ปัญหาหลักจากเวอร์ชันเดิม (Core Improvements)

### 2.1 Smart Image Container (แก้ปัญหาแถบดำข้างรูปแนวตั้ง)
- **ห้ามใช้พื้นหลังสีเทาเข้มทึบ (`bg-neutral-800`) ด้านข้างรูปแนวตั้งเด็ดขาด**
- **แนวทางแก้ไข (เลือกใช้ตามความเหมาะสมของรูป):**
  1. **Standard Cover Crop:** ใช้ `aspect-[16/10]` ร่วมกับ `object-cover object-center` เพื่อให้รูปเต็มกรอบเสมอ
  2. **Ambient Blurred Backdrop (สำหรับรูปแนวตั้งหรือภาพ инโฟกราฟิกที่ห้ามโดนตัดขอบ):**
     - Layer ล่าง: ใช้รูปเดียวกันขยายเต็มกรอบ `absolute inset-0 w-full h-full object-cover blur-xl scale-110 opacity-50` พร้อมทับด้วย `bg-slate-900/10`
     - Layer บน: แสดงรูปจริง `relative z-10 h-full w-full object-contain drop-shadow-md`
- **Photo Album Badge (`🖼 18`):**
  - ปรับเป็น Glassmorphism Pill มุมขวาบนของรูป: `bg-black/50 backdrop-blur-md text-white text-xs font-medium px-2.5 py-1 rounded-full flex items-center gap-1.5`

### 2.2 ปรับโครงสร้าง Grid ใหม่ (2-Column Editorial Bento)
เปลี่ยนจากการ์ด 3 รูปแบบที่กระจัดกระจาย ให้เหลือเพียง **2 รูปแบบที่สมดุลกัน** ในสัดส่วน `lg:grid-cols-12 gap-6`:

1. **ฝั่งซ้าย (`lg:col-span-7`) — Featured Story Card (ข่าวไฮไลต์ล่าสุด 1 ข่าว):**
   - ใช้ดีไซน์แบบ **Hero Image Overlay** หรือ **Large Editorial Card** ที่กินพื้นที่เต็มความสูงของฝั่งซ้าย (`h-full flex flex-col`)
   - รูปภาพด้านบนมีสัดส่วน `aspect-[16/9]` พร้อมป้าย `● ข่าวล่าสุด` แบบ Glassmorphism (`bg-white/90 backdrop-blur-md text-red-600 font-semibold shadow-sm`)
   - เนื้อหาด้านล่างจัดวางอย่างโปร่งสบาย:
     - แถว Metadata: `[Badge ชื่อเต็มส่วนงาน]` + `วันที่ประกาศ` + `จำนวนรูปภาพ (ถ้ามี)`
     - หัวข้อข่าว (Title): `text-xl md:text-2xl font-bold text-slate-900 group-hover:text-red-600 transition-colors line-clamp-2`
     - เนื้อหาย่อ (Excerpt): `text-slate-600 text-sm md:text-base line-clamp-2 mt-2`
   - **ตัดคำว่า "คลิกเพื่ออ่านเนื้อหาและดูอัลบั้มรูปภาพประกอบ" ออกทั้งหมด** เพื่อลดความรก

2. **ฝั่งขวา (`lg:col-span-5`) — Stacked Horizontal Feed (ข่าวรอง 3 ข่าวเรียงซ้อนแนวตั้ง):**
   - เปลี่ยนจากการ์ดขวาบน 1 ใบ + ขวาล่าง 2 ใบ มาเป็น **การ์ดแนวนอน (Horizontal Compact Card) 3 ใบเรียงซ้อนกัน (`flex flex-col gap-4 justify-between h-full`)**
   - ข้อดี:
     - ทุกการ์ดในฝั่งขวามีโครงสร้างเหมือนกัน 100% กวาดสายตาอ่านง่ายเป็นระเบียบ
     - รูป Thumbnail ด้านซ้ายของการ์ดย่อยใช้สัดส่วนจัตุรัส (`w-28 h-28 sm:w-32 sm:h-32 shrink-0 rounded-xl overflow-hidden`) ทำให้แม้จะอัปโหลดรูปแนวตั้งหรือแนวนอนก็ดูสวยงามและไม่เสียพื้นที่
     - ด้านขวาของ Thumbnail แสดง: `Badge ย่อ (เช่น กง., รป.) + วันที่`, `หัวข้อข่าว (line-clamp-2 font-semibold)`, และ `เนื้อหาย่อ 1 บรรทัด (line-clamp-1 text-xs text-slate-500)`

---

## 3. Header & Filter Bar Specification

### 3.1 Section Header (ซ้าย)
- **Eyebrow Badge:** `inline-flex items-center gap-2 px-3 py-1 rounded-full bg-red-50 border border-red-100 text-red-600 text-xs font-semibold mb-3` (ใส่เอฟเฟกต์จุดสีแดงกระพริบเบาๆ `animate-pulse` ที่จุดหน้าข้อความ `อัปเดตข่าวสารล่าสุด • ปข.6`)
- **Main Title:** แถบสีแดงด้านซ้ายปรับให้มีมิติขึ้น (`w-1.5 h-7 bg-gradient-to-b from-red-500 to-red-700 rounded-full`) คู่กับคำว่า `ข่าวประชาสัมพันธ์` (`text-2xl md:text-3xl font-extrabold tracking-tight text-slate-900`)
- **Subtitle:** `text-sm text-slate-500 mt-1`

### 3.2 Filter Pill Tabs (ขวา)
- Container: `inline-flex flex-wrap items-center gap-1.5 p-1.5 bg-slate-100/90 border border-slate-200/70 rounded-2xl`
- **Active Tab:** `bg-red-600 text-white shadow-sm shadow-red-600/20 rounded-xl px-4 py-2 text-sm font-medium transition-all` (ตัวเลขจำนวนข่าวอยู่ในวงกลม `bg-white/20 text-white px-2 py-0.5 rounded-full text-xs`)
- **Inactive Tab:** `text-slate-600 hover:text-slate-900 hover:bg-white/60 rounded-xl px-3.5 py-2 text-sm font-medium transition-all` พร้อมจุดสีประจำส่วนงาน (`w-2 h-2 rounded-full`) และตัวเลขจำนวนข่าว (`bg-slate-200/70 text-slate-600 px-1.5 py-0.5 rounded-md text-xs`)

---

## 4. Micro-Interactions & Card States (แทนปุ่ม Footer แบบเดิม)
- **Clickable Whole Card:** ทำให้ทั้งการ์ดคลิกได้ (`group cursor-pointer`)
- **Hover Animation:**
  - ตัวการ์ด: `bg-white rounded-2xl border border-slate-200/80 shadow-sm hover:shadow-xl hover:shadow-slate-900/5 hover:border-red-200 hover:-translate-y-0.5 transition-all duration-300`
  - รูปภาพภายใน: ซูมเข้าอย่างนุ่มนวล `group-hover:scale-105 transition-transform duration-500 ease-out`
  - ปุ่มลูกศร (`↗`): แสดงเฉพาะในการ์ดใหญ่ด้านซ้าย และเปลี่ยนสีพื้นหลังจาก `bg-slate-100 text-slate-500` เป็น `group-hover:bg-red-600 group-hover:text-white group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all` ส่วนการ์ดย่อยด้านขวาไม่ต้องมีแถบ Footer แยกด้านล่าง เพื่อประหยัดพื้นที่แนวตั้ง

---

## 5. Bottom CTA Button
- จัดวางกึ่งกลางด้านล่าง (`mt-10 flex justify-center`)
- ดีไซน์ปุ่ม: `group inline-flex items-center gap-3 px-6 py-3 rounded-full bg-white border border-slate-200 shadow-sm hover:border-red-200 hover:bg-red-50/40 text-slate-700 hover:text-red-600 font-semibold text-sm transition-all duration-200`
- ไอคอนลูกศรขวาขยับเมื่อชี้เมาส์: `group-hover:translate-x-1 transition-transform`