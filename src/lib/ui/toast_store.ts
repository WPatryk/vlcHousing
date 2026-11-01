import { useSyncExternalStore } from 'react';
import { Language } from '@/lib/i18n/translations';

type ToastText = string | ((language: Language) => string);

export type ToastType = 'info' | 'success' | 'warning' | 'error';

export interface ToastAction {
  label: ToastText;
  onClick: () => void | Promise<void>;
  variant?: 'primary' | 'secondary';
}

export interface Toast {
  id: string;
  message: ToastText;
  type: ToastType;
  duration: number;
  action?: ToastAction;
  createdAt: number;
}

export interface ToastInput {
  message: ToastText;
  type?: ToastType;
  duration?: number;
  action?: ToastAction;
}

const DEFAULT_DURATION_MS = 4000;
const MAX_TOASTS = 5;
const EMPTY_SERVER_TOASTS: Toast[] = [];

let toasts: Toast[] = [];
const listeners = new Set<(toasts: Toast[]) => void>();
const timers = new Map<string, ReturnType<typeof setTimeout>>();
let idCounter = 0;

function notifyListeners(): void {
  const snapshot = [...toasts];
  listeners.forEach((listener) => listener(snapshot));
}

export function showToast(input: ToastInput | string): string {
  const config = typeof input === 'string' ? { message: input } : input;
  idCounter += 1;
  const id = 'toast-' + Date.now() + '-' + idCounter;
  const duration = config.duration !== undefined ? config.duration : DEFAULT_DURATION_MS;

  const newToast: Toast = {
    id,
    message: config.message,
    type: config.type || 'info',
    duration,
    action: config.action,
    createdAt: Date.now(),
  };

  // Evict oldest if queue full
  if (toasts.length >= MAX_TOASTS) {
    const oldest = toasts[0];
    dismissToast(oldest.id);
  }

  toasts = [...toasts, newToast];

  if (duration > 0) {
    const timer = setTimeout(() => {
      dismissToast(id);
    }, duration);
    timers.set(id, timer);
  }

  notifyListeners();
  return id;
}

export function dismissToast(id: string): void {
  const timer = timers.get(id);
  if (timer) {
    clearTimeout(timer);
    timers.delete(id);
  }

  const previousCount = toasts.length;
  toasts = toasts.filter((t) => t.id !== id);

  if (toasts.length !== previousCount) {
    notifyListeners();
  }
}

export function dismissAllToasts(): void {
  timers.forEach((timer) => clearTimeout(timer));
  timers.clear();

  if (toasts.length > 0) {
    toasts = [];
    notifyListeners();
  }
}

export function getToasts(): Toast[] {
  return toasts;
}

export function subscribeToasts(listener: (toasts: Toast[]) => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function resetToastStore(): void {
  dismissAllToasts();
  idCounter = 0;
  listeners.clear();
}

export function useToasts(): Toast[] {
  return useSyncExternalStore(
    subscribeToasts,
    getToasts,
    () => EMPTY_SERVER_TOASTS
  );
}
