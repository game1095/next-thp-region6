import Swal, { SweetAlertIcon } from 'sweetalert2';

/**
 * THP Region 6 Hub - SweetAlert2 Design System Implementation
 * Adheres strictly to design.md (v2.0) sweet-alert-modal specs:
 * - Backdrop: rgba(15, 23, 42, 0.45) with backdrop-blur
 * - Container: Rounded 2xl (16px), shadow modal, max-width 440px, p-7
 * - Header-icon: 52px, ring-8 semantic tint
 * - Typography: Prompt/Inter font stack
 * - Buttons: Modern pill/soft radius matching design.md button-row
 */

const defaultCustomClass = {
  container: 'thp-swal-container',
  popup:
    'thp-swal-popup bg-white dark:bg-slate-900 rounded-2xl shadow-[0_25px_50px_-12px_rgba(15,23,42,0.22)] border border-slate-200 dark:border-slate-800 p-6 sm:p-7 max-w-[440px] text-slate-900 dark:text-white',
  title: 'text-base sm:text-lg font-bold text-slate-900 dark:text-white tracking-tight',
  htmlContainer: 'text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed mt-2',
  actions: 'flex items-center justify-end gap-2.5 mt-5 w-full',
  confirmButton:
    'px-4 py-2 bg-sky-600 hover:bg-sky-700 text-white rounded-lg shadow-xs font-medium text-xs sm:text-sm transition-colors cursor-pointer',
  cancelButton:
    'px-4 py-2 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800 rounded-lg font-medium text-xs sm:text-sm border border-slate-200 dark:border-slate-700 transition-colors cursor-pointer',
};

const baseSwal = Swal.mixin({
  buttonsStyling: false,
  showClass: {
    popup: 'swal2-show animate-in fade-in zoom-in-95 duration-150',
    backdrop: 'swal2-backdrop-show',
  },
  hideClass: {
    popup: 'swal2-hide animate-out fade-out zoom-out-95 duration-100',
  },
  customClass: defaultCustomClass,
});

/**
 * Success Alert Modal
 */
export async function sweetAlertSuccess(title: string, text?: string) {
  return baseSwal.fire({
    icon: 'success',
    title,
    text,
    confirmButtonText: 'ตกลง',
    customClass: {
      ...defaultCustomClass,
      confirmButton:
        'px-4 py-2 bg-sky-600 hover:bg-sky-700 text-white rounded-lg shadow-xs font-medium text-xs sm:text-sm transition-colors cursor-pointer',
    },
  });
}

/**
 * Error Alert Modal
 */
export async function sweetAlertError(title: string, text?: string) {
  return baseSwal.fire({
    icon: 'error',
    title,
    text,
    confirmButtonText: 'ตกลง',
    customClass: {
      ...defaultCustomClass,
      confirmButton:
        'px-4 py-2 bg-slate-800 hover:bg-slate-900 dark:bg-slate-700 dark:hover:bg-slate-600 text-white rounded-lg shadow-xs font-medium text-xs sm:text-sm transition-colors cursor-pointer',
    },
  });
}

/**
 * Warning Alert Modal
 */
export async function sweetAlertWarning(title: string, text?: string) {
  return baseSwal.fire({
    icon: 'warning',
    title,
    text,
    confirmButtonText: 'ตกลง',
    customClass: defaultCustomClass,
  });
}

/**
 * Modern Confirmation Dialog
 * Returns true if confirmed, false otherwise
 */
export async function sweetAlertConfirm({
  title,
  text,
  confirmButtonText = 'ยืนยัน',
  cancelButtonText = 'ยกเลิก',
  isDanger = false,
  icon = 'warning',
}: {
  title: string;
  text?: string;
  confirmButtonText?: string;
  cancelButtonText?: string;
  isDanger?: boolean;
  icon?: SweetAlertIcon;
}): Promise<boolean> {
  const result = await baseSwal.fire({
    icon,
    title,
    text,
    showCancelButton: true,
    confirmButtonText,
    cancelButtonText,
    reverseButtons: true,
    customClass: {
      ...defaultCustomClass,
      confirmButton: isDanger
        ? 'px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-lg shadow-xs font-medium text-xs sm:text-sm transition-colors cursor-pointer'
        : 'px-4 py-2 bg-sky-600 hover:bg-sky-700 text-white rounded-lg shadow-xs font-medium text-xs sm:text-sm transition-colors cursor-pointer',
      cancelButton:
        'px-4 py-2 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800 rounded-lg font-medium text-xs sm:text-sm border border-slate-200 dark:border-slate-700 transition-colors cursor-pointer',
    },
  });

  return result.isConfirmed;
}

/**
 * Fast Floating Toast Notification (Top Right)
 */
export function sweetAlertToast(
  type: 'success' | 'error' | 'warning' | 'info',
  title: string
) {
  const Toast = Swal.mixin({
    toast: true,
    position: 'top-end',
    showConfirmButton: false,
    timer: 3000,
    timerProgressBar: true,
    didOpen: (toast) => {
      toast.onmouseenter = Swal.stopTimer;
      toast.onmouseleave = Swal.resumeTimer;
    },
    customClass: {
      popup:
        'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-md rounded-xl text-slate-900 dark:text-white px-3 py-2 text-xs font-medium',
      title: 'text-xs font-semibold text-slate-900 dark:text-white',
    },
  });

  return Toast.fire({
    icon: type,
    title,
  });
}

export default baseSwal;
