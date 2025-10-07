import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatDate(date: string | Date) {
  const dt = typeof date === "string" ? new Date(date) : date;
  return dt.toLocaleString();
}

export function formatScore(score?: number | null) {
  if (score === undefined || score === null) {
    return "—";
  }
  return `${Math.round(score)}`;
}
