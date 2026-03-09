import { useQuery } from "@tanstack/react-query";

export function useTimezone(): string {
  const { data } = useQuery<{ timezone: string }>({
    queryKey: ["/api/system/timezone"],
    staleTime: 10 * 60 * 1000,
    gcTime: 30 * 60 * 1000,
  });
  return data?.timezone || "Asia/Tokyo";
}

export function formatDateWithTimezone(
  date: Date | string,
  timezone: string,
  options?: Intl.DateTimeFormatOptions
): string {
  const d = typeof date === "string" ? new Date(date) : date;
  const defaultOptions: Intl.DateTimeFormatOptions = {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: timezone,
  };
  return d.toLocaleString("ja-JP", { ...defaultOptions, ...options });
}

export function formatShortDateWithTimezone(
  date: Date | string,
  timezone: string
): string {
  const d = typeof date === "string" ? new Date(date) : date;
  return d.toLocaleString("ja-JP", {
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: timezone,
  });
}

export function formatDateOnlyWithTimezone(
  date: Date | string,
  timezone: string
): string {
  const d = typeof date === "string" ? new Date(date) : date;
  return d.toLocaleDateString("ja-JP", { timeZone: timezone });
}
