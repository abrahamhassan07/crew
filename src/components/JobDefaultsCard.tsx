"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CollapsibleCard } from "@/components/ui/CollapsibleCard";
import { Button } from "@/components/ui/Button";
import { SelectField } from "@/components/forms/SelectField";
import { TextField } from "@/components/forms/TextField";
import { saveJobDefaults } from "@/app/(app)/actions";
import { durationLabel, serviceOptionLabel, servicePrice, type JobServiceOption } from "@/lib/jobService";
import type { Organization } from "@/lib/supabase/types";

function timeLabel(hhmm: string): string {
  const [h, m] = hhmm.split(":").map(Number);
  return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${h < 12 ? "am" : "pm"}`;
}

/** Settings card: the service and start time a new job starts with on the New Job form. */
export function JobDefaultsCard({ organization, services }: { organization: Organization; services: JobServiceOption[] }) {
  const router = useRouter();
  const savedService = services.find((s) => s.id === organization.default_service_id) ?? null;
  const savedTime = (organization.default_start_time ?? "09:00").slice(0, 5);
  const [serviceId, setServiceId] = useState(savedService?.id ?? "");
  const [startTime, setStartTime] = useState(savedTime);
  const [message, setMessage] = useState<{ text: string; ok: boolean } | null>(null);
  const [pending, startTransition] = useTransition();

  const chosen = services.find((s) => s.id === serviceId);
  const chosenPrice = chosen ? servicePrice(chosen, chosen.duration_minutes) : null;

  const save = () => {
    setMessage(null);
    startTransition(async () => {
      const res = await saveJobDefaults({ serviceId: serviceId || null, startTime });
      setMessage(res.ok ? { text: "Saved.", ok: true } : { text: res.error ?? "Couldn't save that.", ok: false });
      if (res.ok) router.refresh();
    });
  };

  return (
    <CollapsibleCard
      title="New job defaults"
      summary={`${savedService ? `${savedService.name}, ` : ""}starts ${timeLabel(savedTime)}`}
    >
      <div className="pt-3 space-y-4">
        <p className="text-sm text-ink-muted">
          What the New Job form starts with. You can still change anything on each job, and picking a different service on a job fills in its own duration and price.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-2xl">
          <SelectField
            label="Default service"
            value={serviceId}
            onChange={(e) => setServiceId(e.target.value)}
            options={[{ value: "", label: "None" }, ...services.map((s) => ({ value: s.id, label: serviceOptionLabel(s) }))]}
            help={
              chosen
                ? `New jobs start at ${durationLabel(chosen.duration_minutes)}${chosenPrice != null ? `, $${chosenPrice.toFixed(2)}` : ""}.`
                : services.length === 0
                  ? "Add services on the Services page first."
                  : "Duration and price come from the service you pick in Services."
            }
          />
          <TextField label="Default start time" type="time" required value={startTime} onChange={(e) => setStartTime(e.target.value)} />
        </div>

        <div className="flex items-center gap-3">
          <Button variant="primary" size="sm" onClick={save} disabled={pending}>
            {pending ? "Saving…" : "Save"}
          </Button>
          {message && <span className={`text-sm ${message.ok ? "text-ok-fg" : "text-danger"}`}>{message.text}</span>}
        </div>
      </div>
    </CollapsibleCard>
  );
}
