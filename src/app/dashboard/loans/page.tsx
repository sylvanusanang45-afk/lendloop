"use client";

import { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "../../../../convex/_generated/api";
import type { Id } from "../../../../convex/_generated/dataModel";
import PageHeading from "@/components/dashboard/PageHeading";
import Notice from "@/components/dashboard/Notice";
import { errorMessage, formatDate, titleCase } from "@/lib/format";

export default function LoansPage() {
  const loans = useQuery(api.borrowing.listMyLoans, {});
  const profile = useQuery(api.users.getCurrent, {});
  const markReturned = useMutation(api.borrowing.markReturned);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{tone:"success"|"error";text:string}|null>(null);

  async function returnLoan(loanId: string) {
    if (!window.confirm("Mark this tool as returned? This will close the active loan.")) return;
    setBusyId(loanId); setFeedback(null);
    try {
      await markReturned({ loanId: loanId as Id<"loans"> });
      setFeedback({ tone: "success", text: "The loan has been marked returned. The other member will be notified." });
    } catch (error) {
      setFeedback({ tone: "error", text: errorMessage(error, "We couldn't update this loan.") });
    } finally { setBusyId(null); }
  }

  return (
    <div className="mx-auto max-w-[1200px] px-6 py-10 md:px-10 md:py-14">
      <PageHeading eyebrow="The handover" title={<>Good borrowing<br /><span className="font-serif font-medium italic text-[#ed633d]">ends with a return.</span></>} description="See tools you've borrowed and tools you've lent. Either person involved can mark an active loan as returned." />
      {feedback && <div className="mt-7"><Notice tone={feedback.tone}>{feedback.text}</Notice></div>}
      {loans === undefined ? <div className="mt-10 h-48 animate-pulse rounded-2xl bg-[#e9e6dc]" /> : loans.length === 0 ? (
        <div className="mt-10 rounded-2xl border border-dashed border-[#20271f]/20 bg-[#fbfaf6] px-6 py-20 text-center"><span className="text-4xl">🤝</span><h2 className="mt-5 font-serif text-2xl italic">No active handovers yet.</h2><p className="mx-auto mt-3 max-w-sm text-xs leading-6 text-[#777c72]">When a borrowing request is approved, your loan details will appear here.</p></div>
      ) : (
        <div className="mt-10 space-y-4">
          {[...loans].sort((a,b)=>b.createdAt-a.createdAt).map((loan)=>(
            <article key={loan._id} className="rounded-2xl border border-[#20271f]/10 bg-[#fbfaf6] p-6">
              <div className="flex flex-wrap items-start justify-between gap-4"><div><p className="text-[9px] font-bold uppercase tracking-[2px] text-[#ed633d]">{loan.borrowerId === profile?._id ? "You borrowed" : "You lent"}</p><h2 className="mt-2 text-xl font-bold">{loan.toolName}</h2><p className="mt-1 text-xs text-[#777c72]">{loan.borrowerId === profile?._id ? `Lender: ${loan.lenderName}` : `Borrower: ${loan.borrowerName}`}</p></div><span className={`rounded-full px-3 py-1.5 text-[9px] font-bold ${loan.status==="active"?"bg-[#fff0d7] text-[#8a5b1e]":"bg-[#dce4d3] text-[#52634d]"}`}>{titleCase(loan.status)}</span></div>
              <div className="mt-5 grid gap-4 border-t border-[#20271f]/10 pt-5 sm:grid-cols-3"><Info label="Loan started" value={formatDate(loan.startDate)} /><Info label="Due back" value={formatDate(loan.dueDate)} /><Info label="Reminder count" value={String(loan.reminderCount)} /></div>
              {loan.status==="active" && <div className="mt-5 flex justify-end border-t border-[#20271f]/10 pt-5"><button disabled={busyId===loan._id} onClick={()=>returnLoan(loan._id)} className="rounded-full bg-[#20271f] px-6 py-3 text-xs font-semibold text-white hover:bg-[#ed633d] disabled:opacity-50">{busyId===loan._id?"Updating...":"Mark as returned"}</button></div>}
              {loan.status==="returned" && loan.returnedAt && <p className="mt-4 text-xs text-[#52634d]">Returned {formatDate(loan.returnedAt)}</p>}
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
function Info({label,value}:{label:string;value:string}){return <div><p className="text-[9px] font-bold uppercase tracking-[1.5px] text-[#92958b]">{label}</p><p className="mt-1 text-xs font-semibold">{value}</p></div>}
