"use client";

import { RECURRENCE_LABEL } from "@/lib/recurrence";
import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Calendar, Clock, DollarSign, HardHat, MapPin, Phone, Receipt, Tag } from "lucide-react";
import { updateJobChecklist, updateJobNotes, updateJobStatus } from "@/app/(app)/actions";
import { useJobModal } from "@/components/JobModalContext";
import { JobPhotosPanel } from "@/components/JobPhotosPanel";
import { CreateInvoicePrompt } from "@/components/CreateInvoicePrompt";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { durationLabel, fmtDateLabel, fmtTime12 } from "@/lib/design";
import type { EnrichedJob } from "@/lib/design";
import type { JobStatus } from "@/lib/supabase/types";

const STATUS_STEPS: { value: JobStatus; label: string }[] = [
  { value: "scheduled", label: "Scheduled" },
  { value: "in_progress", label: "In Progress" },
  { value: "completed", label: "Completed" },
  { value: "cancelled", label: "Cancelled" },
];

function badgeStatus(status: JobStatus): "scheduled" | "in-progress" | "completed" | "cancelled" {
  return status === "in_progress" ? "in-progress" : status;
}

export function JobDetailClient({ job, invoiceId, serviceName }: { job: EnrichedJob; invoiceId: string | null; serviceName: string | null }) {
  // A scheduled job with no date is waiting to be booked in: show it as Unscheduled, as the Jobs list does.
  const unscheduled = !job.job_date && job.status === "scheduled";
  const router = useRouter();
  const { openJob } = useJobModal();
  const [pending, startTransition] = useTransition();
  const [checklist, setChecklist] = useState(job.checklist ?? []);
  const [notes, setNotes] = useState(job.notes);
  const [askInvoice, setAskInvoice] = useState(false);

  const setStatus = (status: JobStatus) => {
    startTransition(async () => {
      const result = await updateJobStatus(job.id, status);
      router.refresh();
      // Just finished and not billed yet: offer to start the invoice.
      if (result.ok && status === "completed" && !invoiceId) setAskInvoice(true);
    });
  };
  const createInvoice = () => router.push(`/invoices/new?job=${job.id}`);

  const toggleItem = (i: number) => {
    const next = checklist.map((c, k) => (k === i ? { ...c, done: !c.done } : c));
    setChecklist(next);
    startTransition(async () => {
      await updateJobChecklist(job.id, next);
    });
  };

  const saveNotes = () => {
    startTransition(async () => {
      const result = await updateJobNotes(job.id, notes);
      if (result.ok) router.refresh();
    });
  };

  const done = checklist.filter((c) => c.done).length;
  const pct = checklist.length ? (done / checklist.length) * 100 : 0;

  return (
    <div className="min-h-screen bg-page-bg">
      <div className="px-4 py-4 sm:px-6 sm:py-8 border-b border-line bg-card-bg">
        <div className="max-w-5xl mx-auto">
          <Link href="/jobs" className="text-sm font-semibold text-brand mb-2 sm:mb-3 inline-block">
            ← Jobs
          </Link>
          <div className="flex items-start justify-between gap-3 sm:gap-4">
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                {unscheduled ? (
                  <StatusBadge status="unscheduled" label="Unscheduled" showDot />
                ) : (
                  <StatusBadge status={badgeStatus(job.status)} label={STATUS_STEPS.find((s) => s.value === job.status)?.label ?? job.status} showDot />
                )}
                {job.recurrence !== "none" && <span className="text-xs px-2.5 py-1 rounded-full bg-neutral-bg text-ink-secondary">{RECURRENCE_LABEL[job.recurrence]}</span>}
              </div>
              <h1 className="text-xl sm:text-2xl font-bold text-ink-primary mt-2">{job.title || `${job.job_type} job`}</h1>
              <div className="text-sm text-ink-secondary mt-1">{job.client_name}</div>
            </div>
            <Button variant="secondary" size="md" className="shrink-0" onClick={() => openJob(job.id)}>
              Edit job
            </Button>
          </div>
        </div>
      </div>

      <div className="px-4 py-4 sm:px-6 sm:py-8">
        <div className="max-w-5xl mx-auto flex flex-col lg:flex-row gap-4 sm:gap-6 items-start">
          <div className="flex-[2] w-full flex flex-col gap-4 sm:gap-6">
            <Card className="p-4 sm:p-6 grid grid-cols-2 gap-x-4 gap-y-4 sm:gap-5">
              <Fact icon={MapPin} label="Address" value={job.address} wide />
              <Fact icon={Calendar} label="Date" value={fmtDateLabel(job.job_date)} />
              {job.start_time ? (
                <Fact icon={Clock} label="Time" value={`${fmtTime12(job.start_time)} · ${durationLabel(job.duration_minutes)}`} />
              ) : (
                <Fact icon={Clock} label="Duration" value={durationLabel(job.duration_minutes)} />
              )}
              {serviceName && <Fact icon={Tag} label="Service" value={serviceName} />}
              <Fact icon={HardHat} label="Assigned staff" value={job.staffName || "Unassigned"} />
              <Fact icon={DollarSign} label="Price" value={job.price != null ? `$${job.price.toFixed(2)}` : "—"} />
              {job.notes && <Fact icon={Phone} label="Notes" value={job.notes} wide />}
            </Card>

            <Card className="p-0">
              <div className="flex items-center justify-between px-5 py-4 border-b border-line">
                <h2 className="text-base font-bold text-ink-primary">Completion checklist</h2>
                <span className="text-sm font-semibold text-ink-secondary">{done} of {checklist.length}</span>
              </div>
              <div className="px-5 pt-3">
                <div className="h-1.5 rounded bg-neutral-bg overflow-hidden">
                  <div className="h-full bg-brand rounded" style={{ width: `${pct}%` }} />
                </div>
              </div>
              <div className="p-3">
                {checklist.map((c, i) => (
                  <label key={i} className="flex items-center gap-3 px-2 py-2 rounded-md cursor-pointer text-sm">
                    <input type="checkbox" checked={c.done} onChange={() => toggleItem(i)} className="w-[18px] h-[18px] accent-[var(--color-brand)]" />
                    <span style={{ textDecoration: c.done ? "line-through" : "none", color: c.done ? "var(--ink-muted)" : "var(--ink-primary)" }}>{c.t}</span>
                  </label>
                ))}
                {!checklist.length && <p className="text-sm text-ink-muted px-2 py-2">No checklist items for this job yet.</p>}
              </div>
            </Card>

            <Card className="p-0">
              <JobPhotosPanel jobId={job.id} />
            </Card>
          </div>

          <div className="flex-1 w-full flex flex-col gap-4 sm:gap-6">
            <Card className="p-4 sm:p-5">
              <h2 className="text-base font-bold text-ink-primary mb-3">Update status</h2>
              <div className="grid grid-cols-2 lg:grid-cols-1 gap-1.5">
                {STATUS_STEPS.map((s) => {
                  const active = job.status === s.value;
                  return (
                    <button
                      key={s.value}
                      onClick={() => !active && setStatus(s.value)}
                      disabled={pending}
                      className="h-10 px-3 rounded-lg border text-sm font-semibold text-left flex items-center gap-2"
                      style={active ? { background: "var(--ok-bg)", color: "var(--ok-fg)", borderColor: "var(--ok-fg)" } : { background: "#fff", color: "var(--ink-primary)", borderColor: "var(--field-border)" }}
                    >
                      {s.label}
                    </button>
                  );
                })}
              </div>
              {invoiceId ? (
                <Link href={`/invoices/${invoiceId}`} className="mt-3 h-10 px-3 rounded-lg border border-field-border text-sm font-semibold flex items-center gap-2 text-brand hover:bg-page-bg">
                  <Receipt className="w-4 h-4" />
                  View invoice
                </Link>
              ) : (
                job.status === "completed" && (
                  <button onClick={createInvoice} className="mt-3 w-full h-10 px-3 rounded-lg bg-brand text-white text-sm font-semibold flex items-center gap-2 hover:bg-brand-hover">
                    <Receipt className="w-4 h-4" />
                    Create invoice
                  </button>
                )
              )}
            </Card>

            <Card className="p-4 sm:p-5">
              <h2 className="text-base font-bold text-ink-primary mb-3">Internal notes</h2>
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={4}
                placeholder="Visible to your team only"
                className="w-full border border-field-border rounded-md p-3 text-sm outline-none focus:border-brand"
              />
              <div className="flex justify-end mt-2">
                <Button variant="primary" size="sm" onClick={saveNotes} disabled={pending || notes === job.notes}>Save notes</Button>
              </div>
            </Card>
          </div>
        </div>
      </div>
      {askInvoice && <CreateInvoicePrompt jobLabel={`${job.num} (${job.client_name})`} onCreate={createInvoice} onSkip={() => setAskInvoice(false)} />}
    </div>
  );
}

function Fact({ icon: Icon, label, value, wide }: { icon: typeof MapPin; label: string; value: string; wide?: boolean }) {
  // Two facts a row (also on phones, so the card stays short); the address and notes take the full width.
  return (
    <div className={wide ? "col-span-2" : "min-w-0"}>
      <div className="flex items-center gap-1.5 text-xs font-semibold text-ink-muted mb-1">
        <Icon className="w-3.5 h-3.5 text-brand" />
        {label}
      </div>
      <div className="text-sm font-semibold text-ink-primary break-words">{value}</div>
    </div>
  );
}
