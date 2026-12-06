"use client";

import { createContext, Suspense, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { JobModal, type ClientOption, type JobDefaults, type StaffOption } from "@/components/JobModal";
import type { JobServiceOption } from "@/lib/jobService";
import { StaffJobDrawer } from "@/components/StaffJobDrawer";
import { ToastBanner, useToast } from "@/components/Toast";
import { formatPropertyAddress } from "@/lib/design";
import type { AppRole } from "@/lib/supabase/types";
import type { Job } from "@/lib/supabase/types";

/**
 * clients.address is a legacy flat field left over from before the
 * properties table existed — it's empty for virtually every client added
 * through the app now, so pull the address from their first property
 * instead (same "primary property" convention as the client profile page).
 */
async function loadClientOptions(supabase: ReturnType<typeof createClient>): Promise<ClientOption[]> {
  const [{ data: clients }, { data: properties }] = await Promise.all([
    supabase.from("clients").select("id, name, address, job_type").order("name"),
    supabase.from("properties").select("client_id, street, line2, suburb, state, postcode").order("created_at"),
  ]);

  const primaryAddressByClient = new Map<string, string>();
  for (const p of properties ?? []) {
    if (!primaryAddressByClient.has(p.client_id)) primaryAddressByClient.set(p.client_id, formatPropertyAddress(p));
  }

  return (clients ?? []).map((c) => ({ ...c, address: primaryAddressByClient.get(c.id) ?? c.address }));
}

/** The business's active services and its New Job defaults (Settings). Admins only. */
async function loadServicesAndDefaults(supabase: ReturnType<typeof createClient>): Promise<{ services: JobServiceOption[]; defaults: JobDefaults }> {
  const [{ data: services }, { data: org }] = await Promise.all([
    supabase.from("services").select("id, name, price, pricing_type, duration_minutes").eq("active", true).order("name"),
    supabase.from("organizations").select("default_service_id, default_start_time").maybeSingle(),
  ]);
  const list = (services ?? []).map((s) => ({ ...s, price: Number(s.price) }));
  return {
    services: list,
    defaults: {
      // A default service that has since been switched off is ignored.
      serviceId: org?.default_service_id && list.some((s) => s.id === org.default_service_id) ? org.default_service_id : null,
      startTime: org?.default_start_time ? String(org.default_start_time).slice(0, 5) : "09:00",
    },
  };
}

const EMPTY_SERVICES = { services: [] as JobServiceOption[], defaults: { serviceId: null, startTime: "09:00" } as JobDefaults };

interface JobModalState {
  mode: "new" | "edit";
  jobId: string | null;
  prefillDate?: string;
  prefillClientId?: string;
  /** HH:MM, e.g. from tapping a time on the schedule; otherwise the business's default start time. */
  prefillTime?: string;
}

interface JobModalContextValue {
  openNewJob: (prefillDate?: string, prefillClientId?: string, prefillTime?: string) => void;
  openJob: (jobId: string) => void;
}

const JobModalCtx = createContext<JobModalContextValue | null>(null);

export function useJobModal() {
  const ctx = useContext(JobModalCtx);
  if (!ctx) throw new Error("useJobModal must be used within JobModalProvider");
  return ctx;
}

export function JobModalProvider({ role, children }: { role: AppRole; children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const { toast, showToast } = useToast();
  // The job form remembers the page it was opened on: moving to another page (tab bar, menu, links) closes it.
  const [opened, setOpened] = useState<{ state: JobModalState; on: string } | null>(null);
  const state = opened && opened.on === pathname ? opened.state : null;
  const pathRef = useRef(pathname);
  useEffect(() => {
    pathRef.current = pathname;
  }, [pathname]);
  // Stable (callers keep their own deps); reads the current page when called.
  const setState = useCallback((next: JobModalState | null) => setOpened(next ? { state: next, on: pathRef.current } : null), []);
  const [job, setJob] = useState<Job | null>(null);
  const [staffOptions, setStaffOptions] = useState<StaffOption[]>([]);
  const [clientOptions, setClientOptions] = useState<ClientOption[]>([]);
  const [serviceData, setServiceData] = useState(EMPTY_SERVICES);
  const [loading, setLoading] = useState(false);

  const close = useCallback(() => {
    setState(null);
    setJob(null);
  }, [setState]);

  const openNewJob = useCallback(
    (prefillDate?: string, prefillClientId?: string, prefillTime?: string) => {
      setState({ mode: "new", jobId: null, prefillDate, prefillClientId, prefillTime });
      setJob(null);
      if (role === "admin") {
        setLoading(true);
        const supabase = createClient();
        Promise.all([
          supabase.from("staff").select("id, name").eq("active", true).order("name"),
          loadClientOptions(supabase),
          loadServicesAndDefaults(supabase),
        ]).then(([staffRes, clientOpts, services]) => {
          setStaffOptions(staffRes.data ?? []);
          setClientOptions(clientOpts);
          setServiceData(services);
          setLoading(false);
        });
      }
    },
    [role, setState],
  );

  const openJob = useCallback(
    (jobId: string) => {
      setState({ mode: "edit", jobId });
      setLoading(true);
      const supabase = createClient();
      const jobPromise = supabase.from("jobs").select("*").eq("id", jobId).single();
      const staffPromise =
        role === "admin"
          ? supabase.from("staff").select("id, name").eq("active", true).order("name")
          : Promise.resolve({ data: [] as StaffOption[] });
      const clientsPromise = role === "admin" ? loadClientOptions(supabase) : Promise.resolve([] as ClientOption[]);
      const servicesPromise = role === "admin" ? loadServicesAndDefaults(supabase) : Promise.resolve(EMPTY_SERVICES);

      Promise.all([jobPromise, staffPromise, clientsPromise, servicesPromise]).then(([jobRes, staffRes, clientOpts, services]) => {
        setJob(jobRes.data ?? null);
        setStaffOptions(staffRes.data ?? []);
        setClientOptions(clientOpts);
        setServiceData(services);
        setLoading(false);
      });
    },
    [role, setState],
  );

  const onSaved = useCallback(
    (message: string) => {
      close();
      showToast(message);
      // A delete from the job's own detail page (/jobs/[id]) leaves that
      // page pointed at a job that no longer exists — refreshing it just
      // 404s. Send the user back to the list instead in that one case.
      if (message === "Job deleted" && pathname.startsWith("/jobs/")) {
        router.push("/jobs");
      } else {
        router.refresh();
      }
    },
    [close, showToast, router, pathname],
  );

  const value = useMemo(() => ({ openNewJob, openJob }), [openNewJob, openJob]);

  return (
    <JobModalCtx.Provider value={value}>
      <Suspense fallback={null}>
        <NewJobFromAddress role={role} openNewJob={openNewJob} />
      </Suspense>
      {children}
      {state && !loading && role === "admin" && (
        <JobModal
          mode={state.mode}
          job={job}
          prefillDate={state.prefillDate}
          prefillClientId={state.prefillClientId}
          prefillTime={state.prefillTime}
          staffOptions={staffOptions}
          clientOptions={clientOptions}
          serviceOptions={serviceData.services}
          defaults={serviceData.defaults}
          onClose={close}
          onSaved={onSaved}
        />
      )}
      {state && !loading && role === "staff" && job && (
        <StaffJobDrawer job={job} onClose={close} onSaved={onSaved} />
      )}
      <ToastBanner message={toast} />
    </JobModalCtx.Provider>
  );
}

/**
 * The phone app's Create menu opens a page with ?new=job: open the New job form there and tidy the address.
 * Its own component inside <Suspense> because it reads the address (useSearchParams).
 */
function NewJobFromAddress({ role, openNewJob }: { role: AppRole; openNewJob: () => void }) {
  const router = useRouter();
  const pathname = usePathname();
  const wantsNewJob = useSearchParams().get("new") === "job";
  useEffect(() => {
    if (!wantsNewJob || role !== "admin") return;
    const rest = new URLSearchParams(window.location.search);
    rest.delete("new");
    router.replace(`${pathname}${rest.size ? `?${rest}` : ""}`, { scroll: false });
    // One tick later: the provider notes the new page in its own effect, which runs after this one, and the form
    // only stays open on the page it was opened on.
    // (Not cleared on re-run: tidying the address re-runs this effect, which must not cancel the opening.)
    setTimeout(openNewJob, 0);
  }, [wantsNewJob, role, pathname, router, openNewJob]);
  return null;
}
