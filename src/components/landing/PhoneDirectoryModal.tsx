"use client";

import React, { useState } from "react";
import { Phone, PhoneCall, Building2, Search, X, MapPin } from "lucide-react";

interface PhoneDirectoryModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const DEPARTMENTS = [
  { code: "รป.", name: "ฝ่ายปฏิบัติการ", ext: "101, 102", direct: "055-258-001" },
  { code: "ทข.", name: "ฝ่ายเทคโนโลยีสารสนเทศและการสื่อสาร", ext: "201, 202", direct: "055-258-002" },
  { code: "ตล.", name: "ฝ่ายตลาดและการขาย", ext: "301, 302", direct: "055-258-003" },
  { code: "อบ.", name: "ฝ่ายอำนวยการและบริการ", ext: "401, 402", direct: "055-258-004" },
  { code: "บค.", name: "ฝ่ายบริหารทรัพยากรบุคคล", ext: "501, 502", direct: "055-258-001" },
  { code: "ทพ.", name: "ฝ่ายทรัพย์สินและพัสดุ", ext: "601, 602", direct: "055-258-002" },
  { code: "กง.", name: "ฝ่ายการเงินและการบัญชี", ext: "701, 702", direct: "055-258-003" },
];

const LOCAL_POS = [
  { province: "พิษณุโลก", name: "ปณ.พิษณุโลก (สำนักงานใหญ่เขต 6)", postcode: "65000", phone: "055-258-001" },
  { province: "นครสวรรค์", name: "ปณ.นครสวรรค์", postcode: "60000", phone: "056-221-001" },
  { province: "ตาก", name: "ปณ.แม่สอด", postcode: "63110", phone: "055-531-100" },
  { province: "ตาก", name: "ปณ.ตาก", postcode: "63000", phone: "055-511-001" },
  { province: "กำแพงเพชร", name: "ปณ.กำแพงเพชร", postcode: "62000", phone: "055-711-001" },
  { province: "พิจิตร", name: "ปณ.พิจิตร", postcode: "66000", phone: "056-611-001" },
  { province: "สุโขทัย", name: "ปณ.สุโขทัย", postcode: "64000", phone: "055-611-001" },
  { province: "อุตรดิตถ์", name: "ปณ.อุตรดิตถ์", postcode: "53000", phone: "055-411-001" },
  { province: "เพชรบูรณ์", name: "ปณ.เพชรบูรณ์", postcode: "67000", phone: "056-711-001" },
  { province: "อุทัยธานี", name: "ปณ.อุทัยธานี", postcode: "61000", phone: "056-511-001" },
];

export default function PhoneDirectoryModal({
  isOpen,
  onClose,
}: PhoneDirectoryModalProps) {
  const [filter, setFilter] = useState("");
  const [tab, setTab] = useState<"depts" | "pos">("depts");

  if (!isOpen) return null;

  const normalizedFilter = filter.trim().toLowerCase();

  const filteredDepts = DEPARTMENTS.filter(
    (d) =>
      d.name.toLowerCase().includes(normalizedFilter) ||
      d.code.toLowerCase().includes(normalizedFilter) ||
      d.ext.includes(normalizedFilter)
  );

  const filteredPos = LOCAL_POS.filter(
    (p) =>
      p.name.toLowerCase().includes(normalizedFilter) ||
      p.province.toLowerCase().includes(normalizedFilter) ||
      p.postcode.includes(normalizedFilter) ||
      p.phone.includes(normalizedFilter)
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs animate-in fade-in duration-200">
      <div
        className="relative w-full max-w-2xl max-h-[85vh] bg-white rounded-2xl shadow-2xl border border-[#dddddd] flex flex-col overflow-hidden text-[#222222]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-5 border-b border-[#ebebeb] flex items-center justify-between bg-white shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-[#da291c]/10 text-[#da291c] flex items-center justify-center">
              <PhoneCall size={20} strokeWidth={2.2} />
            </div>
            <div>
              <h2 className="text-lg font-bold text-[#222222] leading-tight">
                หมายเลขโทรศัพท์ ปข.6
              </h2>
              <p className="text-xs text-[#6a6a6a]">
                สมุดโทรศัพท์สายตรงและเบอร์ต่อภายใน สำนักงานไปรษณีย์เขต 6
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full hover:bg-[#f7f7f7] flex items-center justify-center text-[#6a6a6a] hover:text-[#222222] transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        {/* Search Bar & Hotlines Banner */}
        <div className="p-6 pb-3 space-y-4 shrink-0 bg-[#fafafa]/60 border-b border-[#ebebeb]">
          {/* Quick Hotline Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <a
              href="tel:1545"
              className="flex items-center gap-3 p-3 bg-white rounded-xl border border-[#dddddd] hover:border-[#da291c] transition-all group"
            >
              <div className="w-9 h-9 rounded-lg bg-[#da291c] text-white flex items-center justify-center shrink-0">
                <Phone size={16} />
              </div>
              <div className="text-left">
                <div className="text-[11px] font-semibold text-[#6a6a6a] uppercase">
                  สายด่วนไปรษณีย์ไทย
                </div>
                <div className="text-base font-bold text-[#da291c]">THP 1545</div>
              </div>
            </a>

            <a
              href="tel:055258001"
              className="flex items-center gap-3 p-3 bg-white rounded-xl border border-[#dddddd] hover:border-[#da291c] transition-all group"
            >
              <div className="w-9 h-9 rounded-lg bg-[#222222] text-white flex items-center justify-center shrink-0">
                <Building2 size={16} />
              </div>
              <div className="text-left">
                <div className="text-[11px] font-semibold text-[#6a6a6a] uppercase">
                  เบอร์กลาง ปข.6 พิษณุโลก
                </div>
                <div className="text-base font-bold text-[#222222]">
                  055-258-001 ถึง 4
                </div>
              </div>
            </a>
          </div>

          {/* Search Input */}
          <div className="relative">
            <Search
              size={16}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#6a6a6a]"
            />
            <input
              type="text"
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              placeholder="ค้นหาฝ่ายงาน, เบอร์ต่อ, หรือจังหวัดในเขต 6..."
              className="w-full pl-10 pr-4 py-2 text-sm bg-white border border-[#dddddd] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#da291c]/20 focus:border-[#da291c] text-[#222222]"
            />
          </div>

          {/* Category Tabs */}
          <div className="flex gap-2">
            <button
              onClick={() => setTab("depts")}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
                tab === "depts"
                  ? "bg-[#222222] text-white"
                  : "bg-white text-[#6a6a6a] border border-[#dddddd] hover:text-[#222222]"
              }`}
            >
              7 ฝ่ายงานหลัก ปข.6 ({filteredDepts.length})
            </button>
            <button
              onClick={() => setTab("pos")}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
                tab === "pos"
                  ? "bg-[#222222] text-white"
                  : "bg-white text-[#6a6a6a] border border-[#dddddd] hover:text-[#222222]"
              }`}
            >
              ที่ทำการไปรษณีย์ 9 จังหวัด ({filteredPos.length})
            </button>
          </div>
        </div>

        {/* Directory List Body */}
        <div className="p-6 overflow-y-auto space-y-2 flex-1">
          {tab === "depts" ? (
            filteredDepts.length > 0 ? (
              filteredDepts.map((d) => (
                <div
                  key={d.code}
                  className="flex items-center justify-between p-3 rounded-xl border border-[#ebebeb] hover:border-[#c1c1c1] bg-white transition-all"
                >
                  <div className="flex items-center gap-3">
                    <span className="w-8 h-8 rounded-lg bg-[#f7f7f7] font-bold text-xs flex items-center justify-center text-[#222222] border border-[#dddddd]">
                      {d.code}
                    </span>
                    <div>
                      <h4 className="text-sm font-semibold text-[#222222]">
                        {d.name}
                      </h4>
                      <p className="text-xs text-[#6a6a6a]">
                        สายตรง: {d.direct}
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-[11px] text-[#6a6a6a]">เบอร์ต่อ</div>
                    <div className="text-sm font-bold text-[#da291c]">{d.ext}</div>
                  </div>
                </div>
              ))
            ) : (
              <div className="py-8 text-center text-sm text-[#6a6a6a]">
                ไม่พบข้อมูลฝ่ายงานที่ค้นหา
              </div>
            )
          ) : filteredPos.length > 0 ? (
            filteredPos.map((p) => (
              <div
                key={p.name}
                className="flex items-center justify-between p-3 rounded-xl border border-[#ebebeb] hover:border-[#c1c1c1] bg-white transition-all"
              >
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-[#da291c]/10 text-[#da291c] flex items-center justify-center shrink-0">
                    <MapPin size={16} />
                  </div>
                  <div>
                    <h4 className="text-sm font-semibold text-[#222222]">
                      {p.name}
                    </h4>
                    <p className="text-xs text-[#6a6a6a]">
                      จังหวัด {p.province} ({p.postcode})
                    </p>
                  </div>
                </div>
                <a
                  href={`tel:${p.phone.replace(/-/g, "")}`}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#f7f7f7] hover:bg-[#ebebeb] text-xs font-semibold text-[#da291c] border border-[#dddddd]"
                >
                  <Phone size={12} />
                  <span>{p.phone}</span>
                </a>
              </div>
            ))
          ) : (
            <div className="py-8 text-center text-sm text-[#6a6a6a]">
              ไม่พบที่ทำการไปรษณีย์ที่ค้นหา
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3 border-t border-[#ebebeb] bg-[#fafafa] flex items-center justify-between text-xs text-[#6a6a6a] shrink-0">
          <span>เวลาทำการ จันทร์ - ศุกร์ 08:30 - 16:30 น.</span>
          <button
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg bg-white border border-[#dddddd] font-medium text-[#222222] hover:bg-[#f2f2f2]"
          >
            ปิดหน้าต่าง
          </button>
        </div>
      </div>
    </div>
  );
}

