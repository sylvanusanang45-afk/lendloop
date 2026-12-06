"use client";

import { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "../../../../convex/_generated/api";
import type { Id } from "../../../../convex/_generated/dataModel";
import PageHeading from "@/components/dashboard/PageHeading";
import Notice from "@/components/dashboard/Notice";
import { errorMessage, formatDate, titleCase } from "@/lib/format";

export default function IncomingRequestsPage() {
  const requests = useQuery(api.borrowing.listIncomingRequests, {});
  const approve = useMutation(api.borrowing.approveRequest);
  const decline = useMutation(api.borrowing.declineRequest);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{tone:"success"|"error";text:string}|null>(null);

  async function respond(requestId: string, action: "approve" | "decline") {
    setBusyId(requestId); setFeedback(null);
    try {
      if (action === "approve") {
        await approve({ requestId: requestId as Id<"borrowRequests"> });
        setFeedback({ tone: "success", text: "Request approved. An active loan has been created and the borrower will be notified." });
      } else {
        await decline({ requestId: requestId as Id<"borrowRequests"> });
        setFeedback({ tone: "success", text: "Request declined. The borrower will be notified." });
      }
    } catch (error) {
      setFeedback({ tone: "error", text: errorMessage(error, "We couldn't update this request.") });
    } finally { setBusyId(null); }
  }

  return (
    <div className="mx-auto max-w-[1200px] px-6 py-10 md:px-10 md:py-14">
      <PageHeading eyebrow="Your lending shelf" title={<>A neighbour needs<br /><span className="font-serif font-medium italic text-[#ed633d]">a little help.</span></>} description="Review incoming requests, check the dates and decide whether you can lend a hand. Approving creates an active loan." />
      {feedback && <div className="mt-7"><Notice tone={feedback.tone}>{feedback.text}</Notice></div>}
      {requests === undefined ? <div className="mt-10 h-48 animate-pulse rounded-2xl bg-[#e9e6dc]" /> : requests.length === 0 ? (
        <div className="mt-10 rounded-2xl border border-dashed border-[#20271f]/20 bg-[#fbfaf6] px-6 py-20 text-center"><span className="text-4xl">✳</span><h2 className="mt-5 font-serif text-2xl italic">No requests have landed.</h2><p className="mx-auto mt-3 max-w-sm text-xs leading-6 text-[#777c72]">When a neighbour asks to borrow one of your tools, you'll find their request here.</p></div>
      ) : (
        <div className="mt-10 space-y-4">
          {[...requests].sort((a,b)=>b.createdAt-a.createdAt).map((request)=>(
            <article key={request._id} className="rounded-2xl border border-[#20271f]/10 bg-[#fbfaf6] p-6">
              <div className="flex flex-wrap items-start justify-between gap-4"><div><p className="text-[9px] font-bold uppercase tracking-[2px] text-[#ed633d]">{request.toolCategory ?? "Community tool"}</p><h2 className="mt-2 text-xl font-bold">{request.toolName}</h2><p className="mt-1 text-xs text-[#777c72]">Requested by {request.borrowerName}{request.borrowerTrusted ? " · Trusted member" : ""}</p></div><span className={`rounded-full px-3 py-1.5 text-[9px] font-bold ${request.status==="pending"?"bg-[#fff0d7] text-[#8a5b1e]":"bg-[#f1eee5] text-[#777c72]"}`}>{titleCase(request.status)}</span></div>
              <div className="mt-5 grid gap-4 border-t border-[#20271f]/10 pt-5 sm:grid-cols-3"><Info label="Borrow from" value={formatDate(request.startDate)} /><Info label="Return by" value={formatDate(request.endDate)} /><Info label="Received" value={formatDate(request.createdAt)} /></div>
              {request.message && <p className="mt-4 rounded-xl bg-[#f1eee5] px-4 py-3 text-xs leading-6 text-[#62695e]">“{request.message}”</p>}
              {request.status === "pending" && <div className="mt-6 flex flex-wrap justify-end gap-2 border-t border-[#20271f]/10 pt-5"><button disabled={busyId===request._id} onClick={()=>respond(request._id,"decline")} className="rounded-full border border-[#e2b9ad] px-5 py-3 text-xs font-semibold text-[#9b4c3a] hover:bg-[#fff0eb] disabled:opacity-50">Decline</button><button disabled={busyId===request._id} onClick={()=>respond(request._id,"approve")} className="rounded-full bg-[#ed633d] px-6 py-3 text-xs font-semibold text-white hover:bg-[#d9502c] disabled:opacity-50">{busyId===request._id?"Updating...":"Approve request"}</button></div>}
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
function Info({label,value}:{label:string;value:string}){return <div><p className="text-[9px] font-bold uppercase tracking-[1.5px] text-[#92958b]">{label}</p><p className="mt-1 text-xs font-semibold">{value}</p></div>}
