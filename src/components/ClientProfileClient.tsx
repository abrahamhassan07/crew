"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FileText, Mail, MessageSquare, MoreHorizontal, Navigation, Pencil, Phone, Plus, Trash2 } from "lucide-react";
import { addClientNote, deleteClient, deleteJobs } from "@/app/(app)/actions";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { Tabs } from "@/components/ui/Tabs";
import { useJobModal } from "@/components/JobModalContext";
import { initialsOf, type EnrichedJob } from "@/lib/design";
import { RecurringServicesPanel } from "@/components/RecurringServicesPanel";
import type { Client, ClientNote, Property, RecurringService } from "@/lib/supabase/types";

function fmtDateTime(iso: string) {
  return new Date(iso).toLocaleString("en-AU", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" });
}

type BadgeKey = "scheduled" | "in-progress" | "completed" | "cancelled" | "unscheduled";

function jobBadge(job: EnrichedJob): { key: BadgeKey; label: string } {
  if (!job.job_date && job.status === "scheduled") return { key: "unscheduled", label: "Unscheduled" };
  if (job.status === "in_progress") return { key: "in-progress", label: "In progress" };
  if (job.status === "completed") return { key: "completed", label: "Completed" };
  if (job.status === "cancelled") return { key: "cancelled", label: "Cancelled" };
  return { key: "scheduled", label: "Scheduled" };
}

function JobRow({ job, checked, onToggle }: { job: EnrichedJob; checked: boolean; onToggle: () => void }) {
  const badge = jobBadge(job);
  return (
    <div className={`flex items-center gap-3 border-t border-line-soft first:border-t-0 -mx-2 px-2 rounded-md ${checked ? "bg-ok-bg/40" : ""}`}>
      <input type="checkbox" checked={checked} onChange={onToggle} aria-label={`Select ${job.num}`} className="w-4 h-4 shrink-0 accent-[var(--color-brand)]" />
      <JobRowLink job={job} badge={badge} />
    </div>
  );
}

function JobRowLink({ job, badge }: { job: EnrichedJob; badge: ReturnType<typeof jobBadge> }) {
  return (
    <Link href={`/jobs/${job.id}`} className="flex-1 min-w-0 flex flex-wrap items-center gap-x-4 gap-y-1.5 py-3 hover:bg-page-bg px-2 rounded-md transition-colors">
      <div className="w-20 shrink-0 text-sm font-semibold text-ink-primary">{job.num}</div>
      <div className="flex-1 min-w-[160px]">
        <div className="text-sm font-semibold text-ink-primary">{job.title || job.typeLabel}</div>
        <div className="text-xs text-ink-muted">{job.job_date ? `${job.dateLabel}${job.timeLabel ? ` · ${job.timeLabel}` : ""}` : "Not scheduled"}</div>
      </div>
      <div className="w-32 shrink-0 text-sm text-ink-secondary truncate">{job.assigned_staff_id ? job.staffName : "Unassigned"}</div>
      <div className="w-20 shrink-0 text-sm text-right text-ink-secondary">{job.price != null ? `$${job.price.toFixed(2)}` : "—"}</div>
      <div className="shrink-0">
        <StatusBadge status={badge.key} label={badge.label} showDot />
      </div>
    </Link>
  );
}

function GroupHeader({ label, group, selected, onToggle }: { label: string; group: EnrichedJob[]; selected: Set<string>; onToggle: () => void }) {
  const all = group.length > 0 && group.every((j) => selected.has(j.id));
  return (
    <label className="flex items-center gap-3 mb-1 cursor-pointer">
      <input type="checkbox" checked={all} onChange={onToggle} aria-label={`Select all ${label}`} className="w-4 h-4 accent-[var(--color-brand)]" />
      <span className="text-xs font-bold uppercase tracking-wide text-ink-muted">{label}</span>
    </label>
  );
}

function QuickAction({
  icon: Icon,
  label,
  href,
  external,
  onClick,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  href?: string;
  external?: boolean;
  onClick?: () => void;
}) {
  const cls = "shrink-0 min-w-[68px] flex flex-col items-center gap-1 px-3 py-2 rounded-lg bg-ok-bg/60 text-brand text-xs font-semibold hover:bg-ok-bg transition-colors";
  const inner = (
    <>
      <Icon className="w-5 h-5" />
      {label}
    </>
  );
  if (onClick) return <button type="button" onClick={onClick} className={cls}>{inner}</button>;
  if (href?.startsWith("/")) return <Link href={href} className={cls}>{inner}</Link>;
  return (
    <a href={href} className={cls} {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
      {inner}
    </a>
  );
}

export function ClientProfileClient({
  client,
  properties,
  notes,
  jobs,
  today,
  recurring, documentCount,
}: {
  client: Client;
  properties: Property[];
  notes: (ClientNote & { staffName: string | null })[];
  jobs: EnrichedJob[];
  today: string;
  recurring: RecurringService[];
  documentCount: number;
}) {
  const router = useRouter();
  const { openNewJob } = useJobModal();

  // Upcoming work first (soonest at the top, unscheduled last), then history newest-first.
  const byDateTime = (a: EnrichedJob, b: EnrichedJob) => (a.job_date ?? "").localeCompare(b.job_date ?? "") || (a.start_time ?? "").localeCompare(b.start_time ?? "");
  const upcoming = jobs
    .filter((j) => !j.job_date || j.job_date >= today)
    .sort((a, b) => (a.job_date && b.job_date ? byDateTime(a, b) : a.job_date ? -1 : b.job_date ? 1 : a.num.localeCompare(b.num)));
  const history = jobs.filter((j) => j.job_date && j.job_date < today).sort((a, b) => byDateTime(b, a));
  const [noteDraft, setNoteDraft] = useState("");
  const [pending, startTransition] = useTransition();

  const primary = properties[0] ?? null;
  const primaryAddress = primary ? `${primary.street}${primary.line2 ? `, ${primary.line2}` : ""}, ${primary.suburb} ${primary.state} ${primary.postcode}` : "";
  const dial = client.phone ? client.phone.replace(/[^\d+]/g, "") : "";
  const hasCare = !!(client.care_provider || client.case_manager);
  const [menuOpen, setMenuOpen] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [selected, setSelected] = useState<Set<string>>(() => new Set());
  const [confirmJobs, setConfirmJobs] = useState(false);
  const [jobsError, setJobsError] = useState<string | null>(null);
  const toggleJob = (id: string) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  const toggleGroup = (group: EnrichedJob[]) =>
    setSelected((prev) => {
      const next = new Set(prev);
      const all = group.every((j) => next.has(j.id));
      for (const j of group) {
        if (all) next.delete(j.id);
        else next.add(j.id);
      }
      return next;
    });
  const deleteSelected = () => {
    setJobsError(null);
    startTransition(async () => {
      const result = await deleteJobs([...selected]);
      if (!result.ok) return setJobsError(result.error ?? "Couldn't delete those jobs.");
      setSelected(new Set());
      setConfirmJobs(false);
      router.refresh();
    });
  };
  const selectedJobs = jobs.filter((j) => selected.has(j.id));
  const selectedLinkedToSeries = selectedJobs.some((j) => j.series_id);
  const confirmDelete = () => {
    setDeleteError(null);
    startTransition(async () => {
      const result = await deleteClient(client.id);
      if (!result.ok) return setDeleteError(result.error ?? "Couldn't delete this client.");
      router.push("/clients");
      router.refresh();
    });
  };

  const addNote = () => {
    const text = noteDraft.trim();
    if (!text) return;
    startTransition(async () => {
      const result = await addClientNote(client.id, text);
      if (result.ok) {
        setNoteDraft("");
        router.refresh();
      }
    });
  };

  return (
    <div className="min-h-screen bg-page-bg">
      <div className="px-4 py-4 sm:px-6 sm:py-8 border-b border-line bg-card-bg">
        <div className="max-w-[1600px] mx-auto">
          <Link href="/clients" className="text-sm font-semibold text-brand mb-2 sm:mb-3 inline-block hover:text-brand-hover">
            ← Clients
          </Link>
          <div className="flex items-start justify-between gap-3 sm:gap-4">
            <div className="flex items-center gap-3 sm:gap-4 min-w-0">
              <div className="w-11 h-11 sm:w-14 sm:h-14 rounded-full bg-forest text-white flex items-center justify-center font-bold sm:text-lg shrink-0">
                {initialsOf(client.name)}
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-x-3 gap-y-1 flex-wrap">
                  <h1 className="text-xl sm:text-2xl font-bold text-ink-primary">{client.name}</h1>
                  <StatusBadge status={client.status.toLowerCase() as "lead" | "active" | "inactive" | "archived"} label={client.status} showDot />
                </div>
                <div className="text-sm text-ink-secondary mt-0.5 sm:mt-1">{client.company || "Residential client"}</div>
                {client.tags.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {client.tags.map((t) => (
                      <span key={t} className="px-2.5 py-0.5 rounded-full bg-neutral-bg text-ink-secondary text-xs">
                        {t}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
            {/* Delete lives behind ··· so it isn't one tap away next to Edit. */}
            <div className="flex items-center gap-2 shrink-0">
              <Link href={`/clients/${client.id}/edit`}>
                <Button variant="secondary" size="md" aria-label="Edit client">
                  <Pencil className="w-4 h-4" />
                  <span className="hidden sm:inline">Edit client</span>
                </Button>
              </Link>
              <div className="relative">
                <Button variant="secondary" size="md" onClick={() => setMenuOpen((v) => !v)} aria-label="More actions" aria-haspopup="menu" aria-expanded={menuOpen}>
                  <MoreHorizontal className="w-4 h-4" />
                </Button>
                {menuOpen && (
                  <>
                    <button type="button" aria-label="Close menu" className="fixed inset-0 z-40 cursor-default" onClick={() => setMenuOpen(false)} />
                    <div role="menu" className="absolute right-0 top-11 z-50 w-52 bg-card-bg border border-line rounded-lg shadow-lg py-1.5">
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setMenuOpen(false);
                          setConfirmingDelete(true);
                        }}
                        className="w-full flex items-center gap-2.5 px-3.5 py-2.5 text-sm font-medium text-danger hover:bg-page-bg"
                      >
                        <Trash2 className="w-4 h-4" />
                        Delete client
                      </button>
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* What you reach for on site: call, text, email, directions, and booking the next job or quote. */}
          <div className="flex gap-2 mt-4 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden -mx-4 px-4 sm:mx-0 sm:px-0">
            {dial && <QuickAction href={`tel:${dial}`} icon={Phone} label="Call" />}
            {dial && <QuickAction href={`sms:${dial}`} icon={MessageSquare} label="Text" />}
            {client.email && <QuickAction href={`mailto:${client.email}`} icon={Mail} label="Email" />}
            {primaryAddress && (
              <QuickAction href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(primaryAddress)}`} icon={Navigation} label="Directions" external />
            )}
            <QuickAction onClick={() => openNewJob(undefined, client.id)} icon={Plus} label="New job" />
            <QuickAction href={`/quotes/new?clientId=${client.id}`} icon={FileText} label="New quote" />
          </div>
          {confirmingDelete && (
            <div className="mt-4 p-4 rounded-lg border border-line bg-page-bg text-sm">
              {documentCount > 0 ? (
                <p className="text-ink-secondary">
                  {client.name} has {documentCount} quote{documentCount === 1 ? "" : "s"} or invoice{documentCount === 1 ? "" : "s"}, which must be kept for your records, so they can&apos;t be deleted. Set their status to Archived instead (Edit client).
                </p>
              ) : (
                <>
                  <p className="font-semibold text-ink-primary mb-1">Delete {client.name}? This can&apos;t be undone.</p>
                  <p className="text-ink-secondary mb-3">
                    Their properties, contacts, notes, requests and recurring services will be deleted too. {jobs.length > 0 ? `Their ${jobs.length} job${jobs.length === 1 ? "" : "s"} will stay on the schedule but won't be linked to a client. ` : ""}This client has no quotes or invoices.
                  </p>
                  {deleteError && <p className="text-danger mb-2">{deleteError}</p>}
                  <div className="flex gap-2">
                    <Button variant="danger" size="sm" onClick={confirmDelete} disabled={pending}>
                      {pending ? "Deleting…" : "Yes, delete client"}
                    </Button>
                    <Button variant="secondary" size="sm" onClick={() => setConfirmingDelete(false)} disabled={pending}>
                      Cancel
                    </Button>
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      </div>

      <div className="px-4 py-4 sm:px-6 sm:py-8">
        <div className="max-w-[1600px] mx-auto flex flex-col gap-4 sm:gap-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {/* Contact and address share one card; care details only show when there are some. */}
            <Card className={`p-4 grid grid-cols-1 sm:grid-cols-2 gap-4 ${hasCare ? "sm:col-span-2" : "sm:col-span-3"}`}>
            <div>
              <div className="text-xs font-semibold text-ink-muted mb-2">Contact</div>
              {client.phone && (
                <a href={`tel:${client.phone.replace(/\s/g, "")}`} className="flex items-center gap-2 text-sm font-semibold text-ink-primary">
                  <Phone className="w-3.5 h-3.5 text-brand" />
                  {client.phone}
                </a>
              )}
              {client.email && (
                <a href={`mailto:${client.email}`} className="flex items-center gap-2 text-sm text-ink-primary mt-1.5">
                  <Mail className="w-3.5 h-3.5 text-brand" />
                  {client.email}
                </a>
              )}
              {!client.phone && !client.email && <div className="text-sm text-ink-muted">—</div>}
            </div>
            <div>
              <div className="text-xs font-semibold text-ink-muted mb-2">Primary address</div>
              <div className="text-sm text-ink-primary">{primaryAddress || "—"}</div>
              {!hasCare && (
                <Link href={`/clients/${client.id}/edit#care`} className="inline-block mt-2 text-xs font-semibold text-brand hover:text-brand-hover">
                  + Add care details
                </Link>
              )}
            </div>
            </Card>
            {hasCare && (
              <Card className="p-4">
                <div className="text-xs font-semibold text-ink-muted mb-2">Care details</div>
                <div className="text-sm text-ink-primary">{client.care_provider ?? "—"}</div>
                <div className="text-xs text-ink-secondary mt-1">{client.case_manager ? `Case manager: ${client.case_manager}` : ""}</div>
              </Card>
            )}
          </div>

          <Tabs
            tabs={[
              {
                id: "overview",
                label: "Overview",
                content: (
                  <Card className="p-6 mt-6">
                    <h2 className="text-base font-bold text-ink-primary mb-3">Recent notes</h2>
                    <textarea
                      value={noteDraft}
                      onChange={(e) => setNoteDraft(e.target.value)}
                      rows={3}
                      placeholder="Add a note for your team. Clients never see these."
                      className="w-full border border-field-border rounded-md p-3 text-sm outline-none focus:border-brand"
                    />
                    <div className="flex justify-end my-2">
                      <Button variant="primary" size="sm" onClick={addNote} disabled={pending || !noteDraft.trim()}>
                        Add note
                      </Button>
                    </div>
                    {notes.slice(0, 3).map((n) => (
                      <div key={n.id} className="py-2.5 border-t border-line-soft text-sm">
                        <div className="whitespace-pre-wrap text-ink-primary">{n.text}</div>
                        <div className="text-xs text-ink-muted mt-1">{n.staffName ?? "Unknown"} · {fmtDateTime(n.created_at)}</div>
                      </div>
                    ))}
                    {!notes.length && <p className="text-sm text-ink-muted pt-2">No notes yet.</p>}
                  </Card>
                ),
              },
              {
                id: "recurring",
                label: "Recurring",
                count: recurring.length,
                content: <RecurringServicesPanel clientId={client.id} services={recurring} />,
              },
              {
                id: "jobs",
                label: "Jobs",
                count: jobs.length,
                content: (
                  <Card className="p-6 mt-6">
                    <div className="flex items-center justify-between gap-3 mb-1">
                      <h2 className="text-base font-bold text-ink-primary">Jobs for {client.name}</h2>
                      <Button variant="primary" size="sm" onClick={() => openNewJob(undefined, client.id)}>
                        <Plus className="w-4 h-4" />
                        New job
                      </Button>
                    </div>
                    {!jobs.length && <p className="text-sm text-ink-muted pt-3">No jobs yet. Click New job to schedule the first one.</p>}
                    {selected.size > 0 && (
                      <div className="mt-4 p-3 rounded-lg border border-line bg-page-bg text-sm">
                        {!confirmJobs ? (
                          <div className="flex flex-wrap items-center gap-3">
                            <span className="font-semibold text-ink-primary">{selected.size} selected</span>
                            <Button variant="danger" size="sm" onClick={() => setConfirmJobs(true)}>
                              <Trash2 className="w-4 h-4" /> Delete {selected.size} job{selected.size === 1 ? "" : "s"}
                            </Button>
                            <button className="text-ink-secondary font-semibold" onClick={() => setSelected(new Set())}>Clear</button>
                          </div>
                        ) : (
                          <>
                            <p className="font-semibold text-ink-primary mb-1">Delete {selected.size} job{selected.size === 1 ? "" : "s"}? This can&apos;t be undone.</p>
                            <p className="text-ink-secondary mb-3">
                              {selectedJobs.map((j) => j.num).slice(0, 12).join(", ")}{selectedJobs.length > 12 ? ` and ${selectedJobs.length - 12} more` : ""}. Their photos are deleted too. Any invoice or quote for these jobs is kept.
                              {selectedLinkedToSeries ? " If you no longer do this repeat service, also remove it under the Recurring tab so the Service Health audit doesn't expect it." : ""}
                            </p>
                            {jobsError && <p className="text-danger mb-2">{jobsError}</p>}
                            <div className="flex gap-2">
                              <Button variant="danger" size="sm" onClick={deleteSelected} disabled={pending}>
                                {pending ? "Deleting…" : `Yes, delete ${selected.size}`}
                              </Button>
                              <Button variant="secondary" size="sm" onClick={() => setConfirmJobs(false)} disabled={pending}>
                                Cancel
                              </Button>
                            </div>
                          </>
                        )}
                      </div>
                    )}
                    {upcoming.length > 0 && (
                      <div className="mt-4">
                        <GroupHeader label="Upcoming & unscheduled" group={upcoming} selected={selected} onToggle={() => toggleGroup(upcoming)} />
                        {upcoming.map((j) => (
                          <JobRow key={j.id} job={j} checked={selected.has(j.id)} onToggle={() => toggleJob(j.id)} />
                        ))}
                      </div>
                    )}
                    {history.length > 0 && (
                      <div className="mt-6">
                        <GroupHeader label="History" group={history} selected={selected} onToggle={() => toggleGroup(history)} />
                        {history.map((j) => (
                          <JobRow key={j.id} job={j} checked={selected.has(j.id)} onToggle={() => toggleJob(j.id)} />
                        ))}
                      </div>
                    )}
                  </Card>
                ),
              },
              {
                id: "properties",
                label: "Properties",
                count: properties.length,
                content: (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-6">
                    {properties.map((p) => (
                      <Card key={p.id} className="p-4">
                        <div className="text-sm font-semibold text-ink-primary">{p.street}{p.line2 ? `, ${p.line2}` : ""}</div>
                        <div className="text-sm text-ink-secondary">{p.suburb} {p.state} {p.postcode}</div>
                      </Card>
                    ))}
                    {!properties.length && <p className="text-sm text-ink-muted">No properties yet. Add one from Edit client.</p>}
                  </div>
                ),
              },
              {
                id: "notes",
                label: "Notes",
                count: notes.length,
                content: (
                  <Card className="p-6 mt-6">
                    <textarea
                      value={noteDraft}
                      onChange={(e) => setNoteDraft(e.target.value)}
                      rows={4}
                      placeholder="Add a note for your team…"
                      className="w-full border border-field-border rounded-md p-3 text-sm outline-none focus:border-brand"
                    />
                    <div className="flex justify-end my-2.5">
                      <Button variant="primary" size="sm" onClick={addNote} disabled={pending || !noteDraft.trim()}>
                        Add note
                      </Button>
                    </div>
                    {notes.map((n) => (
                      <div key={n.id} className="py-3 border-t border-line-soft text-sm">
                        <div className="whitespace-pre-wrap text-ink-primary">{n.text}</div>
                        <div className="text-xs text-ink-muted mt-1">{n.staffName ?? "Unknown"} · {fmtDateTime(n.created_at)}</div>
                      </div>
                    ))}
                    {!notes.length && <p className="text-sm text-ink-muted pt-2">No notes yet.</p>}
                  </Card>
                ),
              },
            ]}
          />
        </div>
      </div>
    </div>
  );
}
