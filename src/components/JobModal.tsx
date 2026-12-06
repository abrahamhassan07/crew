"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { createJob, deleteJob, findInvoiceForJob, updateJob, type JobInput } from "@/app/(app)/actions";
import { CreateInvoicePrompt } from "@/components/CreateInvoicePrompt";
import { Button } from "@/components/ui/Button";
import { todayISO } from "@/lib/design";
import { ClientPicker, NEW_CLIENT, TextField, SelectField, TextAreaField } from "@/components/forms";
import { durationLabel, serviceOptionLabel, servicePrice, type JobServiceOption } from "@/lib/jobService";
import type { Job, JobStatus, Recurrence, Skill } from "@/lib/supabase/types";

const DURATIONS = [60, 90, 120, 150, 180, 240];

/** What a new job starts with (Settings → New job defaults). */
export interface JobDefaults {
  serviceId: string | null;
  startTime: string; // HH:MM
}
const FALLBACK_DEFAULTS: JobDefaults = { serviceId: null, startTime: "09:00" };

export interface StaffOption {
  id: string;
  name: string;
}

export interface ClientOption {
  id: string;
  name: string;
  address: string | null;
  job_type: Skill;
}

function toInput(job: Job | null, prefillDate: string | undefined, defaults: JobDefaults, services: JobServiceOption[]): JobInput {
  if (job) {
    return {
      client: job.client_name,
      address: job.address,
      type: job.job_type,
      status: job.status,
      date: job.job_date,
      startTime: job.start_time ? job.start_time.slice(0, 5) : null,
      duration: job.duration_minutes,
      price: job.price,
      staffId: job.assigned_staff_id,
      notes: job.notes,
      repeat: job.recurrence,
      clientId: job.client_id,
      serviceId: job.service_id,
    };
  }
  const service = services.find((s) => s.id === defaults.serviceId);
  const duration = service?.duration_minutes ?? 90;
  return {
    client: "",
    address: "",
    type: "cleaning",
    status: "scheduled",
    date: prefillDate || todayISO(),
    startTime: defaults.startTime,
    duration,
    price: service ? servicePrice(service, duration) : null,
    staffId: null,
    notes: "",
    repeat: "none",
    clientId: null,
    serviceId: service?.id ?? null,
  };
}

export function JobModal({
  mode,
  job,
  prefillDate,
  prefillClientId,
  prefillTime,
  staffOptions,
  clientOptions,
  serviceOptions = [],
  defaults: savedDefaults = FALLBACK_DEFAULTS,
  onClose,
  onSaved,
}: {
  mode: "new" | "edit";
  job: Job | null;
  prefillDate?: string;
  prefillClientId?: string;
  /** HH:MM from tapping a time on the schedule; replaces the default start time. */
  prefillTime?: string;
  staffOptions: StaffOption[];
  clientOptions: ClientOption[];
  serviceOptions?: JobServiceOption[];
  defaults?: JobDefaults;
  onClose: () => void;
  onSaved: (message: string) => void;
}) {
  const defaults = prefillTime ? { ...savedDefaults, startTime: prefillTime } : savedDefaults;
  const prefillClient = !job && prefillClientId ? clientOptions.find((c) => c.id === prefillClientId) : undefined;
  const [form, setForm] = useState<JobInput>(() => {
    const base = toInput(job, prefillDate, defaults, serviceOptions);
    return prefillClient ? { ...base, clientId: prefillClient.id, client: prefillClient.name, address: prefillClient.address ?? "", type: prefillClient.job_type } : base;
  });
  const [selectedClientId, setSelectedClientId] = useState(job?.client_id ?? prefillClient?.id ?? "");
  const [newContact, setNewContact] = useState({ email: "", phone: "" });
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const [askInvoice, setAskInvoice] = useState(false);
  // An hourly service's price follows the duration until the price is typed over by hand.
  const [priceFollowsHours, setPriceFollowsHours] = useState(
    () => mode === "new" && serviceOptions.find((s) => s.id === defaults.serviceId)?.pricing_type === "Hourly",
  );
  const selectedService = serviceOptions.find((s) => s.id === form.serviceId);
  const router = useRouter();

  const set = <K extends keyof JobInput>(key: K, value: JobInput[K]) =>
    setForm((f) => ({ ...f, [key]: value }));

  const selectClient = (clientId: string) => {
    setSelectedClientId(clientId);
    const client = clientOptions.find((c) => c.id === clientId);
    if (!client) {
      // "New client" or (when editing) no linked client: keep whatever name/address is typed.
      setForm((f) => ({ ...f, clientId: null }));
      return;
    }
    setForm((f) => ({ ...f, clientId: client.id, client: client.name, address: client.address ?? f.address, type: client.job_type }));
  };

  const selectService = (serviceId: string) => {
    const service = serviceOptions.find((s) => s.id === serviceId);
    if (!service) {
      setForm((f) => ({ ...f, serviceId: serviceId || null }));
      setPriceFollowsHours(false);
      return;
    }
    // Per m2 / per load services have no set total, so the price box keeps whatever is in it.
    const price = servicePrice(service, service.duration_minutes);
    setForm((f) => ({ ...f, serviceId: service.id, duration: service.duration_minutes, price: price ?? f.price }));
    setPriceFollowsHours(service.pricing_type === "Hourly");
  };

  const changeDuration = (minutes: number) => {
    setForm((f) => ({
      ...f,
      duration: minutes,
      price: priceFollowsHours && selectedService ? servicePrice(selectedService, minutes) : f.price,
    }));
  };

  // A service or job can last any length; show it even when it isn't one of the usual choices.
  const durations = Array.from(new Set([...DURATIONS, form.duration])).sort((a, b) => a - b);
  const serviceChoices = [
    { value: "", label: "No service" },
    ...serviceOptions.map((s) => ({ value: s.id, label: serviceOptionLabel(s) })),
    // Editing a job whose service has since been switched off: keep it selectable rather than silently dropping it.
    ...(form.serviceId && !selectedService ? [{ value: form.serviceId, label: "Service no longer offered" }] : []),
  ];
  const priceHelp =
    selectedService?.pricing_type === "Hourly"
      ? priceFollowsHours
        ? `$${selectedService.price}/h × ${durationLabel(form.duration)}`
        : undefined
      : selectedService && servicePrice(selectedService, form.duration) == null
        ? `Priced ${selectedService.pricing_type === "Per m2" ? "per m²" : "per load"}: enter the total`
        : undefined;

  const isNewClient = mode === "new" && selectedClientId === NEW_CLIENT;

  const save = () => {
    setError(null);
    if (mode === "new" && !form.clientId && !isNewClient) {
      setError("Choose a client, or pick \u201cNew client\u201d to add one.");
      return;
    }
    startTransition(async () => {
      const result =
        mode === "new" ? await createJob(isNewClient ? { ...form, clientId: null, newClient: newContact } : form) : await updateJob(job!.id, form);
      if (!result.ok) {
        setError(result.error ?? "Something went wrong.");
        return;
      }
      // Just marked completed and not billed yet: offer to start the invoice before closing.
      if (mode === "edit" && job && job.status !== "completed" && form.status === "completed") {
        const { invoiceId } = await findInvoiceForJob(job.id);
        if (!invoiceId) {
          setAskInvoice(true);
          return;
        }
      }
      onSaved(mode === "new" ? "Job created" : "Job updated");
    });
  };

  const remove = () => {
    if (!job) return;
    startTransition(async () => {
      const result = await deleteJob(job.id);
      if (!result.ok) {
        setError(result.error ?? "Could not delete job.");
        return;
      }
      onSaved("Job deleted");
    });
  };

  return (
    <>
      <div onClick={onClose} className="fixed inset-0 bg-black/45 z-100" />
      <div className="fixed top-0 right-0 bottom-0 w-full sm:w-[480px] bg-card-bg shadow-2xl overflow-y-auto p-6 z-101 flex flex-col gap-3.5">
        <div className="font-bold text-lg mb-1">
          {mode === "edit" ? "Edit Job" : "New Job"}
        </div>

        {(mode === "new" || clientOptions.length > 0) && (
          <ClientPicker
            clients={clientOptions}
            value={selectedClientId}
            allowNew={mode === "new"}
            clearable={mode === "edit"}
            emptyLabel={mode === "edit" ? "Custom / not in directory" : "Select a client"}
            onChange={selectClient}
          />
        )}

        <TextField label="Client name" required value={form.client} onChange={(e) => set("client", e.target.value)} />

        <TextField label="Address" required value={form.address} onChange={(e) => set("address", e.target.value)} />

        {isNewClient && (
          <div className="flex gap-2.5">
            <TextField label="Email" type="email" className="flex-1" value={newContact.email} onChange={(e) => setNewContact({ ...newContact, email: e.target.value })} />
            <TextField label="Phone" className="flex-1" value={newContact.phone} onChange={(e) => setNewContact({ ...newContact, phone: e.target.value })} />
          </div>
        )}

        {serviceChoices.length > 1 && (
          <SelectField label="Service" value={form.serviceId ?? ""} onChange={(e) => selectService(e.target.value)} options={serviceChoices} />
        )}

        <div className="flex gap-2.5">
          <SelectField
            label="Job type"
            className="flex-1"
            value={form.type}
            onChange={(e) => set("type", e.target.value as Skill)}
            options={[
              { value: "cleaning", label: "Cleaning" },
              { value: "gardening", label: "Gardening" },
              { value: "both", label: "Cleaning + Gardening" },
            ]}
          />
          <SelectField
            label="Status"
            className="flex-1"
            value={form.status}
            onChange={(e) => set("status", e.target.value as JobStatus)}
            options={[
              { value: "scheduled", label: "Scheduled" },
              { value: "in_progress", label: "In Progress" },
              { value: "completed", label: "Completed" },
              { value: "cancelled", label: "Cancelled" },
            ]}
          />
        </div>

        <label className="flex items-center gap-2 text-sm text-ink-secondary -mb-1">
          <input
            type="checkbox"
            checked={form.date == null}
            onChange={(e) => {
              if (e.target.checked) {
                setForm((f) => ({ ...f, date: null, startTime: null, repeat: "none" }));
              } else {
                setForm((f) => ({ ...f, date: prefillDate || todayISO(), startTime: defaults.startTime }));
              }
            }}
            className="accent-brand"
          />
          Leave unscheduled
        </label>

        {form.date != null && (
          <div className="flex gap-2.5">
            <TextField label="Date" required type="date" className="flex-1" value={form.date} onChange={(e) => set("date", e.target.value)} />
            <TextField label="Start time" required type="time" className="flex-1" value={form.startTime ?? ""} onChange={(e) => set("startTime", e.target.value)} />
          </div>
        )}

        <div className="flex gap-2.5">
          <SelectField
            label="Duration"
            className="flex-1"
            value={form.duration}
            onChange={(e) => changeDuration(Number(e.target.value))}
            options={durations.map((d) => ({ value: String(d), label: durationLabel(d) }))}
          />
          <TextField
            label="Price ($)"
            type="number"
            className="flex-1"
            value={form.price ?? ""}
            help={priceHelp}
            onChange={(e) => {
              setPriceFollowsHours(false);
              set("price", e.target.value === "" ? null : Number(e.target.value));
            }}
          />
        </div>

        <div className="flex gap-2.5">
          <SelectField
            label="Assigned staff"
            className="flex-1"
            value={form.staffId ?? ""}
            onChange={(e) => set("staffId", e.target.value || null)}
            options={[{ value: "", label: "Unassigned" }, ...staffOptions.map((s) => ({ value: s.id, label: s.name }))]}
          />
          <SelectField
            label="Repeat"
            className="flex-1"
            value={form.repeat}
            onChange={(e) => set("repeat", e.target.value as Recurrence)}
            disabled={mode === "edit" || form.date == null}
            options={[
              { value: "none", label: "Does not repeat" },
              { value: "weekly", label: "Weekly" },
              { value: "fortnightly", label: "Fortnightly" },
              { value: "every3weeks", label: "Every 3 weeks" },
              { value: "every4weeks", label: "Every 4 weeks" },
              { value: "monthly", label: "Monthly" },
            ]}
          />
        </div>

        <TextAreaField label="Notes" value={form.notes} onChange={(e) => set("notes", e.target.value)} rows={3} />

        {error && <p className="text-sm text-danger">{error}</p>}

        <div className="flex gap-2.5 mt-1.5 items-center">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          {mode === "edit" && (
            <button
              onClick={remove}
              disabled={pending}
              className="px-4 py-2.5 rounded-md border text-sm font-semibold disabled:opacity-60"
              style={{ borderColor: "var(--bad-fg)", background: "var(--bad-bg)", color: "var(--bad-fg)" }}
            >
              Delete
            </button>
          )}
          <div className="flex-1" />
          <Button variant="primary" onClick={save} disabled={pending}>
            {pending ? "Saving…" : "Save"}
          </Button>
        </div>
      </div>
      {askInvoice && job && (
        <CreateInvoicePrompt
          jobLabel={`${job.num} (${form.client})`}
          onCreate={() => {
            onSaved("Job updated");
            router.push(`/invoices/new?job=${job.id}`);
          }}
          onSkip={() => onSaved("Job updated")}
        />
      )}
    </>
  );
}
