import { Sprout } from "lucide-react";
import { SignupForm } from "./SignupForm";
import { AuthSplitLayout } from "@/components/AuthSplitLayout";

export default async function SignupPage({ searchParams }: PageProps<"/signup">) {
  const params = await searchParams;
  const oauthError = typeof params.error === "string" ? params.error : undefined;

  return (
    <AuthSplitLayout
      title="Run your business, your way."
      blurb="A fully separate account for your business — jobs, staff, clients and invoices, all in one place."
    >
      <div className="flex flex-col items-center text-center mb-8">
        <div className="w-11 h-11 rounded-full bg-ok-bg text-ok-fg flex items-center justify-center mb-5">
          <Sprout className="w-5 h-5" />
        </div>
        <h1 className="font-serif font-semibold text-2xl text-ink-primary mb-1">Create your business</h1>
        <p className="text-sm text-ink-muted">Set up a new, fully separate account for your business</p>
      </div>

      <SignupForm oauthError={oauthError} />

      <p className="text-xs text-ink-muted text-center mt-5">
        By creating an account you agree to our{" "}
        <a href="/terms" className="text-brand font-semibold">
          Terms of Service
        </a>{" "}
        and{" "}
        <a href="/privacy" className="text-brand font-semibold">
          Privacy Policy
        </a>
        .
      </p>

      <p className="text-sm text-ink-muted text-center mt-6">
        Already have an account?{" "}
        <a href="/login" className="text-brand font-semibold">
          Log in
        </a>
      </p>
    </AuthSplitLayout>
  );
}
