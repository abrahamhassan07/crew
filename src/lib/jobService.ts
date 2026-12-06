import type { PricingType } from "@/lib/supabase/types";

/** A service from the Services list, as the job form needs it. */
export interface JobServiceOption {
  id: string;
  name: string;
  price: number;
  pricing_type: PricingType;
  duration_minutes: number;
}

/**
 * The job price a service gives for a visit of `minutes`:
 * Fixed is the service price; Hourly is the rate times the hours, to the cent.
 * Per m2 / Per load depend on the size of the job, so there is no price to fill in (null).
 */
export function servicePrice(service: Pick<JobServiceOption, "price" | "pricing_type">, minutes: number): number | null {
  if (service.pricing_type === "Fixed") return service.price;
  if (service.pricing_type === "Hourly") return Math.round(service.price * (minutes / 60) * 100) / 100;
  return null;
}

/** 60 -> "1h", 90 -> "1.5h", 45 -> "45 min", 75 -> "1h 15m". */
export function durationLabel(minutes: number): string {
  if (minutes < 60) return `${minutes} min`;
  if (minutes % 30 === 0) return `${minutes / 60}h`;
  return `${Math.floor(minutes / 60)}h ${minutes % 60}m`;
}

/** The service's name with how it's priced, for dropdowns: "Lawn mow · $80" / "Weeding · $55/h". */
export function serviceOptionLabel(s: JobServiceOption): string {
  const amount = `$${Number.isInteger(s.price) ? s.price : s.price.toFixed(2)}`;
  const unit = s.pricing_type === "Hourly" ? "/h" : s.pricing_type === "Per m2" ? "/m²" : s.pricing_type === "Per load" ? "/load" : "";
  return `${s.name} · ${amount}${unit}`;
}
