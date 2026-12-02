import type { Metadata } from "next";
import { LegalPage } from "@/components/LegalPage";
import { LEGAL } from "@/lib/legal";

export const metadata: Metadata = { title: "Delete your account | Crew & Grounds" };

// Public page for the app stores (Google Play asks for a web link explaining account deletion). Keep it in step with
// src/lib/accountDeletionCore.ts.
export default function DeleteAccountPage() {
  return (
    <LegalPage title="Delete your Crew & Grounds account" updated={LEGAL.updated}>
      <p>
        You can delete your {LEGAL.product} account yourself, in the Crew &amp; Grounds app (iPhone and Android) or on the website. It takes effect straight away.
      </p>

      <h2>How to delete your account</h2>
      <ol>
        <li>Sign in to the Crew &amp; Grounds app, or to crewandgrounds.com.</li>
        <li>
          Open <strong>Menu</strong>, then <strong>Security</strong>.
        </li>
        <li>
          Choose <strong>Delete account</strong> and follow the steps. You&rsquo;ll be asked for your password (or, if you sign in with Google or Apple, to have
          signed in within the last 15 minutes).
        </li>
      </ol>
      <p>
        Can&rsquo;t sign in? Email <a href={`mailto:${LEGAL.contactEmail}`}>{LEGAL.contactEmail}</a> from the email address on the account and we&rsquo;ll delete
        it for you.
      </p>

      <h2>What is deleted</h2>
      <ul>
        <li>
          <strong>Staff members, and owners or admins when another admin remains:</strong> your login and your sign-in details are deleted. The business carries
          on, and the jobs you worked on stay in its history under your name, marked inactive.
        </li>
        <li>
          <strong>The only owner or admin of a business:</strong> the whole business is deleted with you, including its clients, properties, jobs, quotes, invoices,
          payments recorded, photos, notes, settings and every staff login. Any paid subscription is cancelled first, and Xero is disconnected.
        </li>
      </ul>

      <h2>What is kept</h2>
      <ul>
        <li>Payment records for a paid subscription are kept by our payment provider, Stripe, as tax law requires.</li>
        <li>Invoices already copied into your own Xero organisation stay in Xero; they belong to your Xero account.</li>
        <li>Our database backups roll over automatically, so deleted information disappears from them after a short time.</li>
      </ul>

      <p>
        If you are a client of a business that uses {LEGAL.product}, that business controls your information: please ask them to remove it. See our{" "}
        <a href="/privacy">Privacy Policy</a> for more.
      </p>
    </LegalPage>
  );
}
