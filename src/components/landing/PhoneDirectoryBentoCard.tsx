"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  AlertCircle,
  ArrowRight,
  Check,
  Copy,
  Phone,
  PhoneCall,
  RotateCw,
  Search,
  X,
} from "lucide-react";
import type { OfficeContactItem } from "@/actions/contacts";
import { getLandingContactsStrict } from "@/actions/landing";
import LandingModalPortal from "./LandingModalPortal";
import PhoneDirectoryModal from "./PhoneDirectoryModal";
import { buildTelHref } from "./pastelBentoTheme";

interface PhoneDirectoryBentoCardProps {
  initialContacts: OfficeContactItem[];
  initialError?: boolean;
}

/**
 * Row 3 — Phone Directory Bento Card: หมายเลขโทรศัพท์ ปข.6
 * Desktop: 4 cols | Tablet: 12 cols (2-col inner grid) | Mobile: 12 cols
 * Matches reference mockup + landing.md v2.0:
 * - Top micro bar: "PHONE DIRECTORY" | "N หมายเลข"
 * - Headline "หมายเลขโทรศัพท์ ปข.6" + subtitle "สายตรงและเบอร์ติดต่อภายในส่วนงานหลัก"
 * - Real-time Mini Search Input (§3.2)
 * - Soft blush-tinted contact cards, click to copy + bottom-right 2.5s Toast (z-50)
 * - Bottom footer link "เปิดสมุดโทรศัพท์ ปข.6 และ ปณ. →" opening full PhoneDirectoryModal
 */
export default function PhoneDirectoryBentoCard({
  initialContacts,
  initialError = false,
}: PhoneDirectoryBentoCardProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [copiedId, setCopiedId] = useState<number | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [fullModalOpen, setFullModalOpen] = useState(false);

  const toastTimerRef = useRef<number | null>(null);
  const copiedTimerRef = useRef<number | null>(null);

  const {
    data: contacts = initialContacts,
    isPending,
    isError,
    isFetching,
    refetch,
  } = useQuery({
    queryKey: ["landing-contacts"],
    queryFn: () => getLandingContactsStrict(),
    initialData: initialError ? undefined : initialContacts,
    retry: false,
    staleTime: 1000 * 60,
  });

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
      if (copiedTimerRef.current) window.clearTimeout(copiedTimerRef.current);
    };
  }, []);

  const showCopyToast = useCallback((phoneNumber: string) => {
    setToastMessage(`คัดลอก "${phoneNumber}" แล้ว`);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
    }, 2500);
  }, []);

  const handleCopyPhone = useCallback(
    async (id: number, phoneNumber: string) => {
      try {
        if (navigator.clipboard?.writeText) {
          await navigator.clipboard.writeText(phoneNumber);
        } else {
          const textarea = document.createElement("textarea");
          textarea.value = phoneNumber;
          textarea.style.position = "fixed";
          textarea.style.opacity = "0";
          document.body.appendChild(textarea);
          textarea.select();
          document.execCommand("copy");
          document.body.removeChild(textarea);
        }
        setCopiedId(id);
        showCopyToast(phoneNumber);
        if (copiedTimerRef.current) {
          window.clearTimeout(copiedTimerRef.current);
        }
        copiedTimerRef.current = window.setTimeout(() => {
          setCopiedId((prev) => (prev === id ? null : prev));
        }, 2500);
      } catch {
        // Clipboard permission denied
      }
    },
    [showCopyToast],
  );

  const filteredContacts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return contacts;
    return contacts.filter(
      (item) =>
        item.office_name.toLowerCase().includes(q) ||
        item.position_name.toLowerCase().includes(q) ||
        item.phone_number.toLowerCase().includes(q) ||
        item.postal_code.toLowerCase().includes(q),
    );
  }, [contacts, searchQuery]);

  return (
    <section
      id="phone-directory"
      aria-labelledby="phone-bento-heading"
      className="bento-card bento-col-phone flex flex-col justify-between p-4 sm:p-5"
    >
      <div>
        {/* Top Micro Header matching mockup */}
        <div className="mb-3 flex items-center justify-between gap-2 border-b border-[rgba(30,36,43,0.1)] pb-3">
          <div className="flex min-w-0 items-center gap-1.5 text-[#64748B]">
            <Phone size={13.5} strokeWidth={2.2} aria-hidden="true" />
            <span className="font-bento-mono text-[11px] font-bold tracking-wider uppercase">
              PHONE DIRECTORY
            </span>
          </div>

          <span className="font-bento-mono shrink-0 text-[12px] font-semibold whitespace-nowrap text-[#64748B]">
            {contacts.length.toLocaleString("en-US")} หมายเลข
          </span>
        </div>

        {/* Title & Subtitle matching mockup */}
        <div className="mb-3">
          <h2 id="phone-bento-heading" className="text-headline-md text-[#1E242B]">
            หมายเลขโทรศัพท์ ปข.6
          </h2>
          <p className="text-body-sm mt-0.5 text-[#64748B]">
            สายตรงและเบอร์ติดต่อภายในส่วนงานหลัก
          </p>
        </div>

        {/* Compact Mini Search Input (§3.2) */}
        <div className="relative mb-3">
          <Search
            size={14}
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-[#64748B]"
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="ค้นหาชื่อฝ่าย, ที่ทำการ, หรือเลขต่อ..."
            aria-label="ค้นหาหมายเลขโทรศัพท์ ปข.6"
            className="h-10 w-full rounded-[12px] border border-[rgba(30,36,43,0.16)] bg-[#FAF8F7] pr-9 pl-9 text-[13px] text-[#1E242B] placeholder:text-[#64748B] focus:border-[#1E242B] focus:bg-white"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              aria-label="ล้างคำค้นหาเบอร์โทรศัพท์"
              className="absolute top-1/2 right-1.5 flex h-7 w-7 -translate-y-1/2 cursor-pointer items-center justify-center rounded-[8px] text-[#64748B] hover:bg-white hover:text-[#1E242B]"
            >
              <X size={13.5} />
            </button>
          )}
        </div>
      </div>

      {/* State 1: Partial Failure Error State (§4.6) */}
      {isError ? (
        <div className="flex flex-1 flex-col items-center justify-center rounded-[16px] border border-[#DC2626]/30 bg-[#FEE2E2]/45 px-4 py-8 text-center">
          <AlertCircle size={22} className="mb-2 text-[#991B1B]" />
          <p className="text-title-md text-[#991B1B]">
            ไม่สามารถโหลดสมุดโทรศัพท์ได้
          </p>
          <button
            type="button"
            onClick={() => refetch()}
            disabled={isFetching}
            className="bento-btn mt-3 inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-[12px] bg-white px-4 py-2 text-[13px] font-semibold text-[#1E242B]"
          >
            <RotateCw
              size={14}
              className={isFetching ? "animate-spin" : ""}
              aria-hidden="true"
            />
            <span>ลองใหม่อีกครั้ง</span>
          </button>
        </div>
      ) : isPending ? (
        /* State 2: Shimmer Skeleton (CLS = 0 per §4.5) */
        <div
          aria-busy="true"
          className="bento-phone-grid flex-1"
        >
          {Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              className="bento-skeleton h-[62px] w-full rounded-[14px]"
            />
          ))}
        </div>
      ) : filteredContacts.length === 0 ? (
        /* State 3: Empty Search State (§4.4) */
        <div className="flex min-h-[200px] flex-1 flex-col items-center justify-center rounded-[16px] border border-dashed border-[rgba(30,36,43,0.18)] bg-[#FAF8F7] px-4 py-8 text-center">
          <p className="text-title-md text-[#1E242B]">
            ไม่พบหมายเลขที่ตรงกับคำค้นหา
          </p>
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              className="bento-pill-btn mt-3 inline-flex min-h-[44px] cursor-pointer items-center rounded-[12px] border border-[#1E242B] bg-white px-4 py-2 text-[13px] font-semibold text-[#1E242B]"
            >
              ล้างการค้นหา
            </button>
          )}
        </div>
      ) : (
        /* State 4: Soft Blush Contact Rows — 2-col inner grid on Tablet (768–1199px) per §2 */
        <div className="bento-thin-scroll bento-phone-grid max-h-[246px] flex-1 overflow-y-auto pr-0.5">
          {filteredContacts.map((item) => {
            const isCopied = copiedId === item.id;

            return (
              <div
                key={item.id}
                onClick={() => handleCopyPhone(item.id, item.phone_number)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    handleCopyPhone(item.id, item.phone_number);
                  }
                }}
                title={`คลิกเพื่อคัดลอกเบอร์ ${item.phone_number}`}
                className="bento-interactive group flex min-h-[62px] cursor-pointer items-center justify-between gap-2 rounded-[14px] border border-[#9C3535]/12 bg-[#FDF5F4] px-3.5 py-2 hover:border-[#1E242B] hover:bg-white hover:shadow-[2px_2px_0px_#1E242B]"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    {item.postal_code && (
                      <span className="font-bento-mono text-label-sm shrink-0 rounded-[6px] border border-[#38BDF8]/40 bg-[#E0F2FE] px-1.5 py-0.5 text-[#075985]">
                        {item.postal_code}
                      </span>
                    )}
                    <p className="text-body-md truncate font-semibold text-[#1E242B]">
                      {item.office_name}
                    </p>
                  </div>
                  <p className="font-bento-mono text-body-sm mt-0.5 truncate text-[#4A5568]">
                    {item.phone_number}
                    {item.position_name ? ` • ${item.position_name}` : ""}
                  </p>
                </div>

                <div className="flex shrink-0 items-center gap-1">
                  <a
                    href={buildTelHref(item.phone_number)}
                    onClick={(e) => e.stopPropagation()}
                    aria-label={`โทรออก ${item.office_name} ${item.phone_number}`}
                    title={`โทร ${item.phone_number}`}
                    className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[rgba(30,36,43,0.14)] bg-white text-[#0D6A40] transition-colors hover:border-[#1E242B] hover:bg-[#E6F6EE]"
                  >
                    <PhoneCall size={14} strokeWidth={2.2} />
                  </a>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleCopyPhone(item.id, item.phone_number);
                    }}
                    aria-label={`คัดลอกเบอร์ ${item.phone_number}`}
                    title={isCopied ? "คัดลอกแล้ว" : "คัดลอกเบอร์โทร"}
                    className={`inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border transition-colors ${
                      isCopied
                        ? "border-[#0D6A40] bg-[#E6F6EE] text-[#0D6A40]"
                        : "border-[rgba(30,36,43,0.14)] bg-white text-[#4A5568] hover:border-[#1E242B] hover:bg-[#FDECEC] hover:text-[#9C3535]"
                    }`}
                  >
                    {isCopied ? (
                      <Check size={14} strokeWidth={2.5} />
                    ) : (
                      <Copy size={14} strokeWidth={2.2} />
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Bottom Footer Link matching mockup */}
      <div className="mt-3 border-t border-[rgba(30,36,43,0.1)] pt-3">
        <button
          type="button"
          onClick={() => setFullModalOpen(true)}
          className="inline-flex min-h-[38px] w-full cursor-pointer items-center justify-between gap-2 rounded-[10px] px-1 text-[12.5px] font-semibold text-[#4A5568] transition-colors hover:text-[#9C3535]"
        >
          <span>เปิดสมุดโทรศัพท์ ปข.6 และ ปณ.</span>
          <ArrowRight size={14} strokeWidth={2.3} aria-hidden="true" />
        </button>
      </div>

      {/* Bottom-Right Toast Notification (z-50, 2.5s per landing.md §1.4 & §3.2) */}
      <LandingModalPortal>
        {toastMessage && (
          <div
            role="status"
            aria-live="polite"
            className="fixed right-4 bottom-4 z-50 flex max-w-[calc(100vw-2rem)] items-center gap-2.5 rounded-[14px] border-2 border-[#1E242B] bg-[#1E242B] px-4 py-3 text-[13.5px] font-semibold text-white shadow-[4px_4px_0px_#9C3535]"
            style={{ fontFamily: "'Noto Sans Thai', 'IBM Plex Sans Thai', sans-serif" }}
          >
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#E6F6EE] text-[#0D6A40]">
              <Check size={14} strokeWidth={2.8} />
            </span>
            <span className="truncate font-mono tabular-nums">
              {toastMessage}
            </span>
          </div>
        )}
      </LandingModalPortal>

      {/* Full Phone Directory Modal */}
      <PhoneDirectoryModal
        open={fullModalOpen}
        onClose={() => setFullModalOpen(false)}
      />
    </section>
  );
}
