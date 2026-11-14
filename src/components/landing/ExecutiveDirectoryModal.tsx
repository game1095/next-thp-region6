"use client";

import React from "react";
import { Users, Phone, X, Award } from "lucide-react";

interface ExecutiveDirectoryModalProps {
  isOpen: boolean;
  onClose: () => void;
}

interface Executive {
  name: string;
  position: string;
  department: string;
  tier: "lead" | "assistant" | "head";
  deptCode?: string;
  phone?: string;
  email?: string;
}

const EXECUTIVES: Executive[] = [
  {
    name: "นายพิษณุ พลเขต",
    position: "ผู้จัดการฝ่ายบริหารงานไปรษณีย์เขต 6",
    department: "ฝ่ายบริหารงานไปรษณีย์เขต 6",
    tier: "lead",
    phone: "055-258-001 ต่อ 100",
    email: "region6.mgr@thailandpost.com",
  },
  {
    name: "นายสมหมาย มุ่งมั่น",
    position: "ผู้ช่วยผู้จัดการฝ่ายบริหารงานไปรษณีย์เขต 6 (ด้านปฏิบัติการ)",
    department: "สายงานปฏิบัติการและเครือข่าย",
    tier: "assistant",
    phone: "055-258-001 ต่อ 101",
    email: "sommai.m@thailandpost.com",
  },
  {
    name: "นางสาวกานดา สุวรรณรัตน์",
    position: "ผู้ช่วยผู้จัดการฝ่ายบริหารงานไปรษณีย์เขต 6 (ด้านบริหาร)",
    department: "สายงานบริหารและสนับสนุน",
    tier: "assistant",
    phone: "055-258-001 ต่อ 102",
    email: "kanda.s@thailandpost.com",
  },
  {
    name: "นายชูเกียรติ สิทธิพรหม",
    position: "หัวหน้าฝ่ายปฏิบัติการ (รป.)",
    department: "ฝ่ายปฏิบัติการ",
    tier: "head",
    deptCode: "รป.",
    phone: "055-258-001 ต่อ 103",
    email: "rp.reg6@thailandpost.com",
  },
  {
    name: "นายอนุสรณ์ เทคโนโลยี",
    position: "หัวหน้าฝ่ายเทคโนโลยีสารสนเทศและการสื่อสาร (ทข.)",
    department: "ฝ่ายเทคโนโลยีสารสนเทศและการสื่อสาร",
    tier: "head",
    deptCode: "ทข.",
    phone: "055-258-002 ต่อ 201",
    email: "tk.reg6@thailandpost.com",
  },
  {
    name: "นางสาวพิมพร การตลาด",
    position: "หัวหน้าฝ่ายตลาดและการขาย (ตล.)",
    department: "ฝ่ายตลาดและการขาย",
    tier: "head",
    deptCode: "ตล.",
    phone: "055-258-003 ต่อ 301",
    email: "tl.reg6@thailandpost.com",
  },
  {
    name: "นายวีระ อำนวยการ",
    position: "หัวหน้าฝ่ายอำนวยการและบริการ (อบ.)",
    department: "ฝ่ายอำนวยการและบริการ",
    tier: "head",
    deptCode: "อบ.",
    phone: "055-258-004 ต่อ 401",
    email: "ob.reg6@thailandpost.com",
  },
  {
    name: "นางรัตนา บุคลากร",
    position: "หัวหน้าฝ่ายบริหารทรัพยากรบุคคล (บค.)",
    department: "ฝ่ายบริหารทรัพยากรบุคคล",
    tier: "head",
    deptCode: "บค.",
    phone: "055-258-001 ต่อ 501",
    email: "bk.reg6@thailandpost.com",
  },
  {
    name: "นายธนพล พัสดุภัณฑ์",
    position: "หัวหน้าฝ่ายทรัพย์สินและพัสดุ (ทพ.)",
    department: "ฝ่ายทรัพย์สินและพัสดุ",
    tier: "head",
    deptCode: "ทพ.",
    phone: "055-258-002 ต่อ 601",
    email: "tp.reg6@thailandpost.com",
  },
  {
    name: "นางสาววรรณา การเงิน",
    position: "หัวหน้าฝ่ายการเงินและการบัญชี (กง.)",
    department: "ฝ่ายการเงินและการบัญชี",
    tier: "head",
    deptCode: "กง.",
    phone: "055-258-003 ต่อ 701",
    email: "kg.reg6@thailandpost.com",
  },
];

export default function ExecutiveDirectoryModal({
  isOpen,
  onClose,
}: ExecutiveDirectoryModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs animate-in fade-in duration-200">
      <div
        className="relative w-full max-w-3xl max-h-[85vh] bg-white rounded-2xl shadow-2xl border border-[#dddddd] flex flex-col overflow-hidden text-[#222222]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-5 border-b border-[#ebebeb] flex items-center justify-between bg-white shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-[#da291c]/10 text-[#da291c] flex items-center justify-center">
              <Users size={20} strokeWidth={2.2} />
            </div>
            <div>
              <h2 className="text-lg font-bold text-[#222222] leading-tight">
                ทำเนียบผู้บริหาร ปข.6
              </h2>
              <p className="text-xs text-[#6a6a6a]">
                ทำเนียบคณะผู้บริหารและหัวหน้าฝ่ายงาน สำนักงานไปรษณีย์เขต 6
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

        {/* Content List */}
        <div className="p-6 overflow-y-auto space-y-4 flex-1 bg-[#fafafa]/50">
          {/* Top Leader Showcase Card */}
          <div className="p-5 rounded-2xl bg-white border border-[#dddddd] shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-2xl bg-[#da291c] text-white flex items-center justify-center font-bold text-xl shadow-xs shrink-0">
                <span>ปข.6</span>
              </div>
              <div>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#da291c]/10 text-[#da291c] text-[11px] font-bold uppercase mb-1">
                  <Award size={12} />
                  <span>ผู้นำองค์กร</span>
                </span>
                <h3 className="text-base sm:text-lg font-bold text-[#222222]">
                  {EXECUTIVES[0].name}
                </h3>
                <p className="text-xs sm:text-sm text-[#6a6a6a]">
                  {EXECUTIVES[0].position}
                </p>
              </div>
            </div>
            <div className="flex sm:flex-col items-end gap-1.5 text-xs text-[#6a6a6a] shrink-0 border-t sm:border-t-0 pt-2 sm:pt-0 w-full sm:w-auto justify-between sm:justify-start">
              <span className="flex items-center gap-1 font-semibold text-[#222222]">
                <Phone size={13} className="text-[#da291c]" />
                {EXECUTIVES[0].phone}
              </span>
              <span className="text-[11px] text-[#6a6a6a]">
                {EXECUTIVES[0].email}
              </span>
            </div>
          </div>

          {/* Assistant Leaders */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {EXECUTIVES.slice(1, 3).map((exec) => (
              <div
                key={exec.name}
                className="p-4 rounded-xl bg-white border border-[#ebebeb] hover:border-[#c1c1c1] transition-all flex flex-col justify-between"
              >
                <div>
                  <span className="inline-block px-2 py-0.5 rounded-full bg-[#f7f7f7] border border-[#dddddd] text-[#222222] text-[10px] font-semibold mb-2">
                    ผู้ช่วยผู้จัดการฝ่าย
                  </span>
                  <h4 className="text-sm font-bold text-[#222222]">{exec.name}</h4>
                  <p className="text-xs text-[#6a6a6a] mt-0.5 leading-snug">
                    {exec.position}
                  </p>
                </div>
                <div className="mt-3 pt-2.5 border-t border-[#ebebeb] text-[11px] text-[#6a6a6a] flex items-center justify-between">
                  <span>{exec.phone}</span>
                  <span className="text-[#da291c] font-medium">ปข.6</span>
                </div>
              </div>
            ))}
          </div>

          {/* Section: 7 Division Heads */}
          <div className="pt-2">
            <h4 className="text-xs font-bold uppercase tracking-wider text-[#6a6a6a] mb-2 px-1">
              หัวหน้าฝ่ายงาน 7 ฝ่าย ปข.6
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {EXECUTIVES.slice(3).map((exec) => (
                <div
                  key={exec.deptCode}
                  className="p-3.5 rounded-xl bg-white border border-[#ebebeb] hover:border-[#c1c1c1] transition-all flex items-center justify-between"
                >
                  <div className="flex items-center gap-3">
                    <span className="w-8 h-8 rounded-lg bg-[#f7f7f7] font-bold text-xs flex items-center justify-center text-[#222222] border border-[#dddddd] shrink-0">
                      {exec.deptCode}
                    </span>
                    <div>
                      <h5 className="text-xs font-bold text-[#222222]">
                        {exec.name}
                      </h5>
                      <p className="text-[11px] text-[#6a6a6a]">
                        {exec.position}
                      </p>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="text-[11px] text-[#6a6a6a] block">
                      {exec.phone?.split(" ")[2] ? `ต่อ ${exec.phone.split(" ")[2]}` : ""}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-3 border-t border-[#ebebeb] bg-[#fafafa] flex items-center justify-between text-xs text-[#6a6a6a] shrink-0">
          <span>สำนักงานไปรษณีย์เขต 6 เลขที่ 26 ถ.สนามบิน อ.เมือง จ.พิษณุโลก 65000</span>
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

