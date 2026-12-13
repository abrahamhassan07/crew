import { Sprout } from "lucide-react";
import { MfaChallengeForm } from "./MfaChallengeForm";
import { AuthSplitLayout } from "@/components/AuthSplitLayout";

export default async function MfaPage({ searchParams }: { searchParams: Promise<{ [key: string]: string | string[] | undefined }> }) {
  const params = await searchParams;
  const next = typeof params.next === "string" && params.next.startsWith("/") ? params.next : "/";

  // Same frame as /login, so arriving here for the code (e.g. after Google sign-in) doesn't feel like a different page.
  return (
    <AuthSplitLayout title="Scheduling made simpler." blurb="Manage jobs, staff, clients and invoices — all in one place.">
      <div className="flex flex-col items-center text-center mb-8">
        <div className="w-11 h-11 rounded-full bg-ok-bg text-ok-fg flex items-center justify-center mb-5">
          <Sprout className="w-5 h-5" />
        </div>
        <h1 className="font-serif font-semibold text-2xl text-ink-primary mb-1">Two-factor sign-in</h1>
        <p className="text-sm text-ink-muted">Enter the 6-digit code from your authenticator app</p>
      </div>
      <MfaChallengeForm next={next} supportEmail={process.env.NEXT_PUBLIC_SUPPORT_EMAIL ?? "support@crewandgrounds.com"} />
    </AuthSplitLayout>
  );
}
