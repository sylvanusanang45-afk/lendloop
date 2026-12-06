"use client";

import Link from "next/link";
import { useQuery } from "convex/react";
import { api } from "../../../../convex/_generated/api";
import PageHeading from "@/components/dashboard/PageHeading";
import { formatDate, titleCase } from "@/lib/format";

export default function MyRequestsPage() {
  const requests = useQuery(api.borrowing.listMyRequests, {});
  return (
    <div className="mx-auto max-w-[1200px] px-6 py-10 md:px-10 md:py-14">
      <PageHeading eyebrow="Your borrowing journey" title={<>Things you've<br /><span className="font-serif font-medium italic text-[#ed633d]">asked to borrow.</span></>} description="Keep an eye on the requests you've sent. Once a lender approves, your booking becomes an active loan." />
      {requests === undefined ? <Loading /> : requests.length === 0 ? (
        <Empty title="No requests just yet." description="When you find something useful in the community collection, send a borrowing request and it will appear here." href="/dashboard/explore" action="Explore tools" />
      ) : (
        <div className="mt-10 space-y-4">
          {[...requests].sort((a,b) => b.createdAt-a.createdAt).map((request) => (
            <article key={request._id} className="rounded-2xl border border-[#20271f]/10 bg-[#fbfaf6] p-6">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div><p className="text-[9px] font-bold uppercase tracking-[2px] text-[#ed633d]">{request.toolCategory ?? "Community tool"}</p><h2 className="mt-2 text-xl font-bold">{request.toolName}</h2><p className="mt-1 text-xs text-[#777c72]">Lender: {request.lenderName}{request.lenderTrusted ? " · Trusted member" : ""}</p></div>
                <Status status={request.status} />
              </div>
              <div className="mt-5 grid gap-4 border-t border-[#20271f]/10 pt-5 sm:grid-cols-3">
                <Info label="Borrow from" value={formatDate(request.startDate)} />
                <Info label="Return by" value={formatDate(request.endDate)} />
                <Info label="Requested" value={formatDate(request.createdAt)} />
              </div>
              {request.message && <p className="mt-4 rounded-xl bg-[#f1eee5] px-4 py-3 text-xs leading-6 text-[#62695e]">“{request.message}”</p>}
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
function Loading(){return <div className="mt-10 h-48 animate-pulse rounded-2xl bg-[#e9e6dc]" />}
function Empty({title,description,href,action}:{title:string;description:string;href:string;action:string}){return <div className="mt-10 rounded-2xl border border-dashed border-[#20271f]/20 bg-[#fbfaf6] px-6 py-20 text-center"><h2 className="font-serif text-2xl italic">{title}</h2><p className="mx-auto mt-3 max-w-md text-xs leading-6 text-[#777c72]">{description}</p><Link href={href} className="mt-7 inline-block rounded-full bg-[#ed633d] px-6 py-3 text-xs font-semibold text-white">{action}</Link></div>}
function Status({status}:{status:string}){const cls=status==="approved"?"bg-[#dce4d3] text-[#52634d]":status==="pending"?"bg-[#fff0d7] text-[#8a5b1e]":status==="declined"?"bg-[#fff0eb] text-[#9b4c3a]":"bg-[#f1eee5] text-[#777c72]";return <span className={`rounded-full px-3 py-1.5 text-[9px] font-bold ${cls}`}>{titleCase(status)}</span>}
function Info({label,value}:{label:string;value:string}){return <div><p className="text-[9px] font-bold uppercase tracking-[1.5px] text-[#92958b]">{label}</p><p className="mt-1 text-xs font-semibold">{value}</p></div>}
