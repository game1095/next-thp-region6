export const REGION_6_PROVINCES = [
  "นครสวรรค์",
  "อุทัยธานี",
  "กำแพงเพชร",
  "ตาก",
  "สุโขทัย",
  "พิษณุโลก",
  "พิจิตร",
  "เพชรบูรณ์",
  "ส่วนกลาง",
] as const;

export const DEFAULT_DEPT_COLOR = {
  color: "#0369a1",
  bg: "#e0f2fe",
  border: "#bae6fd",
} as const;

export const formatProvinceLabel = (province: string): string =>
  province.trim() === "ส่วนกลาง" ? "ส่วนกลาง" : `จ.${province.trim()}`;

export const formatFileSize = (sizeKb: number): string =>
  sizeKb >= 1024 ? `${(sizeKb / 1024).toFixed(2)} MB` : `${sizeKb} KB`;

export type LogSeverity = "DANGER" | "SUCCESS" | "WARNING" | "INFO";

export const getLogSeverity = (action: string): LogSeverity => {
  if (
    action.includes("DELETE") ||
    action.includes("EMPTY") ||
    action.includes("CLEAN") ||
    action.includes("DISABLE")
  ) {
    return "DANGER";
  }
  if (
    action.includes("CREATE") ||
    action.includes("RESTORE") ||
    action.includes("SUBMIT_RESPONSE") ||
    action.includes("ACKNOWLEDGE") ||
    action.includes("ENABLE")
  ) {
    return "SUCCESS";
  }
  if (
    action.includes("UPDATE") ||
    action.includes("EDIT") ||
    action.includes("TOGGLE") ||
    action.includes("RESET")
  ) {
    return "WARNING";
  }
  return "INFO";
};

export const getErrorMessage = (err: unknown, fallback: string): string => {
  if (err instanceof Error && err.message) {
    return err.message;
  }
  if (
    typeof err === "object" &&
    err !== null &&
    "message" in err &&
    typeof (err as { message?: unknown }).message === "string" &&
    (err as { message: string }).message
  ) {
    return (err as { message: string }).message;
  }
  return fallback;
};

