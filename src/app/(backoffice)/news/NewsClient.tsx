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
      } catch (err: any) {
        sweetAlertToast("error", err.message || "ไม่สามารถลบข่าวสารได้");
      }
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        <div className="min-w-0">
          <div className="flex items-start sm:items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-sky-50 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400 flex items-center justify-center border border-sky-100 dark:border-sky-900/40 shrink-0">
              <Megaphone size={22} strokeWidth={1.75} />
            </div>
            <div className="min-w-0">
              <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
                ข่าวสารและประชาสัมพันธ์
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
                อัปเดตข่าวสาร กิจกรรม และประกาศสำคัญจากทุกส่วนงานในสังกัด ปข.6
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Quick Search */}
          <div className="relative flex-1 sm:flex-initial min-w-[200px] sm:w-56 lg:w-64">
            <Search
              size={14}
              strokeWidth={1.75}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              type="text"
              placeholder="ค้นหาข่าวสาร..."
              value={searchKeyword}
              onChange={(e) => setSearchKeyword(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500"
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
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold transition-colors shadow-xs cursor-pointer shrink-0"
            >
              <Plus size={15} strokeWidth={2} />
              <span>สร้างข่าวใหม่</span>
            </button>
          )}
        </div>
      </div>

      {/* News Grid */}
      {filteredNews.length === 0 ? (
        <div className="py-20 text-center text-slate-400 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs">
          <Megaphone
            size={36}
            strokeWidth={1.5}
            className="text-slate-300 dark:text-slate-600 mx-auto mb-2"
          />
          <p className="text-sm font-medium">ไม่พบข่าวสารตามเงื่อนไขที่เลือก</p>
          {(selectedDept !== "ALL" || searchKeyword) && (
            <button
              onClick={() => {
                setSelectedDept("ALL");
                setSearchKeyword("");
              }}
              className="mt-3 px-3.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-sky-600 dark:text-sky-400 text-xs font-semibold transition-colors cursor-pointer"
            >
              ล้างเงื่อนไขการค้นหา
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-5">
          {filteredNews.map((news) => {
            const isCreator =
              (news as any).created_by === Number(session?.user?.id) ||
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
                className="group bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 overflow-hidden shadow-xs hover:border-slate-300 dark:hover:border-slate-700 hover:shadow-md transition-all flex flex-col justify-between cursor-pointer"
              >
                <div>
                  {/* Card Cover with Image Count Badge */}
                  <div className="relative h-48 w-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    {coverImage ? (
                      <div
                        className="w-full h-full bg-cover bg-center transition-transform duration-300 group-hover:scale-105"
                        style={{ backgroundImage: `url(${coverImage})` }}
                      />
                    ) : (
                      <div className="w-full h-full bg-gradient-to-br from-sky-50 to-slate-100 dark:from-slate-800 dark:to-slate-900 flex items-center justify-center text-slate-400">
                        <Megaphone size={32} strokeWidth={1.5} />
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
            ((detailModalNews as any)?.created_by ===
              Number(session?.user?.id) ||
              detailModalNews?.users?.id === Number(session?.user?.id)))
        }
        onDelete={handleDeleteNews}
        canDelete={
          userRole === "admin" ||
          (userRole === "department_user" &&
            ((detailModalNews as any)?.created_by ===
              Number(session?.user?.id) ||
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
