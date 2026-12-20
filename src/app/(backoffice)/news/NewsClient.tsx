"use client";

import React, { useState } from "react";
import { useSession } from "next-auth/react";
import DepartmentBadge from "@/components/shared/DepartmentBadge";
import CustomSelect, { SelectOption } from "@/components/ui/CustomSelect";
import { softDeleteNews } from "@/actions/news";
import {
  Megaphone,
  Plus,
  Trash2,
  FileEdit,
  Calendar,
  User,
  Images,
  Eye,
  Search,
} from "lucide-react";
import { sweetAlertToast, sweetAlertConfirm } from "@/lib/sweetalert";
import { stripHtml } from "@/lib/html-utils";
import NewsCreateModal from "@/components/news/NewsCreateModal";
import NewsDetailModal from "@/components/news/NewsDetailModal";
import NewsEditModal from "@/components/news/NewsEditModal";
import BackofficePageHeader from "@/components/layout/BackofficePageHeader";

interface Department {
  id: number;
  code: string;
  name: string;
}

interface NewsImage {
  id?: number;
  image_url: string;
  file_name: string;
  file_size_kb?: number | null;
  caption?: string | null;
  display_order?: number | null;
  is_cover?: boolean | null;
}

interface NewsItem {
  id: number;
  title: string;
  content: string;
  cover_image_url: string | null;
  department_id: number | null;
  created_by?: number | null;
  created_at: Date | string | null;
  departments: Department | null;
  users: { id: number; full_name: string } | null;
  news_images?: NewsImage[];
}

interface NewsClientProps {
  initialNews: NewsItem[];
  departments: Department[];
}

export default function NewsClient({
  initialNews,
  departments,
}: NewsClientProps) {
  const { data: session } = useSession();
  const [selectedDept, setSelectedDept] = useState<string>("ALL");
  const [searchKeyword, setSearchKeyword] = useState<string>("");

  // Modals state
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [detailModalNews, setDetailModalNews] = useState<NewsItem | null>(null);
  const [editingNews, setEditingNews] = useState<NewsItem | null>(null);

  const canCreate = !!session?.user && session?.user?.role !== "local_po_user";
  const userRole = session?.user?.role;

  const deptFilterOptions: SelectOption[] = [
    { value: "ALL", label: "ทุกส่วนงาน" },
    ...departments.map((d) => ({
      value: d.code,
      label: d.code,
    })),
  ];

  const filteredNews = initialNews.filter((item) => {
    if (selectedDept !== "ALL" && item.departments?.code !== selectedDept) {
      return false;
    }
    if (searchKeyword.trim() !== "") {
      const q = searchKeyword.toLowerCase().trim();
      const matchTitle = item.title.toLowerCase().includes(q);
      const matchContent = stripHtml(item.content).toLowerCase().includes(q);
      const matchDept =
        item.departments?.name.toLowerCase().includes(q) ||
        item.departments?.code.toLowerCase().includes(q);
      if (!matchTitle && !matchContent && !matchDept) return false;
    }
    return true;
  });

  const handleDeleteNews = async (item: NewsItem) => {
    const confirmed = await sweetAlertConfirm({
      title: "ยืนยันการลบข่าวสารประชาสัมพันธ์?",
      text: `คุณแน่ใจหรือไม่ที่จะลบข่าวสาร "${item.title}" ออกจากระบบ?`,
      confirmButtonText: "ลบข่าวสาร",
      cancelButtonText: "ยกเลิก",
      isDanger: true,
      icon: "warning",
    });
    if (confirmed) {
      try {
        await softDeleteNews(item.id);
        if (detailModalNews?.id === item.id) {
          setDetailModalNews(null);
        }
        sweetAlertToast("success", "ลบข่าวสารประชาสัมพันธ์เรียบร้อยแล้ว");
      } catch (err: unknown) {
        const message =
          err instanceof Error ? err.message : "ไม่สามารถลบข่าวสารได้";
        sweetAlertToast("error", message);
      }
    }
  };

  return (
    <div className="space-y-5">
      {/* Header & Controls */}
      <BackofficePageHeader
        title="ข่าวสารและประชาสัมพันธ์"
        meta={
          <span className="font-mono text-[11px] font-medium text-[#64748b] dark:text-slate-400 bg-[#f1f5f9] dark:bg-slate-800 border border-[#e2e8f0] dark:border-slate-700 px-2 py-0.5 rounded-[6px]">
            {filteredNews.length} ข่าว
          </span>
        }
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {/* Quick Search */}
            <div className="relative flex-1 sm:flex-initial min-w-[190px] sm:w-52 lg:w-60">
              <Search
                size={14}
                strokeWidth={1.75}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-[#94a3b8]"
              />
              <input
                type="text"
                placeholder="ค้นหาข่าวสาร..."
                value={searchKeyword}
                onChange={(e) => setSearchKeyword(e.target.value)}
                className="w-full pl-8 pr-3 py-1.5 bg-white dark:bg-slate-900 border border-[#e2e8f0] dark:border-slate-700 rounded-[8px] text-xs text-[#0f172a] dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-[#0284c7]"
              />
            </div>

            {/* Department Filter */}
            <CustomSelect
              value={selectedDept}
              onChange={(val) => setSelectedDept(String(val))}
              options={deptFilterOptions}
              size="sm"
            />

            {/* Create Button */}
            {canCreate && (
              <button
                onClick={() => setCreateModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[8px] bg-[#0284c7] hover:bg-[#0369a1] active:bg-[#075985] text-white text-xs font-medium transition-colors cursor-pointer shrink-0"
              >
                <Plus size={15} strokeWidth={1.75} />
                <span>สร้างข่าวใหม่</span>
              </button>
            )}
          </div>
        }
      />

      {/* News Grid */}
      {filteredNews.length === 0 ? (
        <div className="py-16 text-center text-[#64748b] bg-white dark:bg-slate-900 rounded-[12px] border border-[#e2e8f0] dark:border-slate-800 shadow-[0_1px_3px_0_rgba(15,23,42,0.04)]">
          <Megaphone
            size={32}
            strokeWidth={1.5}
            className="text-[#94a3b8] dark:text-slate-600 mx-auto mb-2"
          />
          <p className="text-sm font-medium">ไม่พบข่าวสารตามเงื่อนไขที่เลือก</p>
          {(selectedDept !== "ALL" || searchKeyword) && (
            <button
              onClick={() => {
                setSelectedDept("ALL");
                setSearchKeyword("");
              }}
              className="mt-3 px-3.5 py-1.5 rounded-[8px] bg-[#f1f5f9] hover:bg-[#e2e8f0] dark:bg-slate-800 dark:hover:bg-slate-700 text-[#0284c7] dark:text-sky-400 text-xs font-medium transition-colors cursor-pointer"
            >
              ล้างเงื่อนไขการค้นหา
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-4">
          {filteredNews.map((news) => {
            const isCreator =
              news.created_by === Number(session?.user?.id) ||
              news.users?.id === Number(session?.user?.id);
            const canManage =
              userRole === "admin" ||
              (userRole === "department_user" && isCreator);

            const imageCount =
              news.news_images?.length || (news.cover_image_url ? 1 : 0);
            const coverImage =
              news.cover_image_url || news.news_images?.[0]?.image_url;

            return (
              <div
                key={news.id}
                onClick={() => setDetailModalNews(news)}
                className="group bg-white dark:bg-slate-900 rounded-[12px] border border-[#e2e8f0] dark:border-slate-800 overflow-hidden shadow-[0_1px_3px_0_rgba(15,23,42,0.04),0_1px_2px_-1px_rgba(15,23,42,0.02)] hover:border-[#cbd5e1] dark:hover:border-slate-700 transition-colors flex flex-col justify-between cursor-pointer"
              >
                <div>
                  {/* Card Cover with Image Count Badge */}
                  <div className="relative h-44 w-full bg-[#f1f5f9] dark:bg-slate-800 overflow-hidden border-b border-[#f1f5f9] dark:border-slate-800">
                    {coverImage ? (
                      <div
                        className="w-full h-full bg-cover bg-center transition-transform duration-300 group-hover:scale-[1.03]"
                        style={{ backgroundImage: `url(${coverImage})` }}
                      />
                    ) : (
                      <div className="w-full h-full bg-[#f8fafc] dark:bg-slate-800/70 flex items-center justify-center text-[#94a3b8]">
                        <Megaphone size={28} strokeWidth={1.5} />
                      </div>
                    )}

                    {/* Image Counter Badge if multiple images */}
                    {imageCount > 1 && (
                      <span className="absolute bottom-2.5 right-2.5 px-2.5 py-1 rounded-full bg-slate-900/75 backdrop-blur-xs text-white text-[10px] font-medium flex items-center gap-1 shadow-sm">
                        <Images size={12} strokeWidth={1.75} />
                        <span>{imageCount} ภาพ</span>
                      </span>
                    )}
                  </div>

                  <div className="p-5 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      {news.departments && (
                        <DepartmentBadge
                          code={news.departments.code}
                          name={news.departments.name}
                          showName
                        />
                      )}
                      <span className="text-[11px] text-slate-400 flex items-center gap-1 shrink-0">
                        <Calendar size={12} strokeWidth={1.75} />
                        {news.created_at
                          ? new Date(news.created_at).toLocaleDateString(
                              "th-TH",
                              {
                                day: "numeric",
                                month: "short",
                                year: "numeric",
                              },
                            )
                          : ""}
                      </span>
                    </div>

                    <h2 className="font-bold text-base text-slate-900 dark:text-white line-clamp-2 group-hover:text-sky-600 dark:group-hover:text-sky-400 transition-colors">
                      {news.title}
                    </h2>

                    <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-3 leading-relaxed">
                      {stripHtml(news.content)}
                    </p>
                  </div>
                </div>

                {/* Card Footer */}
                <div className="p-5 pt-0 flex items-center justify-between border-t border-slate-100 dark:border-slate-800/80 mt-3 text-[11px] text-slate-400">
                  <span className="flex items-center gap-1 truncate max-w-[180px]">
                    <User size={12} strokeWidth={1.75} />
                    <span className="truncate">
                      {news.users?.full_name || "เจ้าหน้าที่"}
                    </span>
                  </span>

                  <div className="flex items-center gap-1 shrink-0">
                    <span className="inline-flex items-center gap-1 text-sky-600 dark:text-sky-400 font-medium text-xs mr-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <span>อ่านข่าว</span>
                      <Eye size={13} strokeWidth={1.75} />
                    </span>

                    {canManage && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setEditingNews(news);
                        }}
                        className="text-slate-400 hover:text-sky-600 p-1.5 rounded-lg hover:bg-sky-50 dark:hover:bg-sky-950/40 transition-colors cursor-pointer"
                        title="แก้ไขข่าวสาร"
                      >
                        <FileEdit size={15} strokeWidth={1.75} />
                      </button>
                    )}

                    {canManage && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteNews(news);
                        }}
                        className="text-slate-400 hover:text-rose-600 p-1.5 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer"
                        title="ลบข่าวสาร"
                      >
                        <Trash2 size={15} strokeWidth={1.75} />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create Modal */}
      <NewsCreateModal
        isOpen={createModalOpen}
        onClose={() => setCreateModalOpen(false)}
        onSuccess={() => {
          setCreateModalOpen(false);
        }}
        departments={departments}
        currentUser={session?.user}
      />

      {/* Detail Modal */}
      <NewsDetailModal
        news={detailModalNews}
        isOpen={!!detailModalNews}
        onClose={() => setDetailModalNews(null)}
        onEdit={(item) => setEditingNews(item)}
        canEdit={
          userRole === "admin" ||
          (userRole === "department_user" &&
            (detailModalNews?.created_by === Number(session?.user?.id) ||
              detailModalNews?.users?.id === Number(session?.user?.id)))
        }
        onDelete={handleDeleteNews}
        canDelete={
          userRole === "admin" ||
          (userRole === "department_user" &&
            (detailModalNews?.created_by === Number(session?.user?.id) ||
              detailModalNews?.users?.id === Number(session?.user?.id)))
        }
      />

      {/* Edit Modal */}
      <NewsEditModal
        news={editingNews}
        isOpen={!!editingNews}
        onClose={() => setEditingNews(null)}
        onSuccess={() => {
          setEditingNews(null);
        }}
        departments={departments}
        currentUser={session?.user}
      />
    </div>
  );
}
