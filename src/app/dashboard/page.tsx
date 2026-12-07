
"use client";

import Link from "next/link";
import { useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import PageHeading from "@/components/dashboard/PageHeading";
import ToolImage from "@/components/dashboard/ToolImage";

export default function DashboardPage() {
  const profile = useQuery(api.users.getCurrent, {});
  const firstName = profile?.name?.trim().split(" ")[0] || "neighbour";
  const tools = useQuery(api.tools.listMine, {});
  const requests = useQuery(api.borrowing.listMyRequests, {});
  const incoming = useQuery(api.borrowing.listIncomingRequests, {});
  const loans = useQuery(api.borrowing.listMyLoans, {});

  const pendingRequests = requests === undefined ? undefined : requests.filter((item) => item.status === "pending").length;
  const pendingIncoming = incoming === undefined ? undefined : incoming.filter((item) => item.status === "pending").length;
  const activeLoans = loans === undefined ? undefined : loans.filter((item) => item.status === "active").length;

  return (
    <div className="mx-auto max-w-[1200px] px-6 py-10 md:px-10 md:py-14">
      <PageHeading
        eyebrow="A fresh day to share"
        title={<>Good to see you,<br /><span className="font-serif font-medium italic text-[#ed633d]">{firstName}.</span></>}
        description="Your tools, your borrowing activity and the things your neighbours are sharing. All in one place."
        action={
          <Link href="/dashboard/listings/new" className="inline-flex w-fit rounded-full bg-[#ed633d] px-7 py-4 text-sm font-semibold text-white transition hover:-translate-y-1 hover:bg-[#d9502c]">
            Share a tool
          </Link>
        }
      />

      <div className="mt-12 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard label="Your listings" value={tools?.length} caption="Things you're sharing" dark />
        <MetricCard label="Requests to you" value={pendingIncoming} caption="Waiting for your response" />
        <MetricCard label="Your requests" value={pendingRequests} caption="Waiting for a lender" />
        <MetricCard label="Active loans" value={activeLoans} caption="Tools currently on loan" />
      </div>

      <div className="mt-10 grid gap-6 xl:grid-cols-[1.25fr_0.75fr]">
        <section className="rounded-2xl border border-[#20271f]/10 bg-[#fbfaf6] p-7 md:p-8">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-[9px] font-bold uppercase tracking-[2px] text-[#ed633d]">Your contribution</p>
              <h2 className="mt-2 text-xl font-bold tracking-tight">Things you’re sharing</h2>
            </div>
            <Link href="/dashboard/listings" className="text-xs font-semibold text-[#ed633d] hover:underline">View all</Link>
          </div>
          {tools === undefined ? (
            <LoadingLine />
          ) : tools.length === 0 ? (
            <div className="mt-8 rounded-xl bg-[#f1eee5] px-5 py-10 text-center">
              <span className="text-3xl">🧰</span>
              <h3 className="mt-4 font-serif text-2xl italic">Your shelf is empty.</h3>
              <p className="mx-auto mt-2 max-w-sm text-xs leading-6 text-[#777c72]">Have a tool you don’t use every day? Give it a second life by sharing it with someone nearby.</p>
              <Link href="/dashboard/listings/new" className="mt-6 inline-block rounded-full bg-[#20271f] px-6 py-3 text-xs font-semibold text-white hover:bg-[#ed633d]">List your first tool</Link>
            </div>
          ) : (
            <div className="mt-6 divide-y divide-[#20271f]/10">
              {tools.slice(0, 5).map((tool) => (
                <div key={tool._id} className="flex items-center justify-between gap-4 py-4">
                  <div className="flex min-w-0 items-center gap-3"><ToolImage src={tool.imageUrl} name={tool.name} className="h-12 w-14 rounded-lg"/><div className="min-w-0"><p className="truncate text-sm font-semibold">{tool.name}</p><p className="mt-1 text-xs text-[#777c72]">{tool.category}</p></div></div>
                  <span className={`rounded-full px-3 py-1.5 text-[9px] font-bold ${tool.status === "available" ? "bg-[#dce4d3] text-[#52634d]" : "bg-[#f1eee5] text-[#777c72]"}`}>{tool.status}</span>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="flex flex-col justify-between rounded-2xl bg-[#dce4d3] p-7 md:p-8">
          <div>
            <p className="text-[9px] font-bold uppercase tracking-[2px] text-[#ed633d]">A little inspiration</p>
            <h2 className="mt-5 font-serif text-3xl italic leading-tight">The best tool for the job might already be next door.</h2>
            <p className="mt-5 text-sm leading-7 text-[#62695e]">Explore what's available, meet your neighbours through sharing, and make more use of the things around you.</p>
          </div>
          <Link href="/dashboard/explore" className="mt-9 inline-block w-fit border-b-2 border-[#ed633d] pb-2 text-sm font-semibold">Explore the community</Link>
        </section>
      </div>

      <section className="mt-8 rounded-2xl border border-[#20271f]/10 bg-[#fbfaf6] p-7">
        <div className="flex items-center justify-between">
          <div><p className="text-[9px] font-bold uppercase tracking-[2px] text-[#ed633d]">Keep things moving</p><h2 className="mt-2 text-lg font-bold">Your next steps</h2></div>
        </div>
        <div className="mt-6 grid gap-3 md:grid-cols-3">
          <QuickLink href="/dashboard/explore" title="Find something useful" description="Browse tools shared by the community." />
          <QuickLink href="/dashboard/incoming" title="Respond to neighbours" description={pendingIncoming === undefined ? "Checking for requests waiting for your response." : `${pendingIncoming} request${pendingIncoming === 1 ? "" : "s"} waiting for your attention.`} />
          <QuickLink href="/dashboard/loans" title="Keep track of loans" description={activeLoans === undefined ? "Checking your current handovers." : `${activeLoans} active loan${activeLoans === 1 ? "" : "s"} to keep an eye on.`} />
        </div>
      </section>
      <p className="mt-12 text-center text-[10px] text-[#92958b]">LendLoop · Made for neighbours, built for sharing.</p>
    </div>
  );
}

function MetricCard({ label, value, caption, dark = false }: { label: string; value?: number; caption: string; dark?: boolean }) {
  return (
    <div className={`rounded-2xl p-6 ${dark ? "bg-[#20271f] text-white" : "border border-[#20271f]/10 bg-[#fbfaf6]"}`}>
      <p className={`text-[10px] font-semibold uppercase tracking-[2px] ${dark ? "text-white/55" : "text-[#92958b]"}`}>{label}</p>
      <p className={`mt-5 text-4xl font-semibold tabular-nums ${dark ? "text-white" : "text-[#ed633d]"}`}>{value === undefined ? "—" : value}</p>
      <p className={`mt-2 text-xs ${dark ? "text-white/60" : "text-[#777c72]"}`}>{caption}</p>
    </div>
  );
}

function LoadingLine() {
  return <div className="mt-8 h-20 animate-pulse rounded-xl bg-[#f1eee5]" />;
}

function QuickLink({ href, title, description }: { href: string; title: string; description: string }) {
  return <Link href={href} className="rounded-xl border border-[#20271f]/10 p-5 transition hover:-translate-y-0.5 hover:border-[#ed633d]/50 hover:bg-white"><p className="text-sm font-semibold">{title}</p><p className="mt-2 text-xs leading-6 text-[#777c72]">{description}</p></Link>;
}
