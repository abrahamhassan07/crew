import { jobsOnDate } from "@/lib/appJobs";
import { appError, appJson, isIsoDate, withAppViewer } from "@/lib/appApi";
import { aiAllowed } from "@/lib/billing";
import type { Organization } from "@/lib/supabase/types";

export const dynamic = "force-dynamic";

/** GET ?date=YYYY-MM-DD: the jobs on that day the person may see. */
export async function GET(req: Request) {
  return withAppViewer(req, async ({ db, viewer }) => {
    const date = new URL(req.url).searchParams.get("date");
    if (!isIsoDate(date)) return appError("Pick a valid date.", 400);
    const jobs = await jobsOnDate(db, date);
    if (!jobs) return appError("Couldn't load the jobs. Please try again.", 500);
    // firstName: for the app's "Good morning, Sam" (null when we don't know the person's name).
    const firstName = viewer.name?.trim().split(/\s+/)[0] || null;
    // voice: which spoken drafts the app's Create menu may offer (same rule as the site's floating mic: owners need AI on
    // their plan, staff need staff drafts switched on). The server checks again on every recording.
    const { data: org } = await db.from("organizations").select("*").eq("id", viewer.orgId).maybeSingle<Organization>();
    const voiceOk = viewer.isAdmin ? aiAllowed(org) : !!org?.staff_drafts_enabled && aiAllowed(org);
    const voice = { quote: voiceOk && !!org?.ai_voice_quote_enabled, invoice: voiceOk && !!org?.ai_voice_invoice_enabled };
    return appJson({ date, role: viewer.isAdmin ? "admin" : "staff", firstName, voice, jobs });
  });
}
