import { AuthSplitLayout } from "@/components/AuthSplitLayout";
import { LoginForm } from "./LoginForm";

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const params = await searchParams;
  const next = typeof params.next === "string" ? params.next : "/";
  const oauthError = typeof params.error === "string" ? params.error : undefined;
  const idle = params.reason === "idle";
  const deleted = params.reason === "deleted";

  return (
    <AuthSplitLayout title="Scheduling made simpler." blurb="Manage jobs, staff, clients and invoices — all in one place.">
      <LoginForm next={next} oauthError={oauthError} idle={idle} deleted={deleted} />

      <p className="text-xs text-ink-muted text-center mt-4">
        <a href="/terms" className="hover:text-ink-primary">Terms</a>
        <span className="mx-2">·</span>
        <a href="/privacy" className="hover:text-ink-primary">Privacy</a>
      </p>
    </AuthSplitLayout>
  );
}
