"use client";

import { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "../../../../convex/_generated/api";
import type { Id } from "../../../../convex/_generated/dataModel";
import PageHeading from "@/components/dashboard/PageHeading";
import Notice from "@/components/dashboard/Notice";
import { errorMessage, formatDate, titleCase } from "@/lib/format";

type Tab = "members" | "listings" | "loans" | "activity";

export default function AdminPage() {
  const profile = useQuery(api.users.getCurrent, {});
  const isAdmin = profile?.role === "admin";
  const members = useQuery(api.users.listAllForAdmin, isAdmin ? {} : "skip");
  const tools = useQuery(api.tools.listAllForAdmin, isAdmin ? {} : "skip");
  const loans = useQuery(api.borrowing.listAllLoansForAdmin, isAdmin ? {} : "skip");
  const logs = useQuery(api.activityLogs.listForAdmin, isAdmin ? {} : "skip");
  const setTrusted = useMutation(api.users.setTrusted);
  const removeTool = useMutation(api.tools.remove);
  const [tab, setTab] = useState<Tab>("members");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{tone:"success"|"error";text:string}|null>(null);

  async function toggleTrusted(userId: string, isTrusted: boolean) {
    setBusyId(userId); setFeedback(null);
    try {
      await setTrusted({ userId: userId as Id<"users">, isTrusted: !isTrusted });
      setFeedback({ tone: "success", text: `Trusted status ${isTrusted ? "revoked" : "granted"}.` });
    } catch (error) { setFeedback({ tone: "error", text: errorMessage(error, "Couldn't update member.") }); }
    finally { setBusyId(null); }
  }

  async function removeListing(toolId: string, name: string) {
    if (!window.confirm(`Remove "${name}" from the catalogue?`)) return;
    setBusyId(toolId); setFeedback(null);
    try {
      await removeTool({ toolId: toolId as Id<"tools"> });
      setFeedback({ tone: "success", text: `${name} was removed from the catalogue.` });
    } catch (error) { setFeedback({ tone: "error", text: errorMessage(error, "Couldn't remove listing.") }); }
    finally { setBusyId(null); }
  }

  if (profile === undefined) return <div className="mx-auto max-w-4xl px-6 py-16 text-sm text-[#777c72]">Checking administrator access...</div>;
  if (!isAdmin) return <div className="mx-auto max-w-4xl px-6 py-16"><Notice>You don’t have permission to access the administration workspace.</Notice></div>;

  const tabs: { id: Tab; label: string }[] = [
    { id: "members", label: "Members" },
    { id: "listings", label: "Listings" },
    { id: "loans", label: "All loans" },
    { id: "activity", label: "Activity log" },
  ];

  return (
    <div className="mx-auto max-w-[1300px] px-6 py-10 md:px-10 md:py-14">
      <PageHeading eyebrow="Stewardship & safety" title={<>A little care keeps<br /><span className="font-serif font-medium italic text-[#ed633d]">the loop going.</span></>} description="Manage member trust, moderate listings and keep an eye on the lending activity across the community." />
      {feedback && <div className="mt-7"><Notice tone={feedback.tone}>{feedback.text}</Notice></div>}
      <div className="mt-10 grid gap-4 sm:grid-cols-3">
        <Stat label="Members" value={members?.length} />
        <Stat label="Active listings" value={tools?.filter((item)=>item.status==="available").length} />
        <Stat label="Active loans" value={loans?.filter((item)=>item.status==="active").length} />
      </div>
      <div className="mt-10 flex gap-2 overflow-x-auto border-b border-[#20271f]/10 pb-3">
        {tabs.map((item)=><button key={item.id} onClick={()=>setTab(item.id)} className={`shrink-0 rounded-full px-5 py-3 text-xs font-semibold ${tab===item.id?"bg-[#20271f] text-white":"border border-[#20271f]/10 text-[#62695e] hover:bg-white"}`}>{item.label}</button>)}
      </div>

      {tab==="members" && <section className="mt-6 overflow-hidden rounded-2xl border border-[#20271f]/10 bg-[#fbfaf6]">
        <div className="border-b border-[#20271f]/10 px-6 py-5"><h2 className="text-sm font-bold">Community members</h2><p className="mt-1 text-xs text-[#777c72]">Trusted status is a moderation signal, not a guarantee.</p></div>
        {members===undefined?<Loading/>:members.length===0?<Empty/>:<div className="divide-y divide-[#20271f]/10">{members.map((member)=><div key={member._id} className="flex flex-col justify-between gap-4 px-6 py-5 sm:flex-row sm:items-center"><div><p className="text-sm font-semibold">{member.name}</p><p className="mt-1 text-xs text-[#777c72]">{member.email}</p><p className="mt-1 text-[10px] text-[#92958b]">Joined {formatDate(member.createdAt)} · {titleCase(member.role)}</p></div><div className="flex items-center gap-3"><span className={`rounded-full px-3 py-1.5 text-[9px] font-bold ${member.isTrusted?"bg-[#dce4d3] text-[#52634d]":"bg-[#f1eee5] text-[#777c72]"}`}>{member.isTrusted?"Trusted":"Not trusted"}</span><button disabled={busyId===member._id} onClick={()=>toggleTrusted(member._id,member.isTrusted)} className="rounded-full border border-[#20271f]/15 px-4 py-2.5 text-xs font-semibold hover:bg-white disabled:opacity-50">{busyId===member._id?"Updating...":member.isTrusted?"Revoke trust":"Mark trusted"}</button></div></div>)}</div>}
      </section>}

      {tab==="listings" && <section className="mt-6 overflow-hidden rounded-2xl border border-[#20271f]/10 bg-[#fbfaf6]"><div className="border-b border-[#20271f]/10 px-6 py-5"><h2 className="text-sm font-bold">All tool listings</h2><p className="mt-1 text-xs text-[#777c72]">Removed listings remain in the database for audit history.</p></div>{tools===undefined?<Loading/>:tools.length===0?<Empty/>:<div className="divide-y divide-[#20271f]/10">{tools.map((tool)=><div key={tool._id} className="flex flex-col justify-between gap-3 px-6 py-5 sm:flex-row sm:items-center"><div><p className="text-sm font-semibold">{tool.name}</p><p className="mt-1 text-xs text-[#777c72]">{tool.category} · {titleCase(tool.condition)} · {titleCase(tool.status)}</p></div>{tool.status!=="removed"&&<button disabled={busyId===tool._id} onClick={()=>removeListing(tool._id,tool.name)} className="w-fit rounded-full border border-[#e2b9ad] px-4 py-2.5 text-xs font-semibold text-[#9b4c3a] hover:bg-[#fff0eb] disabled:opacity-50">{busyId===tool._id?"Removing...":"Remove listing"}</button>}</div>)}</div>}</section>}

      {tab==="loans" && <section className="mt-6 overflow-hidden rounded-2xl border border-[#20271f]/10 bg-[#fbfaf6]"><div className="border-b border-[#20271f]/10 px-6 py-5"><h2 className="text-sm font-bold">All loans</h2><p className="mt-1 text-xs text-[#777c72]">A cross-community view of active and returned loans.</p></div>{loans===undefined?<Loading/>:loans.length===0?<Empty/>:<div className="divide-y divide-[#20271f]/10">{loans.map((loan)=><div key={loan._id} className="grid gap-3 px-6 py-5 md:grid-cols-[1.2fr_1fr_1fr_auto] md:items-center"><div><p className="text-sm font-semibold">{loan.toolName}</p><p className="mt-1 text-[10px] text-[#92958b]">{titleCase(loan.status)}</p></div><div><p className="text-[9px] uppercase tracking-[1.5px] text-[#92958b]">Borrower</p><p className="mt-1 text-xs font-semibold">{loan.borrowerName}</p></div><div><p className="text-[9px] uppercase tracking-[1.5px] text-[#92958b]">Lender</p><p className="mt-1 text-xs font-semibold">{loan.lenderName}</p></div><div className="text-xs text-[#777c72]">Due {formatDate(loan.dueDate)}</div></div>)}</div>}</section>}

      {tab==="activity" && <section className="mt-6 overflow-hidden rounded-2xl border border-[#20271f]/10 bg-[#fbfaf6]"><div className="border-b border-[#20271f]/10 px-6 py-5"><h2 className="text-sm font-bold">Recent activity</h2><p className="mt-1 text-xs text-[#777c72]">A lightweight audit trail of important community actions.</p></div>{logs===undefined?<Loading/>:logs.length===0?<Empty/>:<div className="divide-y divide-[#20271f]/10">{logs.map((log)=><div key={log._id} className="flex flex-col justify-between gap-2 px-6 py-4 sm:flex-row sm:items-center"><div><p className="text-xs font-semibold">{log.actorName}</p><p className="mt-1 text-xs text-[#62695e]">{log.details ?? titleCase(log.action)}</p><p className="mt-1 text-[9px] uppercase tracking-[1.3px] text-[#92958b]">{log.action}</p></div><p className="text-[10px] text-[#92958b]">{formatDate(log.createdAt)}</p></div>)}</div>}</section>}
      <p className="mt-8 text-[10px] leading-5 text-[#92958b]">Administrative access is enforced by Convex functions. Hiding this page in the interface is not the security boundary.</p>
    </div>
  );
}
function Stat({label,value}:{label:string;value?:number}){return <div className="rounded-2xl border border-[#20271f]/10 bg-[#fbfaf6] p-5"><p className="text-[9px] font-bold uppercase tracking-[1.8px] text-[#92958b]">{label}</p><p className="mt-3 text-3xl font-semibold text-[#ed633d]">{value===undefined?"—":value}</p></div>}
function Loading(){return <div className="h-32 animate-pulse bg-[#f1eee5]"/>}
function Empty(){return <p className="px-6 py-12 text-center text-xs text-[#777c72]">Nothing to show yet.</p>}
