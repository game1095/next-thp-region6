"use client";

import React, { useMemo, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Search,
  ZoomIn,
  ZoomOut,
  Maximize2,
  Minimize2,
  RotateCcw,
  KeyRound,
  Link2,
  Table2,
  Network,
  Copy,
  Check,
  Columns3,
  Tag,
  Layers,
  ShieldCheck,
  Database,
  ArrowRight,
  ArrowLeft,
  Info,
  Sparkles,
  Trash2,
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
  type SchemaRelation,
  type SchemaTable,
} from "./schemaData";

interface ErDiagramViewProps {
  tableCounts: Record<string, number>;
}

const CARD_WIDTH = 272;
const CANVAS_WIDTH = 1780;
const CANVAS_HEIGHT = 1520;

function getVisibleColumns(table: SchemaTable, showAllColumns: boolean) {
  if (showAllColumns) return table.columns;
  const priorityCols = table.columns.filter(
    (c) => c.isPk || c.isFk || c.isUnique,
  );
  if (priorityCols.length >= 4) return priorityCols;
  const extras = table.columns
    .filter((c) => !priorityCols.includes(c))
    .slice(0, Math.max(0, 4 - priorityCols.length));
  return [...priorityCols, ...extras];
}

function estimateCardHeight(table: SchemaTable, showAllColumns: boolean): number {
  const visible = getVisibleColumns(table, showAllColumns);
  const hiddenCount = table.columns.length - visible.length;
  const headerH = 50;
  const rowsH = visible.length * 25;
  const footerH = hiddenCount > 0 ? 28 : 8;
  return headerH + rowsH + footerH;
}

interface AnchorPoint {
  x: number;
  y: number;
  side: "left" | "right" | "top" | "bottom";
}

function computeEdgeGeometry(
  fromPos: { x: number; y: number },
  fromH: number,
  toPos: { x: number; y: number },
  toH: number,
  pairIndex: number,
  pairTotal: number,
): { start: AnchorPoint; end: AnchorPoint; path: string; midX: number; midY: number } {
  const fromCx = fromPos.x + CARD_WIDTH / 2;
  const fromCy = fromPos.y + fromH / 2;
  const toCx = toPos.x + CARD_WIDTH / 2;
  const toCy = toPos.y + toH / 2;

  const dx = toCx - fromCx;
  const dy = toCy - fromCy;

  const offset =
    pairTotal > 1 ? (pairIndex - (pairTotal - 1) / 2) * 24 : 0;

  let start: AnchorPoint;
  let end: AnchorPoint;

  if (Math.abs(dx) >= Math.abs(dy) * 0.78) {
    if (dx >= 0) {
      start = { x: fromPos.x + CARD_WIDTH, y: fromCy + offset, side: "right" };
      end = { x: toPos.x, y: toCy + offset, side: "left" };
    } else {
      start = { x: fromPos.x, y: fromCy + offset, side: "left" };
      end = { x: toPos.x + CARD_WIDTH, y: toCy + offset, side: "right" };
    }
  } else if (dy >= 0) {
    start = { x: fromCx + offset, y: fromPos.y + fromH, side: "bottom" };
    end = { x: toCx + offset, y: toPos.y, side: "top" };
  } else {
    start = { x: fromCx + offset, y: fromPos.y, side: "top" };
    end = { x: toCx + offset, y: toPos.y + toH, side: "bottom" };
  }

  const dist = Math.hypot(end.x - start.x, end.y - start.y);
  const curve = Math.min(130, Math.max(42, dist * 0.34));

  const cp1 = {
    x:
      start.side === "right"
        ? start.x + curve
        : start.side === "left"
          ? start.x - curve
          : start.x,
    y:
      start.side === "bottom"
        ? start.y + curve
        : start.side === "top"
          ? start.y - curve
          : start.y,
  };

  const cp2 = {
    x:
      end.side === "right"
        ? end.x + curve
        : end.side === "left"
          ? end.x - curve
          : end.x,
    y:
      end.side === "bottom"
        ? end.y + curve
        : end.side === "top"
          ? end.y - curve
          : end.y,
  };

  const path = `M ${start.x} ${start.y} C ${cp1.x} ${cp1.y}, ${cp2.x} ${cp2.y}, ${end.x} ${end.y}`;

  // Cubic Bezier midpoint at t = 0.5
  const midX = 0.125 * start.x + 0.375 * cp1.x + 0.375 * cp2.x + 0.125 * end.x;
  const midY = 0.125 * start.y + 0.375 * cp1.y + 0.375 * cp2.y + 0.125 * end.y;

  return { start, end, path, midX, midY };
}

function renderCrowsFootMarkers(
  start: AnchorPoint,
  end: AnchorPoint,
  cardinality: SchemaRelation["cardinality"],
  stroke: string,
  strokeWidth: number,
) {
  // Crow's foot at start (N side / child FK table)
  const dirX = start.side === "right" ? 1 : start.side === "left" ? -1 : 0;
  const dirY = start.side === "bottom" ? 1 : start.side === "top" ? -1 : 0;
  const perpX = -dirY;
  const perpY = dirX;

  const footLen = 11;
  const footSpread = 6;
  const baseStartX = start.x + dirX * footLen;
  const baseStartY = start.y + dirY * footLen;

  // Parent "1" / "0..1" marker at end (toTable)
  const endDirX = end.side === "right" ? 1 : end.side === "left" ? -1 : 0;
  const endDirY = end.side === "bottom" ? 1 : end.side === "top" ? -1 : 0;
  const endPerpX = -endDirY;
  const endPerpY = endDirX;

  const tickX = end.x + endDirX * 8;
  const tickY = end.y + endDirY * 8;
  const circleX = end.x + endDirX * 16;
  const circleY = end.y + endDirY * 16;

  return (
    <g>
      {/* Crow's foot (Many side) */}
      <line
        x1={baseStartX}
        y1={baseStartY}
        x2={start.x + perpX * footSpread}
        y2={start.y + perpY * footSpread}
        stroke={stroke}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
      />
      <line
        x1={baseStartX}
        y1={baseStartY}
        x2={start.x - perpX * footSpread}
        y2={start.y - perpY * footSpread}
        stroke={stroke}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
      />
      {/* Mandatory / Optional One side */}
      <line
        x1={tickX + endPerpX * 5.5}
        y1={tickY + endPerpY * 5.5}
        x2={tickX - endPerpX * 5.5}
        y2={tickY - endPerpY * 5.5}
        stroke={stroke}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
      />
      {cardinality === "0..1:N" ? (
        <circle
          cx={circleX}
          cy={circleY}
          r={3.5}
          fill="#ffffff"
          stroke={stroke}
          strokeWidth={strokeWidth}
        />
      ) : (
        <line
          x1={circleX + endPerpX * 5.5}
          y1={circleY + endPerpY * 5.5}
          x2={circleX - endPerpX * 5.5}
          y2={circleY - endPerpY * 5.5}
          stroke={stroke}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
        />
      )}
    </g>
  );
}

const ENUM_TONE_CLASS: Record<string, string> = {
  slate: "bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700",
  sky: "bg-[#e0f2fe] text-[#0369a1] border-[#bae6fd] dark:bg-sky-950/70 dark:text-sky-300 dark:border-sky-800",
  amber: "bg-[#fef3c7] text-[#b45309] border-[#fde68a] dark:bg-amber-950/70 dark:text-amber-300 dark:border-amber-800",
  orange: "bg-[#ffedd5] text-[#c2410c] border-[#fed7aa] dark:bg-orange-950/70 dark:text-orange-300 dark:border-orange-800",
  rose: "bg-[#fef2f2] text-[#dc2626] border-rose-200 dark:bg-rose-950/70 dark:text-rose-300 dark:border-rose-800",
  purple: "bg-[#f3e8ff] text-[#7e22ce] border-[#e9d5ff] dark:bg-purple-950/70 dark:text-purple-300 dark:border-purple-800",
  emerald: "bg-[#ecfdf5] text-[#047857] border-emerald-200 dark:bg-emerald-950/70 dark:text-emerald-300 dark:border-emerald-800",
};

export default function ErDiagramView({ tableCounts }: ErDiagramViewProps) {
  const [viewMode, setViewMode] = useState<"diagram" | "dictionary">("diagram");
  const [domainFilter, setDomainFilter] = useState<SchemaDomainId | "all">("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedTableName, setSelectedTableName] = useState<string>("documents");
  const [hoveredTableName, setHoveredTableName] = useState<string | null>(null);
  const [showAllColumns, setShowAllColumns] = useState(false);
  const [showRelationLabels, setShowRelationLabels] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [copiedMermaid, setCopiedMermaid] = useState(false);

  // Pan, zoom, and draggable node positions
  const [zoom, setZoom] = useState(0.68);
  const [pan, setPan] = useState({ x: 24, y: 20 });
  const [nodePositions, setNodePositions] = useState<
    Record<string, { x: number; y: number }>
  >(() =>
    Object.fromEntries(SCHEMA_TABLES.map((t) => [t.name, { ...t.position }])),
  );

  const canvasViewportRef = useRef<HTMLDivElement>(null);
  const dragStateRef = useRef<
    | {
        mode: "pan";
        startClientX: number;
        startClientY: number;
        origPanX: number;
        origPanY: number;
      }
    | {
        mode: "node";
        tableName: string;
        startClientX: number;
        startClientY: number;
        origX: number;
        origY: number;
      }
    | null
  >(null);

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

  const visibleTableSet = useMemo(
    () => new Set(filteredTables.map((t) => t.name)),
    [filteredTables],
  );

  const activeFocusTable = hoveredTableName || selectedTableName;

  const connectedTables = useMemo(() => {
    const set = new Set<string>();
    if (!activeFocusTable) return set;
    set.add(activeFocusTable);
    for (const rel of SCHEMA_RELATIONS) {
      if (rel.fromTable === activeFocusTable) set.add(rel.toTable);
      if (rel.toTable === activeFocusTable) set.add(rel.fromTable);
    }
    return set;
  }, [activeFocusTable]);

  const selectedTable = useMemo(
    () =>
      SCHEMA_TABLES.find((t) => t.name === selectedTableName) || SCHEMA_TABLES[0],
    [selectedTableName],
  );

  const selectedTableOutgoing = useMemo(
    () => SCHEMA_RELATIONS.filter((r) => r.fromTable === selectedTable.name),
    [selectedTable.name],
  );

  const selectedTableIncoming = useMemo(
    () => SCHEMA_RELATIONS.filter((r) => r.toTable === selectedTable.name),
    [selectedTable.name],
  );

  const visibleRelations = useMemo(() => {
    return SCHEMA_RELATIONS.filter(
      (r) => visibleTableSet.has(r.fromTable) && visibleTableSet.has(r.toTable),
    );
  }, [visibleTableSet]);

  // Group relations by unordered table pair so multi-FKs (created_by/updated_by) offset cleanly
  const pairMetaMap = useMemo(() => {
    const pairCounts = new Map<string, number>();
    const edgePairIndex = new Map<string, { idx: number; total: number }>();

    for (const rel of visibleRelations) {
      const key = [rel.fromTable, rel.toTable].sort().join("::");
      pairCounts.set(key, (pairCounts.get(key) || 0) + 1);
    }
    const running = new Map<string, number>();
    for (const rel of visibleRelations) {
      const key = [rel.fromTable, rel.toTable].sort().join("::");
      const idx = running.get(key) || 0;
      running.set(key, idx + 1);
      edgePairIndex.set(rel.id, { idx, total: pairCounts.get(key) || 1 });
    }
    return edgePairIndex;
  }, [visibleRelations]);

  const tableHeights = useMemo(() => {
    const map: Record<string, number> = {};
    for (const t of SCHEMA_TABLES) {
      map[t.name] = estimateCardHeight(t, showAllColumns);
    }
    return map;
  }, [showAllColumns]);

  const handleResetView = () => {
    setZoom(0.68);
    setPan({ x: 24, y: 20 });
    setNodePositions(
      Object.fromEntries(SCHEMA_TABLES.map((t) => [t.name, { ...t.position }])),
    );
    sweetAlertToast("info", "รีเซ็ตมุมมองและตำแหน่งแผนผัง ER-Diagram แล้ว");
  };

  const handleFitView = () => {
    const vp = canvasViewportRef.current;
    if (!vp) return;
    const vw = vp.clientWidth;
    const vh = vp.clientHeight;
    if (filteredTables.length === 0) return;

    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    for (const t of filteredTables) {
      const pos = nodePositions[t.name] || t.position;
      const h = tableHeights[t.name] || 180;
      minX = Math.min(minX, pos.x);
      minY = Math.min(minY, pos.y);
      maxX = Math.max(maxX, pos.x + CARD_WIDTH);
      maxY = Math.max(maxY, pos.y + h);
    }
    const contentW = maxX - minX + 80;
    const contentH = maxY - minY + 80;
    const nextZoom = Math.max(
      0.42,
      Math.min(1.05, Math.min(vw / contentW, vh / contentH)),
    );
    const nextPanX = (vw - contentW * nextZoom) / 2 - (minX - 40) * nextZoom;
    const nextPanY = (vh - contentH * nextZoom) / 2 - (minY - 40) * nextZoom;
    setZoom(Number(nextZoom.toFixed(2)));
    setPan({ x: Math.round(nextPanX), y: Math.round(nextPanY) });
  };

  const handleFocusTable = (tableName: string) => {
    setSelectedTableName(tableName);
    if (domainFilter !== "all") {
      const target = SCHEMA_TABLES.find((t) => t.name === tableName);
      if (target && target.domain !== domainFilter) {
        setDomainFilter("all");
      }
    }
    const vp = canvasViewportRef.current;
    const pos = nodePositions[tableName];
    if (vp && pos) {
      const h = tableHeights[tableName] || 180;
      const targetZoom = Math.max(zoom, 0.8);
      setZoom(targetZoom);
      setPan({
        x: Math.round(vp.clientWidth / 2 - (pos.x + CARD_WIDTH / 2) * targetZoom),
        y: Math.round(vp.clientHeight / 2 - (pos.y + h / 2) * targetZoom),
      });
    }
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

  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    if ((e.target as HTMLElement).closest("[data-er-node='true']")) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragStateRef.current = {
      mode: "pan",
      startClientX: e.clientX,
      startClientY: e.clientY,
      origPanX: pan.x,
      origPanY: pan.y,
    };
  };

  const handleNodePointerDown = (
    e: React.PointerEvent<HTMLDivElement>,
    tableName: string,
  ) => {
    if (e.button !== 0) return;
    e.stopPropagation();
    setSelectedTableName(tableName);
    const pos = nodePositions[tableName];
    if (!pos) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragStateRef.current = {
      mode: "node",
      tableName,
      startClientX: e.clientX,
      startClientY: e.clientY,
      origX: pos.x,
      origY: pos.y,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const state = dragStateRef.current;
    if (!state) return;

    if (state.mode === "pan") {
      setPan({
        x: state.origPanX + (e.clientX - state.startClientX),
        y: state.origPanY + (e.clientY - state.startClientY),
      });
    } else if (state.mode === "node") {
      const dx = (e.clientX - state.startClientX) / zoom;
      const dy = (e.clientY - state.startClientY) / zoom;
      setNodePositions((prev) => ({
        ...prev,
        [state.tableName]: {
          x: Math.max(16, Math.round(state.origX + dx)),
          y: Math.max(16, Math.round(state.origY + dy)),
        },
      }));
    }
  };

  const handlePointerUp = () => {
    dragStateRef.current = null;
  };

  const handleCanvasWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if (e.ctrlKey || e.metaKey) {
      e.preventDefault();
      const delta = e.deltaY < 0 ? 0.08 : -0.08;
      setZoom((prev) =>
        Number(Math.max(0.4, Math.min(1.35, prev + delta)).toFixed(2)),
      );
    }
  };

  const domainCounts = useMemo(() => {
    const map: Record<string, number> = { all: SCHEMA_TABLES.length };
    for (const d of SCHEMA_DOMAIN_ORDER) {
      map[d] = SCHEMA_TABLES.filter((t) => t.domain === d).length;
    }
    return map;
  }, []);

  return (
    <div className="space-y-5">
      {/* Toolbar: Domain Filters + Search + View Switcher (design.md surface card) */}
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

          {/* View Switcher & Mermaid Copy */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center p-1 rounded-[10px] bg-[#f1f5f9] dark:bg-slate-800 border border-[#e2e8f0] dark:border-slate-700">
              <button
                type="button"
                onClick={() => setViewMode("diagram")}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[7px] text-xs font-semibold transition-all cursor-pointer ${
                  viewMode === "diagram"
                    ? "bg-white dark:bg-slate-900 text-[#0284c7] dark:text-sky-400 shadow-xs"
                    : "text-[#64748b] dark:text-slate-400 hover:text-[#0f172a] dark:hover:text-white"
                }`}
              >
                <Network size={14} strokeWidth={1.75} />
                <span>แผนผัง ER-Diagram</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode("dictionary")}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[7px] text-xs font-semibold transition-all cursor-pointer ${
                  viewMode === "dictionary"
                    ? "bg-white dark:bg-slate-900 text-[#0284c7] dark:text-sky-400 shadow-xs"
                    : "text-[#64748b] dark:text-slate-400 hover:text-[#0f172a] dark:hover:text-white"
                }`}
              >
                <Table2 size={14} strokeWidth={1.75} />
                <span>พจนานุกรมข้อมูล ({filteredTables.length})</span>
              </button>
            </div>

            <motion.button
              type="button"
              whileTap={{ scale: 0.98 }}
              onClick={handleCopyMermaid}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-[10px] border border-[#e2e8f0] dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-[#f8fafc] dark:hover:bg-slate-750 text-xs font-semibold text-[#334155] dark:text-slate-200 transition-colors cursor-pointer shadow-2xs"
              title="คัดลอกโครงสร้างฐานข้อมูลเป็น Mermaid erDiagram"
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
              className={`font-mono text-[10px] px-1.5 py-0.2 rounded-full ${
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

      {/* VIEW MODE 1: INTERACTIVE ER-DIAGRAM CANVAS + SIDE INSPECTOR */}
      {viewMode === "diagram" && (
        <div
          className={
            isFullscreen
              ? "fixed inset-3 sm:inset-5 z-50 bg-[#f8fafc] dark:bg-slate-950 rounded-[20px] border border-[#cbd5e1] dark:border-slate-700 shadow-[0_25px_50px_-12px_rgba(15,23,42,0.35)] p-3 flex flex-col gap-3"
              : "grid grid-cols-1 xl:grid-cols-12 gap-4 items-start"
          }
        >
          {/* Main Interactive Canvas */}
          <div
            className={`${
              isFullscreen ? "flex-1 min-h-0" : "xl:col-span-8 h-[640px]"
            } relative rounded-[14px] border border-[#e2e8f0] dark:border-slate-800 bg-[#f8fafc] dark:bg-slate-950 shadow-[0_1px_3px_0_rgba(15,23,42,0.04)] overflow-hidden select-none`}
            style={{
              backgroundImage:
                "radial-gradient(rgba(148, 163, 184, 0.35) 1px, transparent 1px)",
              backgroundSize: "20px 20px",
            }}
          >
            {/* Floating Glass Controls Bar (design.md surface-glass) */}
            <div className="absolute top-3 left-3 right-3 z-20 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
              <div className="pointer-events-auto inline-flex items-center gap-1 p-1 rounded-[10px] bg-white/85 dark:bg-slate-900/90 backdrop-blur-md border border-[#e2e8f0] dark:border-slate-700 shadow-[0_8px_32px_0_rgba(15,23,42,0.06)]">
                <button
                  type="button"
                  onClick={() =>
                    setZoom((z) => Number(Math.max(0.4, z - 0.1).toFixed(2)))
                  }
                  className="p-1.5 rounded-[6px] text-[#334155] dark:text-slate-300 hover:bg-[#f1f5f9] dark:hover:bg-slate-800 transition-colors cursor-pointer"
                  title="ย่อแผนผัง"
                >
                  <ZoomOut size={15} strokeWidth={1.75} />
                </button>
                <span className="font-mono text-[11px] font-semibold text-[#0f172a] dark:text-slate-200 px-1.5 min-w-[44px] text-center">
                  {Math.round(zoom * 100)}%
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setZoom((z) => Number(Math.min(1.35, z + 0.1).toFixed(2)))
                  }
                  className="p-1.5 rounded-[6px] text-[#334155] dark:text-slate-300 hover:bg-[#f1f5f9] dark:hover:bg-slate-800 transition-colors cursor-pointer"
                  title="ขยายแผนผัง"
                >
                  <ZoomIn size={15} strokeWidth={1.75} />
                </button>
                <div className="w-px h-4 bg-[#e2e8f0] dark:bg-slate-700 mx-0.5" />
                <button
                  type="button"
                  onClick={handleFitView}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-[6px] text-[11px] font-medium text-[#334155] dark:text-slate-300 hover:bg-[#f1f5f9] dark:hover:bg-slate-800 transition-colors cursor-pointer"
                  title="จัดกึ่งกลางให้พอดีหน้าจอ"
                >
                  <Layers size={13} strokeWidth={1.75} />
                  <span className="hidden sm:inline">พอดีจอ</span>
                </button>
                <button
                  type="button"
                  onClick={handleResetView}
                  className="p-1.5 rounded-[6px] text-[#64748b] dark:text-slate-400 hover:text-[#0f172a] dark:hover:text-white hover:bg-[#f1f5f9] dark:hover:bg-slate-800 transition-colors cursor-pointer"
                  title="รีเซ็ตตำแหน่งตารางทั้งหมด"
                >
                  <RotateCcw size={14} strokeWidth={1.75} />
                </button>
              </div>

              <div className="pointer-events-auto inline-flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setShowAllColumns((v) => !v)}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-[10px] text-[11px] font-semibold backdrop-blur-md border transition-all cursor-pointer shadow-[0_8px_32px_0_rgba(15,23,42,0.06)] ${
                    showAllColumns
                      ? "bg-[#e0f2fe]/95 dark:bg-sky-950/90 text-[#0369a1] dark:text-sky-300 border-[#bae6fd] dark:border-sky-800"
                      : "bg-white/85 dark:bg-slate-900/90 text-[#334155] dark:text-slate-300 border-[#e2e8f0] dark:border-slate-700 hover:bg-white"
                  }`}
                >
                  <Columns3 size={13} strokeWidth={1.75} />
                  <span>{showAllColumns ? "แสดงทุกคอลัมน์" : "แสดงคีย์หลัก"}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setShowRelationLabels((v) => !v)}
                  className={`hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-[10px] text-[11px] font-semibold backdrop-blur-md border transition-all cursor-pointer shadow-[0_8px_32px_0_rgba(15,23,42,0.06)] ${
                    showRelationLabels
                      ? "bg-[#e0f2fe]/95 dark:bg-sky-950/90 text-[#0369a1] dark:text-sky-300 border-[#bae6fd] dark:border-sky-800"
                      : "bg-white/85 dark:bg-slate-900/90 text-[#334155] dark:text-slate-300 border-[#e2e8f0] dark:border-slate-700 hover:bg-white"
                  }`}
                >
                  <Tag size={13} strokeWidth={1.75} />
                  <span>ป้ายความสัมพันธ์</span>
                </button>

                <button
                  type="button"
                  onClick={() => setIsFullscreen((v) => !v)}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-[10px] bg-white/85 dark:bg-slate-900/90 backdrop-blur-md border border-[#e2e8f0] dark:border-slate-700 text-[#334155] dark:text-slate-300 hover:text-[#0284c7] text-[11px] font-semibold transition-colors cursor-pointer shadow-[0_8px_32px_0_rgba(15,23,42,0.06)]"
                  title={isFullscreen ? "ออกจากโหมดเต็มจอ" : "ขยายเต็มหน้าจอ"}
                >
                  {isFullscreen ? (
                    <>
                      <Minimize2 size={14} strokeWidth={1.75} />
                      <span>ย่อกลับ</span>
                    </>
                  ) : (
                    <>
                      <Maximize2 size={14} strokeWidth={1.75} />
                      <span className="hidden sm:inline">เต็มจอ</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Interactive Pan / Drag Viewport */}
            <div
              ref={canvasViewportRef}
              onPointerDown={handleCanvasPointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
              onWheel={handleCanvasWheel}
              className="w-full h-full cursor-grab active:cursor-grabbing overflow-hidden relative"
            >
              <div
                style={{
                  width: CANVAS_WIDTH,
                  height: CANVAS_HEIGHT,
                  transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
                  transformOrigin: "0 0",
                }}
                className="relative"
              >
                {/* SVG Layer: Crow's Foot Relationships */}
                <svg
                  width={CANVAS_WIDTH}
                  height={CANVAS_HEIGHT}
                  className="absolute inset-0 pointer-events-none overflow-visible"
                >
                  {visibleRelations.map((rel) => {
                    const fromPos = nodePositions[rel.fromTable];
                    const toPos = nodePositions[rel.toTable];
                    if (!fromPos || !toPos) return null;

                    const fromH = tableHeights[rel.fromTable] || 180;
                    const toH = tableHeights[rel.toTable] || 180;
                    const pairInfo = pairMetaMap.get(rel.id) || {
                      idx: 0,
                      total: 1,
                    };

                    const { start, end, path, midX, midY } = computeEdgeGeometry(
                      fromPos,
                      fromH,
                      toPos,
                      toH,
                      pairInfo.idx,
                      pairInfo.total,
                    );

                    const isHighlighted =
                      rel.fromTable === activeFocusTable ||
                      rel.toTable === activeFocusTable;
                    const isCascade = rel.onDelete === "CASCADE";
                    const strokeColor = isHighlighted
                      ? isCascade
                        ? "#0284c7"
                        : "#6366f1"
                      : "#94a3b8";
                    const strokeWidth = isHighlighted ? 2.4 : 1.4;
                    const opacity = isHighlighted ? 1 : 0.35;

                    return (
                      <g key={rel.id} style={{ opacity, transition: "opacity 0.2s ease" }}>
                        <path
                          d={path}
                          fill="none"
                          stroke={strokeColor}
                          strokeWidth={strokeWidth}
                          strokeDasharray={isCascade ? undefined : "6 4"}
                          strokeLinecap="round"
                        />
                        {renderCrowsFootMarkers(
                          start,
                          end,
                          rel.cardinality,
                          strokeColor,
                          strokeWidth,
                        )}

                        {showRelationLabels && isHighlighted && (
                          <g transform={`translate(${midX}, ${midY})`}>
                            <rect
                              x={-54}
                              y={-11}
                              width={108}
                              height={22}
                              rx={6}
                              fill="#0f172a"
                              fillOpacity={0.9}
                            />
                            <text
                              x={0}
                              y={3.5}
                              textAnchor="middle"
                              fill="#f8fafc"
                              fontSize={10}
                              fontFamily="var(--font-mono), monospace"
                              fontWeight={600}
                            >
                              {rel.fromColumn}
                            </text>
                          </g>
                        )}
                      </g>
                    );
                  })}
                </svg>

                {/* HTML Layer: Interactive Entity Cards */}
                {filteredTables.map((table) => {
                  const pos = nodePositions[table.name] || table.position;
                  const domain = SCHEMA_DOMAINS[table.domain];
                  const visibleCols = getVisibleColumns(table, showAllColumns);
                  const hiddenCount = table.columns.length - visibleCols.length;
                  const isSelected = selectedTableName === table.name;
                  const isConnected = connectedTables.has(table.name);
                  const rowCount = tableCounts[table.name];

                  return (
                    <div
                      key={table.name}
                      data-er-node="true"
                      onPointerDown={(e) => handleNodePointerDown(e, table.name)}
                      onMouseEnter={() => setHoveredTableName(table.name)}
                      onMouseLeave={() => setHoveredTableName(null)}
                      style={{
                        left: pos.x,
                        top: pos.y,
                        width: CARD_WIDTH,
                      }}
                      className={`absolute rounded-[12px] bg-white dark:bg-slate-900 border transition-all duration-150 cursor-grab active:cursor-grabbing overflow-hidden ${
                        isSelected
                          ? "border-[#0284c7] ring-4 ring-sky-500/20 shadow-[0_12px_28px_0_rgba(15,23,42,0.14)] z-10"
                          : isConnected
                            ? "border-[#94a3b8] dark:border-slate-600 shadow-[0_4px_12px_0_rgba(15,23,42,0.08)]"
                            : "border-[#e2e8f0] dark:border-slate-800 opacity-50 hover:opacity-100 shadow-[0_1px_3px_0_rgba(15,23,42,0.04)]"
                      }`}
                    >
                      {/* Colored Top Accent Strip + Header */}
                      <div
                        className={`px-3 py-2 border-b border-[#e2e8f0]/80 dark:border-slate-800 ${domain.headerBg}`}
                        style={{
                          borderTop: `3px solid ${domain.accentHex}`,
                        }}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-[12px] font-bold text-[#0f172a] dark:text-white truncate">
                            {table.name}
                          </span>
                          <div className="flex items-center gap-1 shrink-0">
                            {table.softDelete && (
                              <span
                                title="รองรับ Soft Delete (deleted_at)"
                                className="inline-flex items-center px-1 py-0.5 rounded bg-amber-100/90 dark:bg-amber-950 text-amber-700 dark:text-amber-300 text-[9px] font-semibold"
                              >
                                <Trash2 size={9} strokeWidth={2} />
                              </span>
                            )}
                            {typeof rowCount === "number" && (
                              <span className="font-mono text-[10px] font-semibold px-1.5 py-0.5 rounded-full bg-white/85 dark:bg-slate-900/80 text-[#334155] dark:text-slate-300 border border-[#e2e8f0]/80 dark:border-slate-700">
                                {rowCount.toLocaleString("th-TH")}
                              </span>
                            )}
                          </div>
                        </div>
                        <p className="text-[11px] text-[#475569] dark:text-slate-300 truncate mt-0.5">
                          {table.thaiTitle}
                        </p>
                      </div>

                      {/* Columns */}
                      <div className="divide-y divide-[#f1f5f9] dark:divide-slate-800/80">
                        {visibleCols.map((col) => (
                          <div
                            key={col.name}
                            className="px-3 py-1 flex items-center justify-between gap-2 text-[11px] hover:bg-[#f8fafc] dark:hover:bg-slate-800/50"
                          >
                            <div className="flex items-center gap-1.5 min-w-0">
                              {col.isPk ? (
                                <KeyRound
                                  size={11}
                                  strokeWidth={2.2}
                                  className="text-amber-500 shrink-0"
                                />
                              ) : col.isFk ? (
                                <Link2
                                  size={11}
                                  strokeWidth={2.2}
                                  className="text-[#0284c7] dark:text-sky-400 shrink-0"
                                />
                              ) : (
                                <span className="w-[11px] h-[11px] flex items-center justify-center shrink-0">
                                  <span className="w-1.5 h-1.5 rounded-full bg-slate-300 dark:bg-slate-600" />
                                </span>
                              )}
                              <span
                                className={`font-mono truncate ${
                                  col.isPk
                                    ? "font-bold text-[#0f172a] dark:text-white"
                                    : col.isFk
                                      ? "font-semibold text-[#0369a1] dark:text-sky-300"
                                      : "text-[#334155] dark:text-slate-300"
                                }`}
                              >
                                {col.name}
                              </span>
                              {col.isUnique && !col.isPk && (
                                <span className="text-[9px] font-mono font-bold px-1 rounded bg-purple-100 dark:bg-purple-950/80 text-purple-700 dark:text-purple-300 shrink-0">
                                  UQ
                                </span>
                              )}
                            </div>
                            <span className="font-mono text-[10px] text-[#94a3b8] shrink-0">
                              {col.type}
                              {col.nullable ? "?" : ""}
                            </span>
                          </div>
                        ))}
                      </div>

                      {hiddenCount > 0 && (
                        <div className="px-3 py-1.5 bg-[#f8fafc] dark:bg-slate-800/40 border-t border-[#f1f5f9] dark:border-slate-800 text-[10px] text-[#64748b] dark:text-slate-400 flex items-center justify-between">
                          <span>+ อีก {hiddenCount} คอลัมน์</span>
                          <span className="text-[#0284c7] dark:text-sky-400 font-medium">
                            คลิกดูรายละเอียด →
                          </span>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Bottom Floating Legend */}
            <div className="absolute bottom-3 left-3 right-3 z-20 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
              <div className="pointer-events-auto flex flex-wrap items-center gap-3 px-3 py-1.5 rounded-[10px] bg-white/88 dark:bg-slate-900/90 backdrop-blur-md border border-[#e2e8f0] dark:border-slate-700 text-[11px] text-[#475569] dark:text-slate-300 shadow-[0_8px_32px_0_rgba(15,23,42,0.06)]">
                <span className="inline-flex items-center gap-1 font-medium">
                  <KeyRound size={11} className="text-amber-500" /> PK
                </span>
                <span className="inline-flex items-center gap-1 font-medium">
                  <Link2 size={11} className="text-[#0284c7]" /> FK
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-5 h-0.5 bg-[#0284c7] rounded-full" />
                  <span>CASCADE (1:N)</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-5 border-t-2 border-dashed border-indigo-500" />
                  <span>SET NULL / NO ACTION</span>
                </span>
              </div>

              <div className="hidden md:flex items-center gap-1.5 px-2.5 py-1.5 rounded-[10px] bg-white/85 dark:bg-slate-900/90 backdrop-blur-md border border-[#e2e8f0] dark:border-slate-700 text-[11px] text-[#64748b] dark:text-slate-400">
                <Info size={12} strokeWidth={1.75} className="text-[#0284c7]" />
                <span>ลากพื้นหลังเพื่อเลื่อน · ลากการ์ดเพื่อจัดตำแหน่ง · Ctrl+Scroll เพื่อซูม</span>
              </div>
            </div>
          </div>

          {/* Right Side: Interactive Table Inspector Panel */}
          {!isFullscreen && (
            <div className="xl:col-span-4 bg-white dark:bg-slate-900 rounded-[14px] border border-[#e2e8f0] dark:border-slate-800 shadow-[0_1px_3px_0_rgba(15,23,42,0.04)] overflow-hidden flex flex-col max-h-[640px]">
              {/* Inspector Header */}
              <div className="p-4 border-b border-[#e2e8f0] dark:border-slate-800 bg-[#f8fafc] dark:bg-slate-800/50 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold border ${SCHEMA_DOMAINS[selectedTable.domain].badgeBg} ${SCHEMA_DOMAINS[selectedTable.domain].badgeText} ${SCHEMA_DOMAINS[selectedTable.domain].badgeBorder}`}
                      >
                        {SCHEMA_DOMAINS[selectedTable.domain].shortLabel}
                      </span>
                      {typeof tableCounts[selectedTable.name] === "number" && (
                        <span className="font-mono text-[10px] font-semibold px-2 py-0.5 rounded-full bg-white dark:bg-slate-900 text-[#334155] dark:text-slate-300 border border-[#e2e8f0] dark:border-slate-700">
                          {tableCounts[selectedTable.name].toLocaleString("th-TH")} แถวในฐานข้อมูล
                        </span>
                      )}
                    </div>
                    <h3 className="font-mono text-base font-bold text-[#0f172a] dark:text-white mt-1.5 truncate">
                      {selectedTable.name}
                    </h3>
                    <p className="text-xs font-medium text-[#0284c7] dark:text-sky-400">
                      {selectedTable.thaiTitle}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleFocusTable(selectedTable.name)}
                    className="p-1.5 rounded-[8px] border border-[#e2e8f0] dark:border-slate-700 bg-white dark:bg-slate-900 text-[#64748b] hover:text-[#0284c7] transition-colors cursor-pointer shrink-0"
                    title="ซูมไปที่ตารางนี้บนแผนผัง"
                  >
                    <Database size={15} strokeWidth={1.75} />
                  </button>
                </div>
                <p className="text-xs text-[#64748b] dark:text-slate-400 leading-relaxed">
                  {selectedTable.description}
                </p>

                {selectedTable.specialNotes && selectedTable.specialNotes.length > 0 && (
                  <div className="space-y-1 pt-1">
                    {selectedTable.specialNotes.map((note, idx) => (
                      <div
                        key={idx}
                        className="flex items-start gap-1.5 px-2.5 py-1.5 rounded-[8px] bg-[#fffbeb] dark:bg-amber-950/40 border border-amber-200/80 dark:border-amber-800/60 text-[11px] text-amber-800 dark:text-amber-300"
                      >
                        <Sparkles size={12} strokeWidth={2} className="shrink-0 mt-0.5 text-[#f59e0b]" />
                        <span>{note}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Scrollable Inspector Body */}
              <div className="flex-1 overflow-y-auto p-4 space-y-4">
                {/* Columns List */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-bold text-[#0f172a] dark:text-white uppercase tracking-wider">
                      คอลัมน์ทั้งหมด ({selectedTable.columns.length})
                    </h4>
                  </div>

                  <div className="rounded-[10px] border border-[#e2e8f0] dark:border-slate-800 divide-y divide-[#f1f5f9] dark:divide-slate-800 overflow-hidden">
                    {selectedTable.columns.map((col) => (
                      <div
                        key={col.name}
                        className="px-3 py-2 bg-white dark:bg-slate-900 hover:bg-[#f8fafc] dark:hover:bg-slate-800/40 transition-colors"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5 min-w-0">
                            {col.isPk && (
                              <span className="font-mono text-[9px] font-bold px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-300 border border-amber-200/80 dark:border-amber-800">
                                PK
                              </span>
                            )}
                            {col.isFk && (
                              <span className="font-mono text-[9px] font-bold px-1.5 py-0.5 rounded bg-[#e0f2fe] dark:bg-sky-950 text-[#0369a1] dark:text-sky-300 border border-[#bae6fd] dark:border-sky-800">
                                FK
                              </span>
                            )}
                            {col.isUnique && !col.isPk && (
                              <span className="font-mono text-[9px] font-bold px-1.5 py-0.5 rounded bg-[#f3e8ff] dark:bg-purple-950 text-[#7e22ce] dark:text-purple-300 border border-[#e9d5ff] dark:border-purple-800">
                                UQ
                              </span>
                            )}
                            <span className="font-mono text-xs font-semibold text-[#0f172a] dark:text-slate-100 truncate">
                              {col.name}
                            </span>
                          </div>
                          <span className="font-mono text-[10px] text-[#64748b] dark:text-slate-400 shrink-0">
                            {col.type}
                            {col.nullable ? " · NULL" : " · NOT NULL"}
                          </span>
                        </div>
                        <p className="text-[11px] text-[#64748b] dark:text-slate-400 mt-0.5">
                          {col.description}
                          {col.defaultValue ? (
                            <span className="ml-1.5 font-mono text-[10px] text-[#94a3b8]">
                              (default: {col.defaultValue})
                            </span>
                          ) : null}
                        </p>
                        {col.references && (
                          <button
                            type="button"
                            onClick={() => handleFocusTable(col.references!.table)}
                            className="mt-1 inline-flex items-center gap-1 font-mono text-[10px] font-medium text-[#0284c7] dark:text-sky-400 hover:underline cursor-pointer"
                          >
                            <ArrowRight size={10} />
                            <span>
                              {col.references.table}.{col.references.column} (ON DELETE{" "}
                              {col.references.onDelete})
                            </span>
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                {/* Relations (Outgoing & Incoming) */}
                {(selectedTableOutgoing.length > 0 ||
                  selectedTableIncoming.length > 0) && (
                  <div className="space-y-2.5">
                    <h4 className="text-xs font-bold text-[#0f172a] dark:text-white uppercase tracking-wider">
                      ความสัมพันธ์ (Foreign Keys)
                    </h4>

                    {selectedTableOutgoing.length > 0 && (
                      <div className="space-y-1.5">
                        <span className="text-[11px] font-semibold text-[#64748b] dark:text-slate-400 flex items-center gap-1">
                          <ArrowRight size={12} className="text-[#0284c7]" />
                          อ้างอิงไปยังตารางอื่น ({selectedTableOutgoing.length})
                        </span>
                        <div className="flex flex-wrap gap-1.5">
                          {selectedTableOutgoing.map((rel) => (
                            <button
                              key={rel.id}
                              type="button"
                              onClick={() => handleFocusTable(rel.toTable)}
                              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[8px] bg-[#f8fafc] dark:bg-slate-800 hover:bg-[#e0f2fe]/60 dark:hover:bg-sky-950/50 border border-[#e2e8f0] dark:border-slate-700 text-[11px] transition-colors cursor-pointer"
                            >
                              <span className="font-mono text-[#64748b] dark:text-slate-400">
                                {rel.fromColumn}
                              </span>
                              <ArrowRight size={10} className="text-[#0284c7]" />
                              <span className="font-mono font-semibold text-[#0f172a] dark:text-white">
                                {rel.toTable}
                              </span>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {selectedTableIncoming.length > 0 && (
                      <div className="space-y-1.5">
                        <span className="text-[11px] font-semibold text-[#64748b] dark:text-slate-400 flex items-center gap-1">
                          <ArrowLeft size={12} className="text-[#10b981]" />
                          ถูกอ้างอิงจากตารางอื่น ({selectedTableIncoming.length})
                        </span>
                        <div className="flex flex-wrap gap-1.5">
                          {selectedTableIncoming.map((rel) => (
                            <button
                              key={rel.id}
                              type="button"
                              onClick={() => handleFocusTable(rel.fromTable)}
                              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[8px] bg-[#f8fafc] dark:bg-slate-800 hover:bg-[#ecfdf5] dark:hover:bg-emerald-950/40 border border-[#e2e8f0] dark:border-slate-700 text-[11px] transition-colors cursor-pointer"
                            >
                              <span className="font-mono font-semibold text-[#0f172a] dark:text-white">
                                {rel.fromTable}
                              </span>
                              <span className="font-mono text-[10px] text-[#64748b] dark:text-slate-400">
                                .{rel.fromColumn}
                              </span>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* Indexes */}
                {selectedTable.indexes && selectedTable.indexes.length > 0 && (
                  <div className="space-y-1.5">
                    <h4 className="text-xs font-bold text-[#0f172a] dark:text-white uppercase tracking-wider">
                      Indexes & Constraints ({selectedTable.indexes.length})
                    </h4>
                    <div className="space-y-1.5">
                      {selectedTable.indexes.map((idx) => (
                        <div
                          key={idx.name}
                          className="px-2.5 py-2 rounded-[8px] bg-[#f8fafc] dark:bg-slate-800/60 border border-[#e2e8f0] dark:border-slate-700/80 text-[11px]"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-mono font-semibold text-[#334155] dark:text-slate-200 truncate">
                              {idx.name}
                            </span>
                            <span
                              className={`font-mono text-[9px] font-bold px-1.5 py-0.5 rounded shrink-0 ${
                                idx.unique
                                  ? "bg-[#f3e8ff] text-[#7e22ce] dark:bg-purple-950 dark:text-purple-300"
                                  : "bg-slate-200/80 text-slate-600 dark:bg-slate-700 dark:text-slate-300"
                              }`}
                            >
                              {idx.unique ? "UNIQUE" : "INDEX"}
                            </span>
                          </div>
                          <p className="font-mono text-[10px] text-[#64748b] dark:text-slate-400 mt-0.5">
                            ({idx.columns.join(", ")})
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* VIEW MODE 2: FULL DATA DICTIONARY */}
      {viewMode === "dictionary" && (
        <AnimatePresence mode="wait">
          <motion.div
            key="dictionary"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="space-y-4"
          >
            {filteredTables.length === 0 ? (
              <div className="bg-white dark:bg-slate-900 rounded-[14px] border border-[#e2e8f0] dark:border-slate-800 p-10 text-center text-sm text-[#64748b]">
                ไม่พบตารางหรือคอลัมน์ที่ตรงกับคำค้นหา &ldquo;{searchQuery}&rdquo;
              </div>
            ) : (
              filteredTables.map((table) => {
                const domain = SCHEMA_DOMAINS[table.domain];
                const rowCount = tableCounts[table.name];
                return (
                  <div
                    key={table.name}
                    className="bg-white dark:bg-slate-900 rounded-[14px] border border-[#e2e8f0] dark:border-slate-800 shadow-[0_1px_3px_0_rgba(15,23,42,0.04),0_1px_2px_-1px_rgba(15,23,42,0.02)] overflow-hidden"
                  >
                    <div className="px-4 py-3 bg-[#f8fafc] dark:bg-slate-800/50 border-b border-[#e2e8f0] dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: domain.accentHex }}
                        />
                        <h3 className="font-mono text-sm font-bold text-[#0f172a] dark:text-white">
                          {table.name}
                        </h3>
                        <span className="text-xs font-medium text-[#334155] dark:text-slate-300">
                          — {table.thaiTitle}
                        </span>
                        <span
                          className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${domain.badgeBg} ${domain.badgeText} ${domain.badgeBorder}`}
                        >
                          {domain.shortLabel}
                        </span>
                        {table.softDelete && (
                          <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#fffbeb] text-amber-700 border border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800">
                            Soft Delete
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-[11px] text-[#64748b] dark:text-slate-400">
                          {table.columns.length} คอลัมน์
                          {typeof rowCount === "number"
                            ? ` · ${rowCount.toLocaleString("th-TH")} แถว`
                            : ""}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setViewMode("diagram");
                            window.setTimeout(
                              () => handleFocusTable(table.name),
                              60,
                            );
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-[8px] border border-[#e2e8f0] dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-[#e0f2fe]/60 text-[11px] font-semibold text-[#0284c7] dark:text-sky-400 transition-colors cursor-pointer"
                        >
                          <Network size={12} />
                          <span>ดูบนผัง ER</span>
                        </button>
                      </div>
                    </div>

                    <p className="px-4 py-2.5 text-xs text-[#64748b] dark:text-slate-400 border-b border-[#f1f5f9] dark:border-slate-800/80">
                      {table.description}
                    </p>

                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-[#f8fafc] dark:bg-slate-800/40 text-[#64748b] dark:text-slate-400 border-b border-[#e2e8f0] dark:border-slate-800 text-[11px]">
                          <tr>
                            <th className="py-2.5 px-4 font-semibold">คอลัมน์</th>
                            <th className="py-2.5 px-4 font-semibold">ชนิดข้อมูล</th>
                            <th className="py-2.5 px-4 font-semibold">คีย์ / ข้อจำกัด</th>
                            <th className="py-2.5 px-4 font-semibold">ค่าเริ่มต้น / อ้างอิง</th>
                            <th className="py-2.5 px-4 font-semibold">คำอธิบาย</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#f1f5f9] dark:divide-slate-800/80">
                          {table.columns.map((col) => (
                            <tr
                              key={col.name}
                              className="hover:bg-[#f8fafc] dark:hover:bg-slate-800/40 transition-colors"
                            >
                              <td className="py-2.5 px-4 font-mono font-semibold text-[#0f172a] dark:text-slate-100 whitespace-nowrap">
                                {col.name}
                              </td>
                              <td className="py-2.5 px-4 font-mono text-[11px] text-[#334155] dark:text-slate-300 whitespace-nowrap">
                                {col.type}
                              </td>
                              <td className="py-2.5 px-4 whitespace-nowrap">
                                <div className="flex items-center gap-1">
                                  {col.isPk && (
                                    <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300">
                                      PK
                                    </span>
                                  )}
                                  {col.isFk && (
                                    <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#e0f2fe] text-[#0369a1] dark:bg-sky-950 dark:text-sky-300">
                                      FK
                                    </span>
                                  )}
                                  {col.isUnique && !col.isPk && (
                                    <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#f3e8ff] text-[#7e22ce] dark:bg-purple-950 dark:text-purple-300">
                                      UQ
                                    </span>
                                  )}
                                  <span className="font-mono text-[10px] text-[#94a3b8]">
                                    {col.nullable ? "NULL" : "NOT NULL"}
                                  </span>
                                </div>
                              </td>
                              <td className="py-2.5 px-4 font-mono text-[11px] text-[#64748b] dark:text-slate-400">
                                {col.references ? (
                                  <span className="text-[#0284c7] dark:text-sky-400">
                                    → {col.references.table}.{col.references.column} (
                                    {col.references.onDelete})
                                  </span>
                                ) : col.defaultValue ? (
                                  <span>{col.defaultValue}</span>
                                ) : (
                                  <span className="text-[#94a3b8]">-</span>
                                )}
                              </td>
                              <td className="py-2.5 px-4 text-[#334155] dark:text-slate-300">
                                {col.description}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                );
              })
            )}
          </motion.div>
        </AnimatePresence>
      )}

      {/* Enums & Database Trigger Reference Section */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* PostgreSQL Enums */}
        <div className="lg:col-span-7 bg-white dark:bg-slate-900 rounded-[14px] border border-[#e2e8f0] dark:border-slate-800 p-5 shadow-[0_1px_3px_0_rgba(15,23,42,0.04)] space-y-4">
          <div className="flex items-center justify-between gap-2 border-b border-[#f1f5f9] dark:border-slate-800 pb-3">
            <div className="flex items-center gap-2">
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
          <div className="flex items-center gap-2 border-b border-[#f1f5f9] dark:border-slate-800 pb-3">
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

