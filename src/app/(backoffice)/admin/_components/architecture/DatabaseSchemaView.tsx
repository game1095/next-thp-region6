"use client";

import React, { useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Search,
  LayoutGrid,
  GitFork,
  Copy,
  Check,
  KeyRound,
  Link2,
  ChevronDown,
  ArrowRight,
  ArrowLeft,
  Layers,
  ShieldCheck,
  Trash2,
  Sparkles,
  ChevronsUpDown,
  Database,
} from "lucide-react";
import { sweetAlertToast } from "@/lib/sweetalert";
import CodeBlock from "./CodeBlock";
import {
  SCHEMA_DOMAINS,
  SCHEMA_DOMAIN_ORDER,
  SCHEMA_ENUMS,
  SCHEMA_RELATIONS,
  SCHEMA_TABLES,
  WELCOME_POPUP_TRIGGER_SQL,
  generateMermaidErDiagram,
  type SchemaDomainId,
  type SchemaTable,
} from "./schemaData";

interface DatabaseSchemaViewProps {
  tableCounts: Record<string, number>;
}

const ENUM_TONE_CLASS: Record<string, string> = {
  slate:
    "bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700",
  sky: "bg-[#e0f2fe] text-[#0369a1] border-[#bae6fd] dark:bg-sky-950/70 dark:text-sky-300 dark:border-sky-800",
  amber:
    "bg-[#fef3c7] text-[#b45309] border-[#fde68a] dark:bg-amber-950/70 dark:text-amber-300 dark:border-amber-800",
  orange:
    "bg-[#ffedd5] text-[#c2410c] border-[#fed7aa] dark:bg-orange-950/70 dark:text-orange-300 dark:border-orange-800",
  rose: "bg-[#fef2f2] text-[#dc2626] border-rose-200 dark:bg-rose-950/70 dark:text-rose-300 dark:border-rose-800",
  purple:
    "bg-[#f3e8ff] text-[#7e22ce] border-[#e9d5ff] dark:bg-purple-950/70 dark:text-purple-300 dark:border-purple-800",
  emerald:
    "bg-[#ecfdf5] text-[#047857] border-emerald-200 dark:bg-emerald-950/70 dark:text-emerald-300 dark:border-emerald-800",
};

const ON_DELETE_BADGE_CLASS: Record<string, string> = {
  CASCADE:
    "bg-[#e0f2fe] text-[#0369a1] border-[#bae6fd] dark:bg-sky-950/70 dark:text-sky-300 dark:border-sky-800",
  "SET NULL":
    "bg-[#fffbeb] text-[#b45309] border-[#fde68a] dark:bg-amber-950/70 dark:text-amber-300 dark:border-amber-800",
  "NO ACTION":
    "bg-[#f1f5f9] text-[#475569] border-[#e2e8f0] dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700",
};

export default function DatabaseSchemaView({
  tableCounts,
}: DatabaseSchemaViewProps) {
  const [viewMode, setViewMode] = useState<"domains" | "relations">("domains");
  const [domainFilter, setDomainFilter] = useState<SchemaDomainId | "all">("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [expandedTables, setExpandedTables] = useState<Record<string, boolean>>({});
  const [highlightedTable, setHighlightedTable] = useState<string | null>(null);
  const [copiedMermaid, setCopiedMermaid] = useState(false);

  const filteredTables = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return SCHEMA_TABLES.filter((table) => {
      if (domainFilter !== "all" && table.domain !== domainFilter) {
        return false;
      }
      if (!q) return true;
      return (
        table.name.toLowerCase().includes(q) ||
        table.thaiTitle.toLowerCase().includes(q) ||
        table.description.toLowerCase().includes(q) ||
        table.columns.some(
          (col) =>
            col.name.toLowerCase().includes(q) ||
            col.description.toLowerCase().includes(q),
        )
      );
    });
  }, [domainFilter, searchQuery]);

  const tablesByDomain = useMemo(() => {
    const grouped: Partial<Record<SchemaDomainId, SchemaTable[]>> = {};
    for (const domainId of SCHEMA_DOMAIN_ORDER) {
      const items = filteredTables.filter((t) => t.domain === domainId);
      if (items.length > 0) {
        grouped[domainId] = items;
      }
    }
    return grouped;
  }, [filteredTables]);

  const incomingRelationsMap = useMemo(() => {
    const map: Record<string, typeof SCHEMA_RELATIONS> = {};
    for (const rel of SCHEMA_RELATIONS) {
      if (!map[rel.toTable]) map[rel.toTable] = [];
      map[rel.toTable].push(rel);
    }
    return map;
  }, []);

  const outgoingRelationsMap = useMemo(() => {
    const map: Record<string, typeof SCHEMA_RELATIONS> = {};
    for (const rel of SCHEMA_RELATIONS) {
      if (!map[rel.fromTable]) map[rel.fromTable] = [];
      map[rel.fromTable].push(rel);
    }
    return map;
  }, []);

  const filteredRelations = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return SCHEMA_RELATIONS.filter((rel) => {
      if (domainFilter !== "all") {
        const fromTable = SCHEMA_TABLES.find((t) => t.name === rel.fromTable);
        const toTable = SCHEMA_TABLES.find((t) => t.name === rel.toTable);
        if (
          fromTable?.domain !== domainFilter &&
          toTable?.domain !== domainFilter
        ) {
          return false;
        }
      }
      if (!q) return true;
      return (
        rel.fromTable.toLowerCase().includes(q) ||
        rel.fromColumn.toLowerCase().includes(q) ||
        rel.toTable.toLowerCase().includes(q) ||
        rel.label.toLowerCase().includes(q) ||
        rel.onDelete.toLowerCase().includes(q)
      );
    });
  }, [domainFilter, searchQuery]);

  const domainCounts = useMemo(() => {
    const map: Record<string, number> = { all: SCHEMA_TABLES.length };
    for (const d of SCHEMA_DOMAIN_ORDER) {
      map[d] = SCHEMA_TABLES.filter((t) => t.domain === d).length;
    }
    return map;
  }, []);

  const allExpanded =
    filteredTables.length > 0 &&
    filteredTables.every((t) => expandedTables[t.name]);

  const handleToggleAll = () => {
    if (allExpanded) {
      setExpandedTables({});
    } else {
      const next: Record<string, boolean> = {};
      for (const t of filteredTables) {
        next[t.name] = true;
      }
      setExpandedTables(next);
    }
  };

  const handleToggleTable = (tableName: string) => {
    setExpandedTables((prev) => ({
      ...prev,
      [tableName]: !prev[tableName],
    }));
  };

  const handleJumpToTable = (tableName: string) => {
    const targetTable = SCHEMA_TABLES.find((t) => t.name === tableName);
    if (!targetTable) return;

    if (viewMode !== "domains") {
      setViewMode("domains");
    }
    if (domainFilter !== "all" && targetTable.domain !== domainFilter) {
      setDomainFilter("all");
    }
    if (searchQuery.trim()) {
      setSearchQuery("");
    }

    setExpandedTables((prev) => ({ ...prev, [tableName]: true }));
    setHighlightedTable(tableName);

    window.setTimeout(() => {
      const el = document.getElementById(`schema-table-${tableName}`);
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "center" });
      }
    }, 80);

    window.setTimeout(() => {
      setHighlightedTable((curr) => (curr === tableName ? null : curr));
    }, 2200);
  };

  const handleCopyMermaid = async () => {
    try {
      await navigator.clipboard.writeText(generateMermaidErDiagram());
      setCopiedMermaid(true);
      sweetAlertToast("success", "คัดลอกโค้ด Mermaid ER-Diagram (19 ตาราง) แล้ว");
      window.setTimeout(() => setCopiedMermaid(false), 1800);
    } catch {
      sweetAlertToast("error", "ไม่สามารถคัดลอกโค้ด Mermaid ได้");
    }
  };

  return (
    <div className="space-y-5">
      {/* Clean Filter & Mode Bar (design.md surface card) */}
      <div className="bg-white dark:bg-slate-900 rounded-[14px] border border-[#e2e8f0] dark:border-slate-800 p-4 shadow-[0_1px_3px_0_rgba(15,23,42,0.04),0_1px_2px_-1px_rgba(15,23,42,0.02)] space-y-3.5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          {/* Search Input */}
          <div className="relative flex-1 max-w-md">
            <Search
              size={15}
              strokeWidth={1.75}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-[#94a3b8] pointer-events-none"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ค้นหาชื่อตาราง, คอลัมน์ หรือคำอธิบาย (เช่น documents, sha256)..."
              className="w-full pl-9 pr-3 py-2 bg-[#f8fafc] dark:bg-slate-800 border border-[#e2e8f0] dark:border-slate-700 rounded-[10px] text-xs sm:text-[13px] text-[#0f172a] dark:text-slate-100 placeholder:text-[#94a3b8] focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-[#0284c7] transition-all"
            />
          </div>

          {/* View Switcher & Utilities */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center p-1 rounded-[10px] bg-[#f1f5f9] dark:bg-slate-800 border border-[#e2e8f0] dark:border-slate-700">
              <button
                type="button"
                onClick={() => setViewMode("domains")}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[7px] text-xs font-semibold transition-all cursor-pointer ${
                  viewMode === "domains"
                    ? "bg-white dark:bg-slate-900 text-[#0284c7] dark:text-sky-400 shadow-xs"
                    : "text-[#64748b] dark:text-slate-400 hover:text-[#0f172a] dark:hover:text-white"
                }`}
              >
                <LayoutGrid size={14} strokeWidth={1.75} />
                <span>กลุ่มตาราง ({filteredTables.length})</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode("relations")}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[7px] text-xs font-semibold transition-all cursor-pointer ${
                  viewMode === "relations"
                    ? "bg-white dark:bg-slate-900 text-[#0284c7] dark:text-sky-400 shadow-xs"
                    : "text-[#64748b] dark:text-slate-400 hover:text-[#0f172a] dark:hover:text-white"
                }`}
              >
                <GitFork size={14} strokeWidth={1.75} />
                <span>ตารางความสัมพันธ์ ({filteredRelations.length})</span>
              </button>
            </div>

            {viewMode === "domains" && filteredTables.length > 0 && (
              <button
                type="button"
                onClick={handleToggleAll}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-[10px] border border-[#e2e8f0] dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-[#f8fafc] dark:hover:bg-slate-750 text-xs font-medium text-[#334155] dark:text-slate-200 transition-colors cursor-pointer shadow-2xs"
              >
                <ChevronsUpDown size={14} strokeWidth={1.75} className="text-[#64748b]" />
                <span>{allExpanded ? "ย่อคอลัมน์ทั้งหมด" : "ขยายคอลัมน์ทั้งหมด"}</span>
              </button>
            )}

            <motion.button
              type="button"
              whileTap={{ scale: 0.98 }}
              onClick={handleCopyMermaid}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-[10px] border border-[#e2e8f0] dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-[#f8fafc] dark:hover:bg-slate-750 text-xs font-semibold text-[#334155] dark:text-slate-200 transition-colors cursor-pointer shadow-2xs"
              title="คัดลอกโครงสร้างฐานข้อมูลเป็นโค้ด Mermaid erDiagram"
            >
              {copiedMermaid ? (
                <Check size={14} strokeWidth={2} className="text-[#10b981]" />
              ) : (
                <Copy size={14} strokeWidth={1.75} className="text-[#0284c7]" />
              )}
              <span>{copiedMermaid ? "คัดลอก Mermaid แล้ว" : "คัดลอก Mermaid ER"}</span>
            </motion.button>
          </div>
        </div>

        {/* Notion-style Domain Filter Pills */}
        <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-[#f1f5f9] dark:border-slate-800">
          <button
            type="button"
            onClick={() => setDomainFilter("all")}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border transition-all cursor-pointer ${
              domainFilter === "all"
                ? "bg-[#0284c7] text-white border-[#0284c7] shadow-2xs"
                : "bg-[#f8fafc] dark:bg-slate-800 text-[#334155] dark:text-slate-300 border-[#e2e8f0] dark:border-slate-700 hover:border-[#cbd5e1]"
            }`}
          >
            <span>ทุกกลุ่มโดเมน</span>
            <span
              className={`font-mono text-[10px] px-1.5 rounded-full ${
                domainFilter === "all"
                  ? "bg-white/20 text-white"
                  : "bg-slate-200/70 dark:bg-slate-700 text-[#64748b] dark:text-slate-300"
              }`}
            >
              {domainCounts.all}
            </span>
          </button>

          {SCHEMA_DOMAIN_ORDER.map((domainId) => {
            const meta = SCHEMA_DOMAINS[domainId];
            const active = domainFilter === domainId;
            return (
              <button
                key={domainId}
                type="button"
                onClick={() => setDomainFilter(domainId)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border transition-all cursor-pointer ${
                  active
                    ? `${meta.badgeBg} ${meta.badgeText} ${meta.badgeBorder} ring-2 ring-sky-500/20 font-semibold`
                    : "bg-white dark:bg-slate-900 text-[#64748b] dark:text-slate-400 border-[#e2e8f0] dark:border-slate-700 hover:bg-[#f8fafc] dark:hover:bg-slate-800"
                }`}
              >
                <span
                  className="w-2 h-2 rounded-full shrink-0"
                  style={{ backgroundColor: meta.accentHex }}
                />
                <span>{meta.shortLabel}</span>
                <span className="font-mono text-[10px] opacity-75">
                  {domainCounts[domainId]}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* VIEW 1: CLEAN DOMAIN-GROUPED VISUAL ER CARDS */}
      {viewMode === "domains" && (
        <div className="space-y-5">
          {filteredTables.length === 0 ? (
            <div className="bg-white dark:bg-slate-900 rounded-[14px] border border-[#e2e8f0] dark:border-slate-800 p-10 text-center text-sm text-[#64748b]">
              ไม่พบตารางหรือคอลัมน์ที่ตรงกับคำค้นหา &ldquo;{searchQuery}&rdquo;
            </div>
          ) : (
            SCHEMA_DOMAIN_ORDER.map((domainId) => {
              const tables = tablesByDomain[domainId];
              if (!tables || tables.length === 0) return null;

              const domain = SCHEMA_DOMAINS[domainId];
              const domainTableSet = new Set(tables.map((t) => t.name));
              const domainRelations = SCHEMA_RELATIONS.filter((r) =>
                domainTableSet.has(r.fromTable),
              );

              return (
                <section
                  key={domainId}
                  className="bg-white dark:bg-slate-900 rounded-[14px] border border-[#e2e8f0] dark:border-slate-800 shadow-[0_1px_3px_0_rgba(15,23,42,0.04),0_1px_2px_-1px_rgba(15,23,42,0.02)] overflow-hidden"
                >
                  {/* Domain Section Header */}
                  <div
                    className={`px-5 py-3.5 border-b border-[#e2e8f0] dark:border-slate-800 ${domain.headerBg} flex flex-col sm:flex-row sm:items-center justify-between gap-2`}
                    style={{ borderLeft: `4px solid ${domain.accentHex}` }}
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-sm sm:text-base font-bold text-[#0f172a] dark:text-white">
                          {domain.label}
                        </h2>
                        <span className="font-mono text-[11px] font-semibold px-2 py-0.5 rounded-full bg-white/85 dark:bg-slate-900/80 text-[#334155] dark:text-slate-300 border border-[#e2e8f0]/80 dark:border-slate-700">
                          {tables.length} ตาราง
                        </span>
                      </div>
                      <p className="text-xs text-[#475569] dark:text-slate-300 mt-0.5">
                        {domain.description}
                      </p>
                    </div>
                  </div>

                  {/* Visual ER Relationship Flow Summary Strip */}
                  {domainRelations.length > 0 && (
                    <div className="px-5 py-2.5 bg-[#f8fafc] dark:bg-slate-800/40 border-b border-[#f1f5f9] dark:border-slate-800 flex flex-wrap items-center gap-2">
                      <span className="text-[11px] font-semibold text-[#64748b] dark:text-slate-400 inline-flex items-center gap-1 mr-1">
                        <GitFork size={12} strokeWidth={1.75} className="text-[#0284c7]" />
                        ความสัมพันธ์ในกลุ่ม:
                      </span>
                      {domainRelations.map((rel) => (
                        <div
                          key={rel.id}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-[8px] bg-white dark:bg-slate-900 border border-[#e2e8f0] dark:border-slate-700 text-[11px] shadow-2xs"
                        >
                          <button
                            type="button"
                            onClick={() => handleJumpToTable(rel.toTable)}
                            className="font-mono font-semibold text-[#0f172a] dark:text-slate-100 hover:text-[#0284c7] dark:hover:text-sky-400 cursor-pointer transition-colors"
                            title={`ไปยังตาราง ${rel.toTable}`}
                          >
                            {rel.toTable}
                          </button>
                          <span className="font-mono text-[10px] px-1 py-0.2 rounded bg-[#f1f5f9] dark:bg-slate-800 text-[#64748b] dark:text-slate-400">
                            {rel.cardinality}
                          </span>
                          <ArrowRight size={11} className="text-[#0284c7] shrink-0" />
                          <button
                            type="button"
                            onClick={() => handleJumpToTable(rel.fromTable)}
                            className="font-mono font-semibold text-[#0369a1] dark:text-sky-300 hover:underline cursor-pointer"
                            title={`คอลัมน์ FK: ${rel.fromColumn} (${rel.label})`}
                          >
                            {rel.fromTable}
                          </button>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Clean Entity Cards Grid */}
                  <div className="p-4 sm:p-5 grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
                    {tables.map((table) => {
                      const isExpanded = Boolean(expandedTables[table.name]);
                      const isHighlighted = highlightedTable === table.name;
                      const rowCount = tableCounts[table.name];
                      const pkCols = table.columns.filter((c) => c.isPk);
                      const fkCols = table.columns.filter((c) => c.isFk);
                      const uqCols = table.columns.filter(
                        (c) => c.isUnique && !c.isPk,
                      );
                      const incoming = incomingRelationsMap[table.name] || [];
                      const outgoing = outgoingRelationsMap[table.name] || [];

                      return (
                        <div
                          key={table.name}
                          id={`schema-table-${table.name}`}
                          className={`scroll-mt-24 rounded-[12px] border bg-white dark:bg-slate-900 transition-all duration-200 overflow-hidden ${
                            isHighlighted
                              ? "border-[#0284c7] ring-4 ring-sky-500/20 shadow-[0_10px_15px_-3px_rgba(2,132,199,0.12)]"
                              : "border-[#e2e8f0] dark:border-slate-800 hover:border-[#cbd5e1] dark:hover:border-slate-700 shadow-[0_1px_3px_0_rgba(15,23,42,0.04)]"
                          }`}
                        >
                          {/* Card Top Info */}
                          <div className="p-4 space-y-2.5">
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0">
                                <div className="flex flex-wrap items-center gap-2">
                                  <Database
                                    size={14}
                                    strokeWidth={1.75}
                                    style={{ color: domain.accentHex }}
                                    className="shrink-0"
                                  />
                                  <h3 className="font-mono text-sm font-bold text-[#0f172a] dark:text-white truncate">
                                    {table.name}
                                  </h3>
                                  {table.softDelete && (
                                    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[10px] font-semibold bg-[#fffbeb] dark:bg-amber-950/60 text-[#b45309] dark:text-amber-300 border border-[#fde68a] dark:border-amber-800">
                                      <Trash2 size={10} strokeWidth={2} />
                                      Soft Delete
                                    </span>
                                  )}
                                </div>
                                <p className="text-xs font-semibold text-[#0284c7] dark:text-sky-400 mt-0.5">
                                  {table.thaiTitle}
                                </p>
                              </div>

                              <div className="flex items-center gap-1.5 shrink-0">
                                {typeof rowCount === "number" && (
                                  <span className="font-mono text-[11px] font-semibold px-2 py-0.5 rounded-full bg-[#f8fafc] dark:bg-slate-800 text-[#334155] dark:text-slate-300 border border-[#e2e8f0] dark:border-slate-700">
                                    {rowCount.toLocaleString("th-TH")} แถว
                                  </span>
                                )}
                              </div>
                            </div>

                            <p className="text-xs text-[#64748b] dark:text-slate-400 leading-relaxed">
                              {table.description}
                            </p>

                            {/* Key & Foreign Key Summary Pills */}
                            <div className="flex flex-wrap items-center gap-1.5 pt-1">
                              {pkCols.map((col) => (
                                <span
                                  key={col.name}
                                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[6px] bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border border-amber-200/80 dark:border-amber-800 font-mono text-[11px] font-semibold"
                                >
                                  <KeyRound size={10} strokeWidth={2.2} />
                                  {col.name}
                                </span>
                              ))}

                              {uqCols.map((col) => (
                                <span
                                  key={col.name}
                                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[6px] bg-[#f3e8ff] dark:bg-purple-950/60 text-[#7e22ce] dark:text-purple-300 border border-[#e9d5ff] dark:border-purple-800 font-mono text-[11px] font-medium"
                                >
                                  <span className="text-[9px] font-bold">UQ</span>
                                  {col.name}
                                </span>
                              ))}

                              {fkCols.map((col) =>
                                col.references ? (
                                  <button
                                    key={col.name}
                                    type="button"
                                    onClick={() =>
                                      handleJumpToTable(col.references!.table)
                                    }
                                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[6px] bg-[#e0f2fe]/80 dark:bg-sky-950/60 hover:bg-[#e0f2fe] dark:hover:bg-sky-900/70 text-[#0369a1] dark:text-sky-300 border border-[#bae6fd] dark:border-sky-800 font-mono text-[11px] font-medium transition-colors cursor-pointer"
                                    title={`Foreign Key ไปยัง ${col.references.table}.${col.references.column} (ON DELETE ${col.references.onDelete})`}
                                  >
                                    <Link2 size={10} strokeWidth={2.2} />
                                    <span>{col.name}</span>
                                    <ArrowRight size={9} />
                                    <span className="font-bold">
                                      {col.references.table}
                                    </span>
                                  </button>
                                ) : null,
                              )}

                              {outgoing.length === 0 && incoming.length === 0 && (
                                <span className="inline-flex items-center px-2 py-0.5 rounded-[6px] bg-[#f1f5f9] dark:bg-slate-800 text-[#64748b] dark:text-slate-400 border border-[#e2e8f0] dark:border-slate-700 text-[10px] font-medium">
                                  ตารางอิสระ (Standalone)
                                </span>
                              )}
                            </div>

                            {/* Incoming references quick strip */}
                            {incoming.length > 0 && (
                              <div className="flex flex-wrap items-center gap-1.5 pt-1 text-[11px] text-[#64748b] dark:text-slate-400">
                                <span className="inline-flex items-center gap-1 font-medium">
                                  <ArrowLeft
                                    size={11}
                                    className="text-[#10b981]"
                                  />
                                  ถูกอ้างอิงโดย:
                                </span>
                                {Array.from(
                                  new Set(incoming.map((r) => r.fromTable)),
                                ).map((childName) => (
                                  <button
                                    key={childName}
                                    type="button"
                                    onClick={() => handleJumpToTable(childName)}
                                    className="font-mono text-[10.5px] px-1.5 py-0.5 rounded bg-[#ecfdf5] dark:bg-emerald-950/40 text-[#047857] dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-800/70 hover:underline cursor-pointer"
                                  >
                                    {childName}
                                  </button>
                                ))}
                              </div>
                            )}
                          </div>

                          {/* Expandable Columns Footer Trigger */}
                          <button
                            type="button"
                            onClick={() => handleToggleTable(table.name)}
                            aria-expanded={isExpanded}
                            className="w-full px-4 py-2 bg-[#f8fafc] dark:bg-slate-800/50 hover:bg-[#f1f5f9] dark:hover:bg-slate-800 border-t border-[#f1f5f9] dark:border-slate-800 flex items-center justify-between text-xs font-medium text-[#334155] dark:text-slate-300 transition-colors cursor-pointer"
                          >
                            <span>
                              {isExpanded
                                ? "ซ่อนรายละเอียดคอลัมน์"
                                : `ดูคอลัมน์ทั้งหมด (${table.columns.length} คอลัมน์${table.indexes?.length ? ` · ${table.indexes.length} Indexes` : ""})`}
                            </span>
                            <ChevronDown
                              size={15}
                              strokeWidth={1.75}
                              className={`text-[#64748b] transition-transform duration-200 ${
                                isExpanded ? "rotate-180" : ""
                              }`}
                            />
                          </button>

                          {/* Expanded Column Table & Indexes */}
                          <AnimatePresence initial={false}>
                            {isExpanded && (
                              <motion.div
                                initial={{ height: 0, opacity: 0 }}
                                animate={{ height: "auto", opacity: 1 }}
                                exit={{ height: 0, opacity: 0 }}
                                transition={{ duration: 0.2 }}
                                className="overflow-hidden border-t border-[#e2e8f0] dark:border-slate-800"
                              >
                                {table.specialNotes &&
                                  table.specialNotes.length > 0 && (
                                    <div className="px-4 py-2.5 bg-[#fffbeb]/70 dark:bg-amber-950/30 border-b border-[#f1f5f9] dark:border-slate-800 space-y-1">
                                      {table.specialNotes.map((note, idx) => (
                                        <div
                                          key={idx}
                                          className="flex items-start gap-1.5 text-[11px] text-amber-800 dark:text-amber-300"
                                        >
                                          <Sparkles
                                            size={12}
                                            strokeWidth={2}
                                            className="shrink-0 mt-0.5 text-[#f59e0b]"
                                          />
                                          <span>{note}</span>
                                        </div>
                                      ))}
                                    </div>
                                  )}

                                <div className="overflow-x-auto">
                                  <table className="w-full text-left text-xs">
                                    <thead className="bg-[#f8fafc] dark:bg-slate-800/40 text-[#64748b] dark:text-slate-400 border-b border-[#e2e8f0] dark:border-slate-800 text-[11px]">
                                      <tr>
                                        <th className="py-2 px-3.5 font-semibold">
                                          คอลัมน์
                                        </th>
                                        <th className="py-2 px-3.5 font-semibold">
                                          ชนิดข้อมูล
                                        </th>
                                        <th className="py-2 px-3.5 font-semibold">
                                          คำอธิบาย
                                        </th>
                                      </tr>
                                    </thead>
                                    <tbody className="divide-y divide-[#f1f5f9] dark:divide-slate-800/80">
                                      {table.columns.map((col) => (
                                        <tr
                                          key={col.name}
                                          className="hover:bg-[#f8fafc] dark:hover:bg-slate-800/40 transition-colors"
                                        >
                                          <td className="py-2 px-3.5 align-top whitespace-nowrap">
                                            <div className="flex items-center gap-1.5">
                                              <span className="font-mono font-semibold text-[#0f172a] dark:text-slate-100">
                                                {col.name}
                                              </span>
                                              {col.isPk && (
                                                <span className="font-mono text-[9px] font-bold px-1 py-0.2 rounded bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300">
                                                  PK
                                                </span>
                                              )}
                                              {col.isFk && (
                                                <span className="font-mono text-[9px] font-bold px-1 py-0.2 rounded bg-[#e0f2fe] text-[#0369a1] dark:bg-sky-950 dark:text-sky-300">
                                                  FK
                                                </span>
                                              )}
                                              {col.isUnique && !col.isPk && (
                                                <span className="font-mono text-[9px] font-bold px-1 py-0.2 rounded bg-[#f3e8ff] text-[#7e22ce] dark:bg-purple-950 dark:text-purple-300">
                                                  UQ
                                                </span>
                                              )}
                                            </div>
                                          </td>
                                          <td className="py-2 px-3.5 align-top whitespace-nowrap">
                                            <span className="font-mono text-[11px] text-[#334155] dark:text-slate-300 block">
                                              {col.type}
                                            </span>
                                            <span className="font-mono text-[10px] text-[#94a3b8]">
                                              {col.nullable ? "NULL" : "NOT NULL"}
                                              {col.defaultValue
                                                ? ` · ${col.defaultValue}`
                                                : ""}
                                            </span>
                                          </td>
                                          <td className="py-2 px-3.5 align-top text-[#475569] dark:text-slate-300">
                                            <span>{col.description}</span>
                                            {col.references && (
                                              <button
                                                type="button"
                                                onClick={() =>
                                                  handleJumpToTable(
                                                    col.references!.table,
                                                  )
                                                }
                                                className="block mt-0.5 font-mono text-[10.5px] text-[#0284c7] dark:text-sky-400 hover:underline cursor-pointer"
                                              >
                                                → {col.references.table}.
                                                {col.references.column} (ON DELETE{" "}
                                                {col.references.onDelete})
                                              </button>
                                            )}
                                          </td>
                                        </tr>
                                      ))}
                                    </tbody>
                                  </table>
                                </div>

                                {table.indexes && table.indexes.length > 0 && (
                                  <div className="px-3.5 py-2.5 bg-[#f8fafc] dark:bg-slate-800/30 border-t border-[#f1f5f9] dark:border-slate-800 flex flex-wrap items-center gap-1.5">
                                    <span className="text-[10.5px] font-semibold text-[#64748b] dark:text-slate-400 mr-1">
                                      Indexes:
                                    </span>
                                    {table.indexes.map((idx) => (
                                      <span
                                        key={idx.name}
                                        className="font-mono text-[10px] px-2 py-0.5 rounded bg-white dark:bg-slate-900 border border-[#e2e8f0] dark:border-slate-700 text-[#334155] dark:text-slate-300"
                                      >
                                        {idx.unique ? "UNIQUE " : ""}
                                        ({idx.columns.join(", ")})
                                      </span>
                                    ))}
                                  </div>
                                )}
                              </motion.div>
                            )}
                          </AnimatePresence>
                        </div>
                      );
                    })}
                  </div>
                </section>
              );
            })
          )}
        </div>
      )}

      {/* VIEW 2: RELATIONSHIPS MATRIX TABLE (design.md data-table-container) */}
      {viewMode === "relations" && (
        <div className="bg-white dark:bg-slate-900 rounded-[14px] border border-[#e2e8f0] dark:border-slate-800 shadow-[0_1px_3px_0_rgba(15,23,42,0.04),0_1px_2px_-1px_rgba(15,23,42,0.02)] overflow-hidden">
          <div className="px-5 py-3.5 border-b border-[#e2e8f0] dark:border-slate-800 bg-[#f8fafc] dark:bg-slate-800/50 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-[#0f172a] dark:text-white">
                สรุปเส้นความสัมพันธ์ทั้งหมด (Foreign Key Relationships)
              </h2>
              <p className="text-xs text-[#64748b] dark:text-slate-400">
                คลิกชื่อตารางใดก็ได้เพื่อเปิดดูรายละเอียดคอลัมน์ในหน้ากลุ่มตาราง
              </p>
            </div>
            <span className="font-mono text-xs text-[#64748b] dark:text-slate-400">
              แสดง {filteredRelations.length} / {SCHEMA_RELATIONS.length} ความสัมพันธ์
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#f8fafc] dark:bg-slate-800/40 text-[#64748b] dark:text-slate-400 border-b border-[#e2e8f0] dark:border-slate-800 text-[11px]">
                <tr>
                  <th className="py-2.5 px-4 font-semibold">ตารางแม่ (Parent / 1)</th>
                  <th className="py-2.5 px-4 font-semibold text-center">รูปแบบ</th>
                  <th className="py-2.5 px-4 font-semibold">ตารางลูก (Child / N)</th>
                  <th className="py-2.5 px-4 font-semibold">คอลัมน์ FK</th>
                  <th className="py-2.5 px-4 font-semibold">กฎเมื่อลบ (ON DELETE)</th>
                  <th className="py-2.5 px-4 font-semibold">ความหมาย</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#f1f5f9] dark:divide-slate-800">
                {filteredRelations.length === 0 ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="py-10 text-center text-sm text-[#64748b]"
                    >
                      ไม่พบความสัมพันธ์ที่ตรงกับเงื่อนไขค้นหา
                    </td>
                  </tr>
                ) : (
                  filteredRelations.map((rel) => (
                    <tr
                      key={rel.id}
                      className="hover:bg-[#f8fafc] dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <td className="py-2.5 px-4 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => handleJumpToTable(rel.toTable)}
                          className="font-mono font-semibold text-[#0f172a] dark:text-white hover:text-[#0284c7] dark:hover:text-sky-400 cursor-pointer"
                        >
                          {rel.toTable}
                        </button>
                        <span className="font-mono text-[10px] text-[#94a3b8] ml-1">
                          .{rel.toColumn}
                        </span>
                      </td>
                      <td className="py-2.5 px-4 text-center whitespace-nowrap">
                        <span className="inline-flex items-center gap-1 font-mono text-[10.5px] font-semibold px-2 py-0.5 rounded-full bg-[#f1f5f9] dark:bg-slate-800 text-[#334155] dark:text-slate-300">
                          {rel.cardinality}
                          <ArrowRight size={10} className="text-[#0284c7]" />
                        </span>
                      </td>
                      <td className="py-2.5 px-4 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => handleJumpToTable(rel.fromTable)}
                          className="font-mono font-semibold text-[#0369a1] dark:text-sky-300 hover:underline cursor-pointer"
                        >
                          {rel.fromTable}
                        </button>
                      </td>
                      <td className="py-2.5 px-4 font-mono text-[11px] text-[#334155] dark:text-slate-300 whitespace-nowrap">
                        {rel.fromColumn}
                      </td>
                      <td className="py-2.5 px-4 whitespace-nowrap">
                        <span
                          className={`font-mono text-[10px] font-semibold px-2 py-0.5 rounded-full border ${ON_DELETE_BADGE_CLASS[rel.onDelete]}`}
                        >
                          {rel.onDelete}
                        </span>
                      </td>
                      <td className="py-2.5 px-4 text-[#475569] dark:text-slate-300">
                        {rel.label}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Enums & Database Trigger Reference Section */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* PostgreSQL Enums */}
        <div className="lg:col-span-7 bg-white dark:bg-slate-900 rounded-[14px] border border-[#e2e8f0] dark:border-slate-800 p-5 shadow-[0_1px_3px_0_rgba(15,23,42,0.04)] space-y-4">
          <div className="flex items-center gap-2.5 border-b border-[#f1f5f9] dark:border-slate-800 pb-3">
            <div className="w-8 h-8 rounded-[10px] bg-[#f3e8ff] dark:bg-purple-950/60 text-[#7e22ce] dark:text-purple-300 border border-[#e9d5ff] dark:border-purple-800/70 flex items-center justify-center">
              <Layers size={16} strokeWidth={1.75} />
            </div>
            <div>
              <h3 className="text-sm font-bold text-[#0f172a] dark:text-white">
                PostgreSQL Custom Enums ({SCHEMA_ENUMS.length})
              </h3>
              <p className="text-xs text-[#64748b] dark:text-slate-400">
                ชนิดข้อมูลแบบกำหนดค่าคงที่ใน prisma/schema.prisma
              </p>
            </div>
          </div>

          <div className="space-y-3">
            {SCHEMA_ENUMS.map((en) => (
              <div
                key={en.name}
                className="p-3.5 rounded-[10px] bg-[#f8fafc] dark:bg-slate-800/50 border border-[#e2e8f0] dark:border-slate-800 space-y-2"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold text-[#0f172a] dark:text-white">
                      {en.name}
                    </span>
                    <span className="text-xs font-medium text-[#64748b] dark:text-slate-400">
                      ({en.thaiTitle})
                    </span>
                  </div>
                  <span className="font-mono text-[10px] text-[#94a3b8]">
                    {en.values.length} ค่า
                  </span>
                </div>
                <p className="text-xs text-[#64748b] dark:text-slate-400">
                  {en.description}
                </p>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {en.values.map((v) => (
                    <span
                      key={v.value}
                      title={v.label}
                      className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] border ${ENUM_TONE_CLASS[v.tone]}`}
                    >
                      <span className="font-mono font-semibold">{v.value}</span>
                      <span className="opacity-75 text-[10px]">· {v.label}</span>
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* PostgreSQL Trigger & Integrity Rules */}
        <div className="lg:col-span-5 bg-white dark:bg-slate-900 rounded-[14px] border border-[#e2e8f0] dark:border-slate-800 p-5 shadow-[0_1px_3px_0_rgba(15,23,42,0.04)] space-y-3.5 flex flex-col">
          <div className="flex items-center gap-2.5 border-b border-[#f1f5f9] dark:border-slate-800 pb-3">
            <div className="w-8 h-8 rounded-[10px] bg-[#ecfdf5] dark:bg-emerald-950/60 text-[#10b981] dark:text-emerald-400 border border-emerald-200/80 dark:border-emerald-800/70 flex items-center justify-center">
              <ShieldCheck size={16} strokeWidth={1.75} />
            </div>
            <div>
              <h3 className="text-sm font-bold text-[#0f172a] dark:text-white">
                Database Trigger & Integrity
              </h3>
              <p className="text-xs text-[#64748b] dark:text-slate-400">
                กฎความถูกต้องระดับฐานข้อมูล PostgreSQL
              </p>
            </div>
          </div>

          <p className="text-xs text-[#334155] dark:text-slate-300 leading-relaxed">
            ตาราง{" "}
            <code className="font-mono text-[11px] px-1.5 py-0.5 rounded bg-[#f1f5f9] dark:bg-slate-800 text-[#0369a1] dark:text-sky-300">
              welcome_popups
            </code>{" "}
            ใช้ PL/pgSQL Trigger เพื่อบังคับให้เปิดใช้งานป๊อปอัปหน้าแรกได้ทีละ 1 ชุดโดยอัตโนมัติเมื่อมีการสั่ง{" "}
            <code className="font-mono text-[11px]">is_active = TRUE</code>:
          </p>

          <CodeBlock
            code={WELCOME_POPUP_TRIGGER_SQL}
            language="sql"
            title="trg_single_active_welcome_popup"
            toastMessage="คัดลอก SQL Trigger เรียบร้อยแล้ว"
            maxHeightClass="max-h-[290px]"
          />
        </div>
      </div>
    </div>
  );
}

