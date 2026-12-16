// Next.js 16 proxy (formerly middleware). Clerk sends signed-out people on signed-in routes to
// sign-in. Convenience only: Convex decides who may do what (BR-3).
import { clerkMiddleware } from "@clerk/nextjs/server";
import { NextResponse, type NextFetchEvent, type NextRequest } from "next/server";

const isPublic = (req: NextRequest) => req.nextUrl.pathname === "/" || req.nextUrl.pathname.startsWith("/sign-in");
const configured = (process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY ?? "").startsWith("pk_") && !!process.env.CLERK_SECRET_KEY;

const withClerk = clerkMiddleware(
  async (auth, req) => {
    if (!isPublic(req)) await auth.protect();
  },
  { signInUrl: "/sign-in" },
);

export default function proxy(req: NextRequest, ev: NextFetchEvent) {
  if (!configured) return NextResponse.next();
  return withClerk(req, ev);
}

export const config = {
  matcher: ["/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)", "/(api|trpc)(.*)"],
};
