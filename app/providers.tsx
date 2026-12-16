"use client";
import { ClerkProvider, useAuth } from "@clerk/nextjs";
import { ConvexProvider, ConvexReactClient } from "convex/react";
import { ConvexProviderWithClerk } from "convex/react-clerk";
import type { ReactNode } from "react";
import { ToastProvider } from "../components/toast";
import { clerkConfigured, clerkPublishableKey, convexUrl } from "../lib/config";

const convex = new ConvexReactClient(convexUrl);

export function Providers({ children }: { children: ReactNode }) {
  if (!clerkConfigured) {
    // Sign-in isn't set up yet: the public page still works; signed-in pages say what's missing.
    return (
      <ConvexProvider client={convex}>
        <ToastProvider>{children}</ToastProvider>
      </ConvexProvider>
    );
  }
  return (
    <ClerkProvider
      publishableKey={clerkPublishableKey}
      signInUrl="/sign-in"
      signInFallbackRedirectUrl="/board"
      appearance={{ variables: { colorPrimary: "#0B6E63", borderRadius: "6px", fontFamily: "var(--font)" } }}
    >
      <ConvexProviderWithClerk client={convex} useAuth={useAuth}>
        <ToastProvider>{children}</ToastProvider>
      </ConvexProviderWithClerk>
    </ClerkProvider>
  );
}
