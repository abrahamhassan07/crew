"use client";

import { useEffect, useRef, useState } from "react";
import type { EnrichedJob } from "@/lib/design";
import type { Crew } from "@/lib/supabase/types";
import { GRID_END_MIN, GRID_HEIGHT_PX, GRID_HOURS, GRID_START_MIN, HOUR_PX, blockHeight, blockTop, fmtHourLabel, fmtTimeRangeLabel, layoutOverlaps, nowOffsetPx, timeToMinutes, yToMinutes } from "./scheduleTime";

export interface GridDay {
  iso: string;
  dayName: string;
  dateNum: number;
  monthName?: string;
  isToday: boolean;
  jobs: EnrichedJob[];
}

interface TimeGridProps {
  days: GridDay[];
  crewById: Map<string, Crew>;
  canEdit: boolean;
  /** startMinutes: the half hour that was tapped (minutes since midnight). */
  onSlotClick: (iso: string, startMinutes: number) => void;
  onJobClick: (jobId: string) => void;
  /** startMinutes is the snapped time (minutes since midnight) at the top of where the block was dropped. */
  onDropOnDay: (iso: string, startMinutes: number, e: React.DragEvent) => void;
  /** Fixed column width for the scrolling week strip; without it the days share the width (day view). */
  colWidth?: number;
  scrollRef?: React.RefObject<HTMLDivElement | null>;
  onScroll?: (e: React.UIEvent<HTMLDivElement>) => void;
  /** Phones: scroll the grid so this time (minutes since midnight) is near the top; a new key scrolls again. */
  scrollTo?: { key: number; min: number };
}

/**
 * Phones: the grid is exactly as tall as the space left on screen and scrolls inside itself, so the day names stay
 * pinned at the top and the page doesn't scroll as well. Returns null on bigger screens (the page scrolls as before).
 * When a new scrollKey arrives it scrolls to scrollMin (minutes since midnight).
 */
function usePhoneFitHeight(ref: React.RefObject<HTMLDivElement | null>, scrollKey?: number, scrollMin?: number) {
  const [height, setHeight] = useState<number | null>(null);
  // Scroll down to the first job (or 7am) when asked, once the grid has its phone height.
  useEffect(() => {
    const el = ref.current;
    if (!el || height == null || scrollMin == null) return;
    // The time's line a little below the day names, so its hour label shows in full (and the one above doesn't peek).
    el.scrollTop = Math.max(0, ((scrollMin - GRID_START_MIN) / 60) * HOUR_PX + TOP_PAD - 12);
  }, [ref, height, scrollKey, scrollMin]);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => {
      if (!window.matchMedia("(max-width: 639px)").matches) return setHeight(null);
      const main = el.closest("main");
      const wrap = main?.firstElementChild as HTMLElement | null | undefined;
      const mainRect = main?.getBoundingClientRect() ?? { top: 0, bottom: window.innerHeight };
      // Where the grid starts on the page (ignoring how far the page is scrolled), and the space kept clear at the
      // bottom of every page for the floating microphone.
      const top = el.getBoundingClientRect().top + (main?.scrollTop ?? 0) - mainRect.top;
      const keepClear = wrap ? parseFloat(getComputedStyle(wrap).paddingBottom) || 0 : 0;
      setHeight(Math.max(320, Math.floor(mainRect.bottom - mainRect.top - top - keepClear)));
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [ref]);
  return height;
}

/** Space above the first hour line, so the "6 AM" label isn't cut in half by the day names. */
const TOP_PAD = 10;

/** "3 jobs · 8:00 – 2:30pm" for the day view's one-line summary (cancelled jobs left out). */
function daySummary(jobs: EnrichedJob[]): string {
  const active = jobs.filter((j) => j.status !== "cancelled");
  const count = `${active.length} job${active.length === 1 ? "" : "s"}`;
  const timed = active.filter((j) => j.start_time);
  if (!timed.length) return count;
  const start = Math.min(...timed.map((j) => timeToMinutes(j.start_time!)));
  const end = Math.max(...timed.map((j) => timeToMinutes(j.start_time!) + j.duration_minutes));
  const hhmm = (m: number) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
  const range = fmtTimeRangeLabel(hhmm(start), end - start);
  return range ? `${count} · ${range}` : count;
}

export function TimeGrid({ days, crewById, canEdit, onSlotClick, onJobClick, onDropOnDay, colWidth, scrollRef, onScroll, scrollTo }: TimeGridProps) {
  const local = useRef<HTMLDivElement | null>(null);
  const own = scrollRef ?? local;
  const fitHeight = usePhoneFitHeight(own, scrollTo?.key, scrollTo?.min);
  const nowPx = nowOffsetPx();
  const strip = colWidth != null;
  const colClass = strip ? "shrink-0" : "flex-1 min-w-[90px]";
  const colStyle = strip ? { width: colWidth } : undefined;
  // In the strip the hour labels stay pinned on the left while the days scroll past.
  const pin = strip ? "sticky left-0 z-30 bg-card-bg" : "";

  return (
    <div
      ref={own}
      onScroll={onScroll}
      className={`isolate bg-card-bg border border-line rounded-none border-x-0 border-t-0 sm:border-t sm:rounded-lg sm:border-x overflow-x-auto ${fitHeight != null ? "overflow-y-auto" : ""}`}
      style={{
        ...(strip ? { scrollSnapType: "x proximity", scrollPaddingLeft: 56, overscrollBehaviorX: "contain" as const, overflowAnchor: "none" as const } : {}),
        ...(fitHeight != null ? { height: fitHeight, overscrollBehaviorY: "contain" as const } : {}),
      }}
    >
      {/* Day headers (above the pinned hour labels when the grid scrolls inside itself). `isolate` on the grid keeps
          these layers inside it, so the top bar's Create and profile menus still open over the schedule. */}
      {days.length === 1 && !strip ? (
        // Day view: the date is already in the toolbar above, so just a one-line summary of the day.
        <div className="sticky top-0 z-40 bg-card-bg border-b border-line px-4 py-2 text-sm">
          {days[0].jobs.some((j) => j.status !== "cancelled") ? (
            <span className="font-semibold text-ink-primary">{daySummary(days[0].jobs)}</span>
          ) : (
            <span className="text-ink-muted">
              <span className="font-semibold text-ink-primary">No jobs</span>
              {canEdit ? ". Tap a time to add one." : " on this day."}
            </span>
          )}
        </div>
      ) : (
      <div className={`flex border-b border-line sticky top-0 bg-card-bg z-40 ${strip ? "w-max" : ""}`}>
        <div className={`w-14 shrink-0 ${pin}`} />
        {days.map((day) => (
          <div
            key={day.iso}
            className={`${colClass} text-center py-1.5 sm:py-2.5 border-l border-line-soft ${day.isToday ? "bg-ok-bg/40" : ""}`}
            style={strip ? { ...colStyle, scrollSnapAlign: "start" } : undefined}
          >
            <div className={`text-[11px] font-bold uppercase tracking-wide ${day.isToday ? "text-brand" : "text-ink-muted"}`}>
              {day.dayName}
            </div>
            <div className={`text-lg font-bold ${day.isToday ? "text-brand" : "text-ink-primary"}`}>
              {day.dateNum}
              {strip && day.dateNum === 1 && <span className="ml-1 text-[11px] font-bold uppercase text-ink-muted">{day.monthName}</span>}
            </div>
            <div className="text-[11px] text-ink-muted">{day.jobs.length} job{day.jobs.length === 1 ? "" : "s"}</div>
          </div>
        ))}
      </div>
      )}

      {/* Grid body — scrolls horizontally together with the header via the outer container */}
      <div className={`flex ${strip ? "w-max" : ""}`} style={{ paddingTop: TOP_PAD }}>
        {/* Hour labels */}
        <div className={`w-14 shrink-0 relative ${pin}`} style={{ height: GRID_HEIGHT_PX }}>
          {GRID_HOURS.map((h, i) => (
            <div
              key={h}
              className="absolute right-2 -translate-y-1/2 text-[11px] text-ink-muted"
              style={{ top: i * HOUR_PX }}
            >
              {fmtHourLabel(h)}
            </div>
          ))}
        </div>

        {days.map((day) => (
          <div
            key={day.iso}
            className={`${colClass} relative border-l border-line-soft`}
            style={{ ...colStyle, height: GRID_HEIGHT_PX }}
            onClick={(e) => {
              if (e.target !== e.currentTarget) return;
              // The half hour that was tapped, kept inside the grid's hours.
              const y = e.clientY - e.currentTarget.getBoundingClientRect().top;
              const min = Math.floor((GRID_START_MIN + (y / HOUR_PX) * 60) / 30) * 30;
              onSlotClick(day.iso, Math.min(Math.max(min, GRID_START_MIN), GRID_END_MIN - 30));
            }}
            onDragOver={(e) => canEdit && e.preventDefault()}
            onDrop={(e) => {
              if (!canEdit) return;
              e.preventDefault();
              const colTop = e.currentTarget.getBoundingClientRect().top;
              // Keep the spot you grabbed under the pointer: subtract how far down the block you picked it up.
              const grabOffset = Number(e.dataTransfer.getData("application/x-grab-offset")) || 0;
              onDropOnDay(day.iso, yToMinutes(e.clientY - colTop - grabOffset), e);
            }}
          >
            {/* Hour gridlines */}
            {GRID_HOURS.map((h, i) => (
              <div key={h} className="absolute left-0 right-0 border-t border-line-soft" style={{ top: i * HOUR_PX }} />
            ))}

            {/* Now indicator */}
            {day.isToday && nowPx != null && (
              <div className="absolute left-0 right-0 z-10 pointer-events-none" style={{ top: nowPx }}>
                <div className="h-[2px] bg-danger-red relative">
                  <span className="absolute -left-1 -top-[3px] w-2 h-2 rounded-full bg-danger-red" />
                </div>
              </div>
            )}

            {/* Job blocks — overlapping jobs cascade left-to-right (each nearly
                full width, later ones layered on top), Google Calendar-style,
                so there's room for time/client/address instead of a thin sliver */}
            {(() => {
              const layout = layoutOverlaps(day.jobs);
              return day.jobs.map((job) => {
                const crew = job.crew_id ? crewById.get(job.crew_id) : undefined;
                const bg = crew?.tint_hex ?? job.typeTintHex;
                const border = crew?.color_hex ?? job.staffColorHex;
                const { col, cols } = layout.get(job.id) ?? { col: 0, cols: 1 };
                const stepPct = cols > 1 ? Math.min(30, 60 / (cols - 1)) : 0;
                const leftPct = col * stepPct;
                const height = blockHeight(job.duration_minutes);
                // Day view's column is the full width, so a one-hour job (56px) has room for the address too.
                const showAddress = height >= (days.length === 1 && !strip ? 50 : 60);
                return (
                  <button
                    key={job.id}
                    draggable={canEdit}
                    onDragStart={(e) => {
                      e.dataTransfer.setData("application/x-job-id", job.id);
                      e.dataTransfer.setData("application/x-grab-offset", String(e.clientY - e.currentTarget.getBoundingClientRect().top));
                    }}
                    onClick={(e) => {
                      e.stopPropagation();
                      onJobClick(job.id);
                    }}
                    className="absolute flex flex-col items-stretch justify-start rounded-md px-2 py-1 text-left overflow-hidden hover:shadow-lg hover:z-20 transition-shadow cursor-pointer shadow-sm"
                    style={{
                      top: blockTop(job.start_time ?? "00:00"),
                      height,
                      left: `calc(${leftPct}% + 2px)`,
                      width: `calc(${100 - leftPct}% - 4px)`,
                      zIndex: col + 1,
                      background: bg,
                      borderLeft: `3px solid ${border}`,
                      boxShadow: col > 0 ? "0 0 0 2px var(--color-card-bg)" : undefined,
                      opacity: job.status === "cancelled" ? 0.5 : 1,
                    }}
                    title={`${job.timeLabel} · ${job.client_name} · ${job.typeLabel}`}
                  >
                    <div className="text-[11px] font-bold text-ink-primary truncate flex items-center gap-1">
                      {job.status === "completed" && <span>✓</span>}
                      {job.status === "in_progress" && <span>▶</span>}
                      {fmtTimeRangeLabel(job.start_time, job.duration_minutes) || job.timeLabel}
                    </div>
                    <div className="text-[11px] font-semibold text-ink-primary truncate leading-tight">{job.client_name}</div>
                    {showAddress && <div className="text-[10px] text-ink-secondary truncate leading-tight mt-0.5">{job.address}</div>}
                  </button>
                );
              });
            })()}
          </div>
        ))}
      </div>
    </div>
  );
}
