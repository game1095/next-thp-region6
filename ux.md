# User Experience (UX) Architecture & Guidelines

**Project:** THP Region 6 Hub (สำนักงานไปรษณีย์เขต 6)  
**Standard:** Enterprise SaaS / Notion-grade Ergonomics & Human-Centered Design

---

## 1. Core UX Philosophy & Principles

### 1.1 "Document First, Administrative Chrome Second"

- เจ้าหน้าที่และนายไปรษณีย์ใช้เวลาส่วนใหญ่กับการอ่านหัวข้อหนังสือราชการ ตรวจสอบคำสั่ง และดาวน์โหลดเอกสารแนบ
- ลดทอน visual noise รอบข้าง (เช่น เส้นแบ่งตารางที่หนาเกินไป, สีเตือนที่ฉูดฉาดเกินเหตุ) ให้ความสนใจตกไปอยู่ที่ **ชื่อเรื่อง**, **ความเร่งด่วน**, และ **สถานะการรับทราบ**

### 1.2 "Zero-Anxiety Confirmation" (SweetAlert2 & Destructive UX)

- ห้ามใช้ `window.confirm()` หรือ dialog ทั่วไปของเบราว์เซอร์
- การลบ (Soft Delete) ต้องมี **Two-step Cognitive Barrier**:
  - แสดง Modal พร้อม icon สีแดงนุ่ม (`rose-500` บนพื้น `rose-50`)
  - แสดงข้อความระบุชื่อเอกสารชัดเจน เช่น _"คุณแน่ใจหรือไม่ที่จะลบเอกสาร 'คำสั่ง ปข.6 (รป.) 12/2569'?"_
  - ปุ่มยืนยันระบุคำว่า **"ลบเอกสาร"** แทนคำว่า "ตกลง" เพื่อป้องกันความผิดพลาดจากการกดซ้ำโดยไม่ตั้งใจ
  - เมื่อลบเสร็จ ต้องแสดง Toast Feedback ภายใน 2.5 วินาที พร้อมปุ่ม **Undo (กู้คืน)** หากเป็นไปได้

### 1.3 "Click-Economy" (กฎ 2 คลิกถึงเอกสาร)

- เจ้าหน้าที่ต้องเข้าถึงตัวไฟล์ PDF หรือรายละเอียดคำสั่งได้ภายในไม่เกิน **2 คลิก** จากหน้าแรก:
  - _คลิกที่ 1:_ คลิกที่แถวของตารางหรือไอคอน `Eye`
  - _คลิกที่ 2:_ คลิกเปิดดู PDF Viewer ทันทีโดยไม่ต้องโหลดลงเครื่อง

---

## 2. User Persona Journeys & Workflow

```
[ผู้ใช้ระดับ ปณ. ปลายทาง]
  └─ เข้าสู่ระบบ
      └─ เห็นการแจ้งเตือน "เอกสารรอรับทราบ (Pending)" เด่นชัดที่สุด
          └─ กดอ่านคำสั่งย่อใน Drawer/Modal
              └─ กดปุ่ม "รับทราบคำสั่ง" (One-Click Ack with Timestamp)
                  └─ ระบบเปลี่ยนสถานะเป็นไอคอน Check สีเขียวทันที (Optimistic UI)

[เจ้าหน้าที่ส่วนงาน ปข.6 (รป., ทข. ฯลฯ)]
  └─ สร้างบันทึกข้อความ (Drawer/Modal)
      └─ Auto-fill แผนกและเบอร์โทรติดต่อจากโปรไฟล์ผู้ใช้
          └─ Drag & Drop ไฟล์ PDF (แสดงเปอร์เซ็นต์การอัปโหลดและขนาดไฟล์)
              └─ เลือก ปณ. ปลายทาง (มีปุ่ม "เลือกทั้งหมดในเขต 6" และ "เลือกตามจังหวัด")
                  └─ บันทึกเป็น Publish ทันที หรือ Save Draft

[ผู้บริหาร / Admin]
  └─ เข้า Command Center Dashboard
      └─ ตรวจสอบสรุป SLA การรับทราบคำสั่ง (เช่น ผ่านไป 24 ชม. ปณ. ใดค้างรับทราบ)
          └─ Export รายงานเป็น Excel หรือ PDF ได้ใน 1 คลิก
```

---

## 3. Interaction & Pattern Standards

### 3.1 ตารางข้อมูลอัจฉริยะ (Data Table Ergonomics)

- **Row-Click Behavior:** การคลิกที่ตัวแถว (ยกเว้นบริเวณปุ่ม Action) จะเปิด **Slide-over Panel (Drawer)** หรือ **Quick-view Modal** เพื่อดูเนื้อหาทันที ไม่โหลดเปลี่ยนหน้าให้เสียบริบทเดิม
- **Hover State:** แถวของตารางจะแสดงสีพื้นหลัง `surface-hover` (`#f8fafc`) พร้อมขยับไอคอน Action ให้ชัดเจนขึ้นเล็กน้อย (`translate-x-0.5`)
- **Bulk Actions:** หากมีเอกสารหลายฉบับ ให้มี Checkbox หัวตารางเพื่อเลือก "รับทราบทั้งหมด" หรือ "ดาวน์โหลดเป็นไฟล์ Zip"

### 3.2 ระบบตัวกรองและค้นหา (Filters & Omni-Search)

- **Instant Filter (Debounced 300ms):** ช่องค้นหาพิมพ์แล้วกรองข้อมูลทันทีโดยไม่ต้องกดปุ่ม Enter
- **Command Palette (`Ctrl + K` / `Cmd + K`):**
  - ลอยขึ้นมาตรงกลางหน้าจอพร้อม Backdrop Blur
  - แบ่งหมวดชัดเจน: `เอกสารล่าสุด`, `คู่มือและระบบงาน (SOP)`, `เมนูลัด`
  - รองรับการใช้ลูกศรขึ้น-ลง และกด `Enter` เพื่อเปิดทันที

### 3.3 Form Experience & Smart Defaults

- **Field Autofill:** ฟิลด์ _วันที่_ ตั้งค่าเป็นวันที่ปัจจุบันอัตโนมัติ, ฟิลด์ _ผู้สร้าง_ และ _เบอร์โทร_ ดึงจาก Session ผู้ใช้เพื่อลดการพิมพ์ซ้ำ
- **Validation UX:** ไม่แสดงข้อความ Error สีแดงจนกว่าผู้ใช้จะกด Submit หรือ Blur ออกจากช่องที่กรอกผิด (Prevent Early Shaming)
- **Floating Labels vs Compact Labels:** ใช้ Compact Labels วางอยู่เหนือ Input เสมอ เพื่อให้อ่านง่ายในฟอร์มราชการที่มีช่องข้อมูลเยอะ

---

## 4. Feedback, States & Error Handling

| State              | UX Representation                     | Component / Treatment                                                                                      |
| ------------------ | ------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| **Loading**        | Skeleton Shimmer แทน Spinner หมุนติ้ว | ให้โครงสร้างตารางและ Card ปรากฏเป็นแถบสีเทาค่อยๆ วูบไหว                                                    |
| **Empty State**    | ไม่ปล่อยให้ตารางว่างเปล่า             | แสดงภาพประกอบลายเส้น + ข้อความ _"ไม่พบเอกสารในส่วนงานนี้"_ พร้อมปุ่ม Clear Filter                          |
| **Optimistic Ack** | ทันทีที่กด "รับทราบ"                  | ปุ่มจะเปลี่ยนเป็นเครื่องหมายถูกสีเขียวทันทีโดยไม่ต้องรอ API Response (หาก Error ค่อย Revert และแจ้ง Toast) |
| **Save Success**   | Toast Notification                    | มุมขวาบน มี Progress bar นับถอยหลัง 3 วินาที                                                               |

---

## 5. Accessibility (a11y) & Keyboard Navigation

1. **Tab Navigation:** สามารถกด `Tab` เพื่อเลื่อนปุ่มและ Dropdown ได้ตามลำดับ และกด `Space`/`Enter` เพื่อเลือก
2. **Escape Key (`Esc`):** ใช้ปิด Modal, Drawer, และ Command Palette ได้เสมอ
3. **Contrast Compliance:** สีตัวหนังสือทุกตัวต้องผ่านเกณฑ์ WCAG AA (Contrast ratio อย่างน้อย 4.5:1 กับพื้นหลัง)
4. **Color Independence:** ห้ามสื่อความหมายด้วยสีเพียงอย่างเดียว ต้องมี Text หรือ Icon กำกับเสมอ (เช่น ป้าย "ด่วนที่สุด" ต้องมีทั้งตัวหนังสือและกรอบสีแดง ไม่ใช่มีแค่จุดสีแดง)

---
