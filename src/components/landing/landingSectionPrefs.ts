export type LandingSectionId =
  | "systems-manuals"
  | "latest-news"
  | "public-documents";

export type LandingLayoutMode = "stack" | "bento";

export type BentoCardSize = "sm" | "md" | "lg" | "full";

export const BENTO_SIZE_OPTIONS: ReadonlyArray<{
  value: BentoCardSize;
  label: string;
  cols: number;
  colSpanClass: string;
}> = [
  { value: "sm", label: "เล็ก", cols: 4, colSpanClass: "lg:col-span-4" },
  { value: "md", label: "ครึ่ง", cols: 6, colSpanClass: "lg:col-span-6" },
  { value: "lg", label: "กว้าง", cols: 8, colSpanClass: "lg:col-span-8" },
  { value: "full", label: "เต็ม", cols: 12, colSpanClass: "lg:col-span-12" },
] as const;

export const DEFAULT_BENTO_SIZES: Record<LandingSectionId, BentoCardSize> = {
  "systems-manuals": "lg",
  "latest-news": "sm",
  "public-documents": "full",
};

export interface LandingSectionPreferences {
  order: LandingSectionId[];
  collapsed: Record<LandingSectionId, boolean>;
  hideNavbar: boolean;
  hideHero: boolean;
  hidePresidentModal: boolean;
  hideFooter: boolean;
  showRoamingOwl: boolean;
  liteMode: boolean;
  layoutMode: LandingLayoutMode;
  bentoSizes: Record<LandingSectionId, BentoCardSize>;
}

export interface LandingSectionMeta {
  id: LandingSectionId;
  title: string;
  shortTitle: string;
  dividerLabel: string;
  dotColor: string;
  accentBg: string;
  softBg: string;
}

export const DEFAULT_SECTION_ORDER: readonly LandingSectionId[] = [
  "systems-manuals",
  "latest-news",
  "public-documents",
] as const;

export const LANDING_SECTION_META: Record<
  LandingSectionId,
  LandingSectionMeta
> = {
  "systems-manuals": {
    id: "systems-manuals",
    title: "ระบบงานและคู่มือปฏิบัติงาน",
    shortTitle: "ระบบงานและคู่มือ",
    dividerLabel: "SYSTEMS & MANUALS",
    dotColor: "#FFD43B",
    accentBg: "bg-[#FFD43B]",
    softBg: "bg-[#FEF08A]",
  },
  "latest-news": {
    id: "latest-news",
    title: "ข่าวสารและประชาสัมพันธ์",
    shortTitle: "ข่าวสารฯ",
    dividerLabel: "NEWS & UPDATES",
    dotColor: "#FF3B30",
    accentBg: "bg-[#FF3B30]",
    softBg: "bg-[#FEE2E2]",
  },
  "public-documents": {
    id: "public-documents",
    title: "ระบบสารบรรณ",
    shortTitle: "ระบบสารบรรณ",
    dividerLabel: "DOCUMENTS",
    dotColor: "#34D399",
    accentBg: "bg-[#34D399]",
    softBg: "bg-[#D1FAE5]",
  },
};

export const LANDING_SECTIONS_STORAGE_KEY = "thp_region6_landing_sections_v1";
const LANDING_SECTIONS_SYNC_EVENT = "thp_region6_landing_sections_sync";
export const EXPAND_SECTION_EVENT = "thp-region6:expand-section";

const DEFAULT_PREFS: LandingSectionPreferences = {
  order: [...DEFAULT_SECTION_ORDER],
  collapsed: {
    "systems-manuals": false,
    "latest-news": false,
    "public-documents": false,
  },
  hideNavbar: false,
  hideHero: false,
  hidePresidentModal: false,
  hideFooter: false,
  showRoamingOwl: false,
  liteMode: true,
  layoutMode: "stack",
  bentoSizes: { ...DEFAULT_BENTO_SIZES },
};

const DEFAULT_SNAPSHOT = JSON.stringify(DEFAULT_PREFS);

export function isBentoCardSize(value: unknown): value is BentoCardSize {
  return (
    value === "sm" || value === "md" || value === "lg" || value === "full"
  );
}

export function isLandingSectionId(value: unknown): value is LandingSectionId {
  return (
    value === "systems-manuals" ||
    value === "latest-news" ||
    value === "public-documents"
  );
}

export function getDefaultLandingSectionPrefs(): LandingSectionPreferences {
  return {
    order: [...DEFAULT_SECTION_ORDER],
    collapsed: {
      "systems-manuals": false,
      "latest-news": false,
      "public-documents": false,
    },
    hideNavbar: false,
    hideHero: false,
    hidePresidentModal: false,
    hideFooter: false,
    showRoamingOwl: false,
    liteMode: true,
    layoutMode: "stack",
    bentoSizes: { ...DEFAULT_BENTO_SIZES },
  };
}

export function parseLandingSectionPrefs(
  raw: string
): LandingSectionPreferences {
  try {
    const parsed = JSON.parse(raw) as Partial<{
      order: unknown;
      collapsed: Record<string, unknown>;
      hideNavbar: unknown;
      hideHero: unknown;
      hidePresidentModal: unknown;
      hideFooter: unknown;
      showRoamingOwl: unknown;
      liteMode: unknown;
      layoutMode: unknown;
      bentoSizes: Record<string, unknown>;
    }>;

    const seen = new Set<LandingSectionId>();
    const order: LandingSectionId[] = [];

    if (Array.isArray(parsed?.order)) {
      for (const item of parsed.order) {
        if (isLandingSectionId(item) && !seen.has(item)) {
          seen.add(item);
          order.push(item);
        }
      }
    }

    for (const id of DEFAULT_SECTION_ORDER) {
      if (!seen.has(id)) {
        seen.add(id);
        order.push(id);
      }
    }

    const collapsed: Record<LandingSectionId, boolean> = {
      "systems-manuals": Boolean(parsed?.collapsed?.["systems-manuals"]),
      "latest-news": Boolean(parsed?.collapsed?.["latest-news"]),
      "public-documents": Boolean(parsed?.collapsed?.["public-documents"]),
    };

    const bentoSizes: Record<LandingSectionId, BentoCardSize> = {
      "systems-manuals": isBentoCardSize(
        parsed?.bentoSizes?.["systems-manuals"]
      )
        ? parsed.bentoSizes["systems-manuals"]
        : DEFAULT_BENTO_SIZES["systems-manuals"],
      "latest-news": isBentoCardSize(parsed?.bentoSizes?.["latest-news"])
        ? parsed.bentoSizes["latest-news"]
        : DEFAULT_BENTO_SIZES["latest-news"],
      "public-documents": isBentoCardSize(
        parsed?.bentoSizes?.["public-documents"]
      )
        ? parsed.bentoSizes["public-documents"]
        : DEFAULT_BENTO_SIZES["public-documents"],
    };

    const hideNavbar = Boolean(parsed?.hideNavbar);
    const hideHero = Boolean(parsed?.hideHero);
    const hidePresidentModal = Boolean(parsed?.hidePresidentModal);
    const hideFooter = Boolean(parsed?.hideFooter);
    const showRoamingOwl = Boolean(parsed?.showRoamingOwl);
    const liteMode =
      typeof parsed?.liteMode === "boolean" ? parsed.liteMode : true;
    const layoutMode: LandingLayoutMode =
      parsed?.layoutMode === "bento" ? "bento" : "stack";

    return {
      order,
      collapsed,
      hideNavbar,
      hideHero,
      hidePresidentModal,
      hideFooter,
      showRoamingOwl,
      liteMode,
      layoutMode,
      bentoSizes,
    };
  } catch {
    return getDefaultLandingSectionPrefs();
  }
}

export function subscribeToLandingSectionPrefs(
  onStoreChange: () => void
): () => void {
  if (typeof window === "undefined") return () => {};

  const handleStorage = (event: StorageEvent) => {
    if (event.key === LANDING_SECTIONS_STORAGE_KEY || event.key === null) {
      onStoreChange();
    }
  };

  window.addEventListener("storage", handleStorage);
  window.addEventListener(LANDING_SECTIONS_SYNC_EVENT, onStoreChange);
  return () => {
    window.removeEventListener("storage", handleStorage);
    window.removeEventListener(LANDING_SECTIONS_SYNC_EVENT, onStoreChange);
  };
}

export function getLandingSectionPrefsSnapshot(): string {
  if (typeof window === "undefined") return DEFAULT_SNAPSHOT;
  try {
    return (
      window.localStorage.getItem(LANDING_SECTIONS_STORAGE_KEY) ||
      DEFAULT_SNAPSHOT
    );
  } catch {
    return DEFAULT_SNAPSHOT;
  }
}

export function getLandingSectionPrefsServerSnapshot(): string {
  return DEFAULT_SNAPSHOT;
}

export function writeLandingSectionPrefs(
  prefs: LandingSectionPreferences
): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(
      LANDING_SECTIONS_STORAGE_KEY,
      JSON.stringify(prefs)
    );
    window.dispatchEvent(new Event(LANDING_SECTIONS_SYNC_EVENT));
  } catch {
    // Ignore storage quota or private mode restrictions
  }
}

export function moveSectionInOrder(
  order: LandingSectionId[],
  id: LandingSectionId,
  direction: "up" | "down"
): LandingSectionId[] {
  const index = order.indexOf(id);
  if (index === -1) return order;

  const targetIndex = direction === "up" ? index - 1 : index + 1;
  if (targetIndex < 0 || targetIndex >= order.length) return order;

  const next = [...order];
  const [moved] = next.splice(index, 1);
  next.splice(targetIndex, 0, moved);
  return next;
}

export function reorderSections(
  order: LandingSectionId[],
  fromId: LandingSectionId,
  toId: LandingSectionId
): LandingSectionId[] {
  if (fromId === toId) return order;
  const fromIndex = order.indexOf(fromId);
  const toIndex = order.indexOf(toId);
  if (fromIndex === -1 || toIndex === -1) return order;

  const next = [...order];
  const [moved] = next.splice(fromIndex, 1);
  next.splice(toIndex, 0, moved);
  return next;
}

export function isDefaultLandingSectionPrefs(
  prefs: LandingSectionPreferences
): boolean {
  const orderMatches = DEFAULT_SECTION_ORDER.every(
    (id, index) => prefs.order[index] === id
  );
  const noneCollapsed = DEFAULT_SECTION_ORDER.every(
    (id) => !prefs.collapsed[id]
  );
  const bentoSizesDefault = DEFAULT_SECTION_ORDER.every(
    (id) => prefs.bentoSizes[id] === DEFAULT_BENTO_SIZES[id]
  );
  return (
    orderMatches &&
    noneCollapsed &&
    !prefs.hideNavbar &&
    !prefs.hideHero &&
    !prefs.hidePresidentModal &&
    !prefs.hideFooter &&
    !prefs.showRoamingOwl &&
    prefs.liteMode &&
    prefs.layoutMode === "stack" &&
    bentoSizesDefault
  );
}

export function dispatchExpandSection(sectionId: LandingSectionId): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(
    new CustomEvent<{ sectionId: LandingSectionId }>(EXPAND_SECTION_EVENT, {
      detail: { sectionId },
    })
  );
}

