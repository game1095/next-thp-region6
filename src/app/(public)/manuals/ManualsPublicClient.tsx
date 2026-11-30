"use client";

import React, { useState } from "react";
import DepartmentBadge from "@/components/shared/DepartmentBadge";
import SearchIcon from "@mui/icons-material/Search";
import PictureAsPdfIcon from "@mui/icons-material/PictureAsPdf";
import LaunchIcon from "@mui/icons-material/Launch";
import VisibilityIcon from "@mui/icons-material/Visibility";
import DownloadIcon from "@mui/icons-material/Download";
import CloseIcon from "@mui/icons-material/Close";
import MenuBookIcon from "@mui/icons-material/MenuBook";
import FilterListIcon from "@mui/icons-material/FilterList";

interface SystemManual {
  id: number;
  title: string;
  link_url: string | null;
  manual_file_url: string | null;
  is_active: boolean | null;
  created_at: Date | string | null;
}

interface SystemCategory {
  id: number;
  name: string;
  departments: { id: number; code: string; name: string } | null;
  systems_manuals: SystemManual[];
}

interface ManualsPublicClientProps {
  categories: SystemCategory[];
  departments: { id: number; code: string; name: string }[];
}

export default function ManualsPublicClient({
  categories,
  departments,
}: ManualsPublicClientProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedDept, setSelectedDept] = useState<string>("ALL");
  const [pdfPreviewUrl, setPdfPreviewUrl] = useState<string | null>(null);
  const [pdfTitle, setPdfTitle] = useState<string>("");

  // Flatten manuals with their category & dept info for smooth search & filtering
  const allManuals = categories.flatMap((cat) =>
    cat.systems_manuals.map((m) => ({
      ...m,
      categoryName: cat.name,
      department: cat.departments,
    })),
  );

  const filteredManuals = allManuals.filter((item) => {
    if (selectedDept !== "ALL" && item.department?.code !== selectedDept) {
      return false;
    }
    if (searchQuery.trim() !== "") {
      const q = searchQuery.toLowerCase();
      const matchTitle = item.title.toLowerCase().includes(q);
      const matchCat = item.categoryName.toLowerCase().includes(q);
      const matchDept = item.department?.name.toLowerCase().includes(q);
      return matchTitle || matchCat || matchDept;
    }
    return true;
  });

  const handleOpenPdf = (url: string, title: string) => {
    setPdfPreviewUrl(url);
    setPdfTitle(title);
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-200">
      {/* Knowledge Hub Hero Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-900 via-blue-950 to-slate-900 text-white p-8 sm:p-12 shadow-lg">
        <div className="absolute top-0 right-0 -mr-16 -mt-16 w-80 h-80 rounded-full bg-blue-500/10 blur-3xl pointer-events-none" />
        <div className="relative z-10 max-w-3xl space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 backdrop-blur-md text-xs font-medium text-sky-200 border border-white/10">
            <MenuBookIcon fontSize="small" />
            <span>
              คลังความรู้และมาตรฐานการปฏิบัติงาน (Knowledge Base & SOP)
            </span>
          </div>

          <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-white leading-tight">
            คลังคู่มือปฏิบัติหน้าที่และระบบงาน ปข.6
          </h1>

          <p className="text-slate-300 text-sm sm:text-base leading-relaxed">
            ศูนย์รวมเอกสารระเบียบปฏิบัติงาน, มาตรฐานการบริการ (SOP),
            และคู่มือแนะนำการใช้งานระบบสารสนเทศ สำหรับบุคลากรสำนักงานไปรษณีย์เขต
            6 และที่ทำการไปรษณีย์ในสังกัด
          </p>

          {/* Quick Search Box inside Hero */}
          <div className="pt-2 max-w-xl">
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-400">
                <SearchIcon />
              </span>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="ค้นหาชื่อคู่มือ, ระบบงาน, หรือคำสำคัญ..."
                className="w-full pl-11 pr-4 py-3 bg-white/10 backdrop-blur-md border border-white/20 rounded-2xl text-sm text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0075de] focus:bg-white/15 transition-all shadow-inner"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Department Filter Chips */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
            <FilterListIcon fontSize="small" />
            <span>กรองตามส่วน</span>
          </h2>
          <span className="text-xs text-slate-400 font-medium">
            พบ {filteredManuals.length} รายการ
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setSelectedDept("ALL")}
            className={`px-3.5 py-1.5 rounded-full text-xs font-medium transition-all ${
              selectedDept === "ALL"
                ? "bg-[#0075de] text-white shadow-xs"
                : "bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:border-slate-300"
            }`}
          >
            ทุกส่วนงาน
          </button>
          {departments.map((d) => {
            const isSelected = selectedDept === d.code;
            return (
              <button
                key={d.id}
                onClick={() => setSelectedDept(d.code)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-medium transition-all border ${
                  isSelected
                    ? "bg-[#0075de] text-white border-[#0075de] shadow-xs"
                    : "bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-slate-300"
                }`}
              >
                <span>
                  {d.code} - {d.name}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Manuals Grid */}
      {filteredManuals.length === 0 ? (
        <div className="py-20 text-center text-slate-400 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800">
          <MenuBookIcon
            fontSize="large"
            className="text-slate-300 dark:text-slate-600 mb-2"
          />
          <p className="text-sm font-medium">
            ไม่พบคู่มือที่ตรงกับคำค้นหาหรือตัวกรองที่เลือก
          </p>
          <button
            onClick={() => {
              setSearchQuery("");
              setSelectedDept("ALL");
            }}
            className="mt-3 text-xs text-[#0075de] hover:underline"
          >
            ล้างตัวกรองทั้งหมด
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredManuals.map((manual) => (
            <div
              key={manual.id}
              className="group bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-xs hover:shadow-md hover:border-blue-200 dark:hover:border-blue-900 transition-all flex flex-col justify-between"
            >
              <div className="space-y-4">
                {/* Category & Department Header */}
                <div className="flex items-center justify-between gap-2">
                  {manual.department && (
                    <DepartmentBadge
                      code={manual.department.code}
                      name={manual.department.name}
                      showName
                    />
                  )}
                  <span className="text-[10px] text-slate-400 font-mono">
                    {manual.categoryName}
                  </span>
                </div>

                {/* Title & Icon */}
                <div className="flex items-start gap-3">
                  <div className="w-12 h-12 rounded-xl bg-blue-50 dark:bg-blue-950/50 text-[#0075de] dark:text-sky-400 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                    {manual.manual_file_url ? (
                      <PictureAsPdfIcon
                        fontSize="medium"
                        className="text-red-500"
                      />
                    ) : (
                      <MenuBookIcon fontSize="medium" />
                    )}
                  </div>
                  <div>
                    <h3 className="font-bold text-sm sm:text-base text-slate-900 dark:text-white leading-snug group-hover:text-[#0075de] dark:group-hover:text-sky-400 transition-colors">
                      {manual.title}
                    </h3>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="pt-5 mt-4 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 flex-wrap">
                  {manual.manual_file_url && (
                    <button
                      type="button"
                      onClick={() =>
                        handleOpenPdf(manual.manual_file_url!, manual.title)
                      }
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-blue-50 dark:bg-blue-950/50 hover:bg-blue-100 dark:hover:bg-blue-900 text-[#0075de] dark:text-sky-300 text-xs font-semibold transition-colors"
                    >
                      <VisibilityIcon fontSize="inherit" />
                      <span>เปิดอ่าน PDF</span>
                    </button>
                  )}

                  {manual.manual_file_url && (
                    <a
                      href={manual.manual_file_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                      title="ดาวน์โหลดไฟล์"
                    >
                      <DownloadIcon fontSize="small" />
                    </a>
                  )}
                </div>

                {manual.link_url && (
                  <a
                    href={manual.link_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-medium transition-colors"
                  >
                    <span>เปิดระบบ</span>
                    <LaunchIcon fontSize="inherit" />
                  </a>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* In-App PDF Reader Modal */}
      {pdfPreviewUrl && (
        <div className="fixed inset-0 z-50 bg-slate-900/80 backdrop-blur-sm flex flex-col p-4 sm:p-8 animate-in fade-in duration-200">
          <div className="flex items-center justify-between text-white pb-3 max-w-6xl w-full mx-auto">
            <div className="flex items-center gap-2 truncate">
              <PictureAsPdfIcon className="text-red-400" />
              <h3 className="font-bold text-sm truncate">
                {pdfTitle || "เปิดอ่านคู่มือ (In-App PDF Viewer)"}
              </h3>
            </div>
            <button
              onClick={() => setPdfPreviewUrl(null)}
              className="p-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white transition-colors"
            >
              <CloseIcon />
            </button>
          </div>
          <div className="flex-1 max-w-6xl w-full mx-auto bg-slate-100 rounded-2xl overflow-hidden shadow-2xl border border-slate-700">
            <iframe
              src={pdfPreviewUrl}
              className="w-full h-full border-0"
              title="PDF Reader"
            />
          </div>
        </div>
      )}
    </div>
  );
}
