import "server-only";
import { after } from "next/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import { dbError } from "@/lib/errors";
import { JOB_SNAPSHOT_COLUMNS, notifyJobChange, type JobSnapshot } from "@/lib/staffNotify";
import type { Database, JobStatus } from "@/lib/supabase/types";

/**
 * Job changes shared by the site (server actions) and the phone app (/api/app/*). The database client must act as the
 * signed-in person, so the normal row rules decide what they may change (staff: only status and checklist of their own
 * jobs).
 */

type Db = SupabaseClient<Database>;
type Result = { ok: true } | { ok: false; error: string };

export const JOB_STATUSES: JobStatus[] = ["scheduled", "in_progress", "completed", "cancelled"];
export { cleanChecklist } from "@/lib/checklist";

export async function setJobStatus(db: Db, actor: { orgId: string; staffId: string | null }, id: string, status: JobStatus): Promise<Result> {
  if (!JOB_STATUSES.includes(status)) return { ok: false, error: "Unknown status." };
  const { data: before } = status === "cancelled" ? await db.from("jobs").select(JOB_SNAPSHOT_COLUMNS).eq("id", id).single() : { data: null };
  const { data: updated, error } = await db.from("jobs").update({ status }).eq("id", id).select("id");
  if (error) return { ok: false, error: dbError(error) };
  if (!updated?.length) return { ok: false, error: "That job wasn't found." };
  if (before) {
    const { orgId, staffId } = actor;
    after(() => notifyJobChange(orgId, before as JobSnapshot, { ...(before as JobSnapshot), status }, staffId));
  }
  return { ok: true };
}

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
const HHMM = /^([01]\d|2[0-3]):[0-5]\d$/;

/**
 * Moves one job (one visit of a repeat: the others are their own jobs and stay put). startTime: "HH:MM", null for any
 * time, or undefined to keep the current time. The assigned person is told, as when the job is edited on the site.
 */
export async function setJobSchedule(db: Db, actor: { orgId: string; staffId: string | null }, id: string, date: string, startTime?: string | null): Promise<Result> {
  if (!ISO_DATE.test(date) || Number.isNaN(Date.parse(date + "T00:00:00Z"))) return { ok: false, error: "Choose a valid date." };
  if (startTime !== undefined && startTime !== null && !HHMM.test(startTime)) return { ok: false, error: "Invalid start time." };
  const { data: before } = await db.from("jobs").select(JOB_SNAPSHOT_COLUMNS).eq("id", id).single();
  const change = startTime === undefined ? { job_date: date } : { job_date: date, start_time: startTime };
  const { data: updated, error } = await db.from("jobs").update(change).eq("id", id).select("id");
  if (error) return { ok: false, error: dbError(error) };
  if (!updated?.length) return { ok: false, error: "That job wasn't found." };
  if (before) {
    const { orgId, staffId } = actor;
    after(() => notifyJobChange(orgId, before as JobSnapshot, { ...(before as JobSnapshot), ...change }, staffId));
  }
  return { ok: true };
}

export async function setJobChecklist(db: Db, id: string, checklist: { t: string; done: boolean }[]): Promise<Result> {
  const { data: updated, error } = await db.from("jobs").update({ checklist }).eq("id", id).select("id");
  if (error) return { ok: false, error: dbError(error) };
  if (!updated?.length) return { ok: false, error: "That job wasn't found." };
  return { ok: true };
}
