"use client";

import React from "react";
import {
  X,
  PackageSearch,
  MapPin,
  ExternalLink,
  CheckCircle2,
  Clock,
  Phone,
  Building2,
  ArrowRight,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

export interface BranchInfo {
  province: string;
  postcode: string;
  name: string;
  tel: string;
  address: string;
}

export const REGION_6_BRANCHES: BranchInfo[] = [
  {
    province: "พิษณุโลก",
    postcode: "65000",
    name: "ที่ทำการไปรษณีย์พิษณุโลก (ศูนย์ประสานงาน ปข.6)",
    tel: "055-258-001",
    address: "ถ.ธรรมบูชา ต.ในเมือง อ.เมือง จ.พิษณุโลก 65000",
  },
  {
    province: "นครสวรรค์",
    postcode: "60000",
    name: "ที่ทำการไปรษณีย์นครสวรรค์",
    tel: "056-221-001",
    address: "ถ.สวรรค์วิถี ต.ปากน้ำโพ อ.เมือง จ.นครสวรรค์ 60000",
  },
  {
    province: "อุทัยธานี",
    postcode: "61000",
    name: "ที่ทำการไปรษณีย์อุทัยธานี",
    tel: "056-511-001",
    address: "ถ.ท่าช้าง ต.อุทัยใหม่ อ.เมือง จ.อุทัยธานี 61000",
  },
  {
    province: "กำแพงเพชร",
    postcode: "62000",
    name: "ที่ทำการไปรษณีย์กำแพงเพชร",
    tel: "055-711-001",
    address: "ถ.เทศา 1 ต.ในเมือง อ.เมือง จ.กำแพงเพชร 62000",
  },
  {
    province: "ตาก",
    postcode: "63000",
    name: "ที่ทำการไปรษณีย์ตาก",
    tel: "055-511-001",
    address: "ถ.มหาดไทยบำรุง ต.หนองหลวง อ.เมือง จ.ตาก 63000",
  },
  {
    province: "สุโขทัย",
    postcode: "64000",
    name: "ที่ทำการไปรษณีย์สุโขทัย",
    tel: "055-611-001",
    address: "ถ.นิกรเกษม ต.ธานี อ.เมือง จ.สุโขทัย 64000",
  },
  {
    province: "พิจิตร",
    postcode: "66000",
    name: "ที่ทำการไปรษณีย์พิจิตร",
    tel: "056-611-001",
    address: "ถ.สระหลวง ต.ในเมือง อ.เมือง จ.พิจิตร 66000",
  },
  {
    province: "เพชรบูรณ์",
    postcode: "67000",
    name: "ที่ทำการไปรษณีย์เพชรบูรณ์",
    tel: "056-711-001",
    address: "ถ.สามัคคีชัย ต.ในเมือง อ.เมือง จ.เพชรบูรณ์ 67000",
  },
  {
    province: "อุตรดิตถ์",
    postcode: "53000",
    name: "ที่ทำการไปรษณีย์อุตรดิตถ์",
    tel: "055-411-001",
    address: "ถ.อินใจมี ต.ท่าอิฐ อ.เมือง จ.อุตรดิตถ์ 53000",
  },
];

interface TrackingModalProps {
  isOpen: boolean;
  onClose: () => void;
  trackingNumber?: string;
  locationQuery?: string;
}

export default function TrackingModal({
  isOpen,
  onClose,
  trackingNumber = "",
  locationQuery = "",
}: TrackingModalProps) {
  if (!isOpen) return null;

  const isTracking = Boolean(trackingNumber && trackingNumber.trim());
  const cleanTracking = trackingNumber.trim().toUpperCase();

  // Filter branches by locationQuery
  const matchedBranches = REGION_6_BRANCHES.filter((b) => {
    if (!locationQuery.trim()) return false;
    const q = locationQuery.trim().toLowerCase();
    return (
      b.province.toLowerCase().includes(q) ||
      b.postcode.includes(q) ||
      b.name.toLowerCase().includes(q)
    );
  });

  const officialTrackUrl = cleanTracking
    ? `https://track.thailandpost.co.th/?trackNumber=${cleanTracking}`
    : "https://track.thailandpost.co.th/";

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        {/* Scrim Backdrop (hero_section.md: 50% opacity scrim) */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 bg-black/50 backdrop-blur-xs transition-opacity"
        />

        {/* Modal Dialog Card */}
        <motion.div
          initial={{ opacity: 0, scale: 0.96, y: 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.96, y: 12 }}
          transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
          className="relative z-10 w-full max-w-lg bg-white rounded-2xl border border-[#dddddd] shadow-2xl p-6 sm:p-7 overflow-hidden text-left"
        >
          {/* Close Ghost Button */}
          <button
            type="button"
            onClick={onClose}
            className="absolute top-4 right-4 w-8 h-8 rounded-full bg-[#f7f7f7] hover:bg-[#ebebeb] text-[#222222] flex items-center justify-center transition-colors cursor-pointer"
            title="ปิดหน้าต่าง"
          >
            <X size={16} strokeWidth={2} />
          </button>

          {/* Modal Content */}
          {isTracking ? (
            <div className="space-y-5">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-full bg-[#da291c]/10 text-[#da291c] flex items-center justify-center shrink-0">
                  <PackageSearch size={22} strokeWidth={2} />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-[#222222]">
                    ติดตามพัสดุและสิ่งของ
                  </h3>
                  <p className="text-xs text-[#6a6a6a]">
                    ระบบติดตามสถานะพัสดุ บริษัท ไปรษณีย์ไทย จำกัด
                  </p>
                </div>
              </div>

              {/* Tracking Code Chip */}
              <div className="bg-[#f7f7f7] border border-[#dddddd] rounded-xl p-4 flex items-center justify-between">
                <div>
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-[#6a6a6a]">
                    หมายเลขสิ่งของ
                  </span>
                  <p className="text-base font-mono font-bold text-[#222222] mt-0.5">
                    {cleanTracking || "—"}
                  </p>
                </div>
                <span className="px-2.5 py-1 text-xs font-semibold rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                  พร้อมส่งตรวจ
                </span>
              </div>

              <p className="text-xs text-[#3f3f3f] leading-relaxed">
                ระบบกำลังเชื่อมต่อไปยังบริการ <strong>Track & Trace</strong> ทางการของไปรษณีย์ไทย เพื่อแสดงสถานะการนำจ่ายล่าสุดแบบเรียลไทม์
              </p>

              {/* Action Buttons */}
              <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-[#ebebeb]">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-lg text-xs font-medium text-[#222222] hover:bg-[#f7f7f7] transition-colors cursor-pointer"
                >
                  ปิด
                </button>
                <a
                  href={officialTrackUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#da291c] hover:bg-[#b01e0a] text-white text-xs font-semibold shadow-xs transition-colors cursor-pointer"
                >
                  <span>เปิดระบบติดตามพัสดุ</span>
                  <ExternalLink size={14} />
                </a>
              </div>
            </div>
          ) : (
            <div className="space-y-5">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-full bg-[#da291c]/10 text-[#da291c] flex items-center justify-center shrink-0">
                  <MapPin size={22} strokeWidth={2} />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-[#222222]">
                    ค้นหาที่ทำการไปรษณีย์ในเขต 6
                  </h3>
                  <p className="text-xs text-[#6a6a6a]">
                    {locationQuery
                      ? `ผลการค้นหาสำหรับ "${locationQuery}"`
                      : "รายชื่อที่ทำการหลักในสังกัด 9 จังหวัดภาคเหนือตอนล่าง"}
                  </p>
                </div>
              </div>

              {/* List of matched branches */}
              <div className="max-h-72 overflow-y-auto space-y-2.5 pr-1">
                {(matchedBranches.length > 0
                  ? matchedBranches
                  : REGION_6_BRANCHES
                ).map((branch) => (
                  <div
                    key={branch.postcode}
                    className="p-3.5 rounded-xl border border-[#dddddd] bg-white hover:border-[#da291c]/50 transition-colors"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-[#222222]">
                        {branch.name}
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-[#f7f7f7] text-[11px] font-mono font-semibold text-[#da291c] border border-[#dddddd]">
                        {branch.postcode}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#6a6a6a] mt-1">
                      {branch.address}
                    </p>
                    <div className="flex items-center gap-2 mt-2 text-[11px] text-[#222222]">
                      <Phone size={11} className="text-[#da291c]" />
                      <span>{branch.tel}</span>
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-[#ebebeb]">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-lg bg-[#da291c] hover:bg-[#b01e0a] text-white text-xs font-semibold shadow-xs transition-colors cursor-pointer"
                >
                  เรียบร้อย
                </button>
              </div>
            </div>
          )}
        </motion.div>
      </div>
    </AnimatePresence>
  );
}

