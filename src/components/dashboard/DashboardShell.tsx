
"use client";

import { Suspense } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth, SignInButton, UserButton } from "@clerk/nextjs";
import { useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import Icon from "@/components/dashboard/Icon";

const navigation = [
  { label: "Overview", href: "/dashboard", icon: "home" },
  { label: "Explore tools", href: "/dashboard/explore", icon: "compass" },
  { label: "My listings", href: "/dashboard/listings", icon: "tool" },
  { label: "My requests", href: "/dashboard/requests", icon: "send" },
  { label: "Incoming requests", href: "/dashboard/incoming", icon: "inbox" },
  { label: "My loans", href: "/dashboard/loans", icon: "package" },
];

export default function DashboardShell({
  children,
}: {
  children: React.ReactNode;
}) {
  const { isLoaded, isSignedIn } = useAuth();
  const profile = useQuery(api.users.getCurrent, isSignedIn ? {} : "skip");

  if (!isLoaded) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#f5f2e9] text-[#20271f]">
        <div className="text-center">
          <span className="inline-block h-8 w-8 animate-spin rounded-full border-2 border-[#ed633d] border-t-transparent" />
          <p className="mt-4 text-sm text-[#777c72]">Opening your workspace...</p>
        </div>
      </main>
    );
  }

  if (!isSignedIn) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#f5f2e9] px-6 text-[#20271f]">
        <div className="max-w-md text-center">
          <p className="font-serif text-4xl italic text-[#ed633d]">
            Your neighbourhood is waiting.
          </p>
          <p className="mt-4 text-sm leading-7 text-[#62695e]">
            Sign in to manage your listings, borrowing requests and shared items.
          </p>
          <SignInButton mode="modal">
            <button className="mt-7 rounded-full bg-[#20271f] px-7 py-3 text-sm font-semibold text-white hover:bg-[#ed633d]">
              Sign in to LendLoop
            </button>
          </SignInButton>
        </div>
      </main>
    );
  }

  if (profile === undefined || profile === null) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#f5f2e9] px-6 text-[#20271f]">
        <div className="max-w-md text-center">
          <span className="inline-block h-8 w-8 animate-spin rounded-full border-2 border-[#ed633d] border-t-transparent" />
          <h1 className="mt-5 font-serif text-3xl italic">Getting your space ready.</h1>
          <p className="mt-3 text-sm leading-7 text-[#777c72]">
            We're setting up your member profile. Refresh this page in a moment if it takes longer than expected.
          </p>
        </div>
      </main>
    );
  }

  const firstName = profile.name.trim().split(" ")[0] || "neighbour";

  return (
    <Suspense fallback={<DashboardLoading />}>
      <DashboardLayout
        pathnameFallback="/dashboard"
        profileRole={profile.role}
        firstName={firstName}
      >
        {children}
      </DashboardLayout>
    </Suspense>
  );
}

function DashboardLayout({
  children,
  pathnameFallback,
  profileRole,
  firstName,
}: {
  children: React.ReactNode;
  pathnameFallback: string;
  profileRole: string;
  firstName: string;
}) {
  const currentPathname = usePathname();
  const pathname = currentPathname || pathnameFallback;

  return (
    <main className="min-h-screen bg-[#f5f2e9] text-[#20271f] lg:flex">
      <aside className="z-20 flex w-full shrink-0 flex-col border-b border-[#20271f]/10 bg-[#eeebe2] lg:sticky lg:top-0 lg:h-screen lg:w-[264px] lg:border-b-0 lg:border-r">
        <div className="flex items-center justify-between px-6 py-6 lg:px-7">
          <Link href="/dashboard" className="flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#ed633d] text-xl font-bold text-white">l</span>
            <span className="text-xl font-bold tracking-[-1px]">
              lendloop<span className="text-[#ed633d]">.</span>
            </span>
          </Link>
          <div className="lg:hidden"><UserButton /></div>
        </div>

        <div className="hidden px-7 pb-5 pt-7 lg:block">
          <p className="text-[9px] font-bold uppercase tracking-[2.5px] text-[#92958b]">Your neighbourhood</p>
          <p className="mt-2 text-sm font-semibold">Member workspace</p>
        </div>

        <nav aria-label="Workspace navigation" className="flex gap-1 overflow-x-auto px-3 pb-4 lg:flex-col lg:overflow-visible lg:px-4">
          {navigation.map((item) => {
            const active = item.href === "/dashboard"
              ? pathname === item.href
              : pathname === item.href || pathname.startsWith(`${item.href}/`);

            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`flex shrink-0 items-center gap-3 rounded-xl px-4 py-3 text-[13px] font-medium transition ${
                  active
                    ? "bg-[#20271f] text-white"
                    : "text-[#62695e] hover:bg-white hover:text-[#20271f]"
                }`}
              >
                <Icon name={item.icon as "home" | "compass" | "tool" | "send" | "inbox" | "package"} size={17} />
                {item.label}
              </Link>
            );
          })}

          {profileRole === "admin" && (
            <Link
              href="/dashboard/admin"
              aria-current={pathname.startsWith("/dashboard/admin") ? "page" : undefined}
              className={`flex shrink-0 items-center gap-3 rounded-xl px-4 py-3 text-[13px] font-medium transition ${
                pathname.startsWith("/dashboard/admin")
                  ? "bg-[#ed633d] text-white"
                  : "text-[#62695e] hover:bg-white hover:text-[#20271f]"
              }`}
            >
              <Icon name="shield" size={17} />
              Admin
            </Link>
          )}
        </nav>

        <div className="mt-auto hidden p-6 lg:block">
          <div className="rounded-2xl bg-[#dce4d3] p-5">
            <Icon name="sparkles" size={21} />
            <p className="mt-3 font-serif text-xl italic leading-tight">Good things are better when shared.</p>
            <p className="mt-2 text-[10px] leading-5 text-[#62695e]">A little more sharing. A little less waste.</p>
          </div>
          <div className="mt-6 flex items-center gap-3 border-t border-[#20271f]/10 pt-5">
            <UserButton />
            <div className="min-w-0">
              <p className="truncate text-xs font-semibold">{firstName}</p>
              <Link href="/" className="mt-1 block text-[10px] text-[#777c72] hover:text-[#ed633d]">Back to homepage</Link>
            </div>
          </div>
        </div>
      </aside>

      <section className="min-w-0 flex-1">
        <header className="flex items-center justify-between border-b border-[#20271f]/10 px-6 py-5 md:px-10">
          <div>
            <p className="text-[9px] font-bold uppercase tracking-[2px] text-[#92958b]">Member workspace</p>
            <p className="mt-1 text-xs text-[#62695e]">Your little corner of the neighbourhood.</p>
          </div>
          <div className="hidden lg:block"><UserButton /></div>
        </header>
        {children}
      </section>
    </main>
  );
}

function DashboardLoading() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[#f5f2e9] text-[#20271f]">
      <div className="text-center">
        <span className="inline-block h-8 w-8 animate-spin rounded-full border-2 border-[#ed633d] border-t-transparent" />
        <p className="mt-4 text-sm text-[#777c72]">Opening your workspace...</p>
      </div>
    </main>
  );
}
