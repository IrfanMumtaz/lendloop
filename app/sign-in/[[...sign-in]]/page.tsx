"use client";
import { SignIn } from "@clerk/nextjs";
import Link from "next/link";
import { Wordmark } from "../../../components/icons";
import { Panel } from "../../../components/ui";
import { clerkConfigured } from "../../../lib/config";

export default function SignInPage() {
  return (
    <main id="main" className="center-page">
      <div className="stack" style={{ alignItems: "center" }}>
        <Link href="/" className="wordmark"><Wordmark />LendLoop</Link>
        {clerkConfigured ? (
          <SignIn routing="path" path="/sign-in" fallbackRedirectUrl="/board" />
        ) : (
          <Panel title="Sign-in isn't set up yet">
            Add the Clerk keys to the env file (NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY, CLERK_SECRET_KEY, CLERK_JWT_ISSUER_DOMAIN), then restart the web app.
          </Panel>
        )}
      </div>
    </main>
  );
}
