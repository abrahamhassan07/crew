import type { ReactNode } from "react";

/**
 * The sign-in pages' frame: on wide screens a green Crew & Grounds panel takes the left half and the form sits on the
 * right; on phones only the form shows. Shared so every step of signing in (including the two-factor code) looks the same.
 */
export function AuthSplitLayout({ title, blurb, children }: { title: string; blurb: string; children: ReactNode }) {
  return (
    <div className="min-h-screen flex bg-card-bg">
      <div className="hidden lg:flex lg:w-1/2 relative overflow-hidden bg-forest">
        <div className="absolute -top-24 -left-24 w-80 h-80 rounded-full bg-white/5" />
        <div className="absolute bottom-[-140px] right-[-100px] w-96 h-96 rounded-full bg-brand/25" />
        <div className="absolute top-1/3 right-[-60px] w-56 h-56 rounded-full bg-white/5" />

        <div className="relative z-10 flex flex-col justify-between p-12 w-full">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-[10px] bg-brand text-white flex items-center justify-center font-serif font-bold text-[15px] shrink-0">
              CG
            </div>
            <span className="font-serif font-semibold text-lg text-white">Crew &amp; Grounds</span>
          </div>

          <div className="max-w-md">
            <h2 className="font-serif font-semibold text-4xl text-white leading-tight mb-4">{title}</h2>
            <p className="text-white/70 text-base leading-relaxed">{blurb}</p>
          </div>

          <div />
        </div>
      </div>

      <div className="flex-1 flex items-center justify-center p-6">
        <div className="w-full max-w-sm">{children}</div>
      </div>
    </div>
  );
}
