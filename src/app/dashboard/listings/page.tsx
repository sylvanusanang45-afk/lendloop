"use client";

import Link from "next/link";
import { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "../../../../convex/_generated/api";
import type { Id } from "../../../../convex/_generated/dataModel";
import PageHeading from "@/components/dashboard/PageHeading";
import Notice from "@/components/dashboard/Notice";
import ToolImage from "@/components/dashboard/ToolImage";
import { errorMessage, titleCase } from "@/lib/format";

export default function ListingsPage() {
  const tools = useQuery(api.tools.listMine, {});
  const removeTool = useMutation(api.tools.remove);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ tone: "success" | "error"; text: string } | null>(null);

  async function handleRemove(toolId: string, name: string) {
    if (!window.confirm(`Remove "${name}" from the community catalogue? This keeps its history but makes it unavailable for new requests.`)) return;
    setBusyId(toolId);
    setFeedback(null);
    try {
      await removeTool({ toolId: toolId as Id<"tools"> });
      setFeedback({ tone: "success", text: `${name} has been removed from your listings.` });
    } catch (error) {
      setFeedback({ tone: "error", text: errorMessage(error, "Couldn't remove this listing.") });
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="mx-auto max-w-[1200px] px-6 py-10 md:px-10 md:py-14">
      <PageHeading
        eyebrow="Your contribution"
        title={<>Your little<br /><span className="font-serif font-medium italic text-[#ed633d]">corner of the shed.</span></>}
        description="Keep your listings up to date. A clear description and honest condition help neighbours borrow with confidence."
        action={<Link href="/dashboard/listings/new" className="rounded-full bg-[#ed633d] px-7 py-4 text-sm font-semibold text-white hover:bg-[#d9502c]">Add a tool</Link>}
      />
      {feedback && <div className="mt-7"><Notice tone={feedback.tone}>{feedback.text}</Notice></div>}

      {tools === undefined ? (
        <div className="mt-10 grid gap-4 md:grid-cols-2">{[1,2].map((i) => <div key={i} className="h-40 animate-pulse rounded-2xl bg-[#e9e6dc]" />)}</div>
      ) : tools.length === 0 ? (
        <div className="mt-10 rounded-2xl border border-dashed border-[#20271f]/20 bg-[#fbfaf6] px-6 py-20 text-center">
          <span className="text-4xl">🧰</span><h2 className="mt-5 font-serif text-2xl italic">Nothing on your shelf. Yet.</h2>
          <p className="mx-auto mt-3 max-w-sm text-xs leading-6 text-[#777c72]">That tool you only use once in a while could make someone’s day. Add your first listing and give it another life.</p>
          <Link href="/dashboard/listings/new" className="mt-7 inline-block rounded-full bg-[#ed633d] px-6 py-3 text-xs font-semibold text-white">Share your first tool</Link>
        </div>
      ) : (
        <div className="mt-10 grid gap-4 lg:grid-cols-2">
          {tools.map((tool) => (
            <article key={tool._id} className="rounded-2xl border border-[#20271f]/10 bg-[#fbfaf6] p-5 transition hover:-translate-y-0.5 hover:shadow-md hover:shadow-[#20271f]/5"><div className="mb-5 flex items-center gap-4"><ToolImage src={tool.imageUrl} name={tool.name} className="h-20 w-24 rounded-xl" /><div className="min-w-0">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div><p className="text-[9px] font-bold uppercase tracking-[2px] text-[#ed633d]">{tool.category}</p><h2 className="mt-2 text-xl font-bold">{tool.name}</h2></div>
                <span className={`rounded-full px-3 py-1.5 text-[9px] font-bold ${tool.status === "available" ? "bg-[#dce4d3] text-[#52634d]" : "bg-[#f1eee5] text-[#777c72]"}`}>{titleCase(tool.status)}</span></div></div></div>
              <p className="mt-4 text-sm leading-6 text-[#62695e]">{tool.description}</p>
              <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[#20271f]/10 pt-5">
                <div><p className="text-[9px] uppercase tracking-[1.5px] text-[#92958b]">Condition</p><p className="mt-1 text-xs font-semibold">{titleCase(tool.condition)}</p></div>
                <div className="flex gap-2">
                  <Link href={`/dashboard/listings/${tool._id}/edit`} className="rounded-full border border-[#20271f]/15 px-4 py-2.5 text-xs font-semibold hover:bg-white">Edit</Link>
                  <button onClick={() => handleRemove(tool._id, tool.name)} disabled={busyId === tool._id || tool.status === "removed"} className="rounded-full border border-[#e2b9ad] px-4 py-2.5 text-xs font-semibold text-[#9b4c3a] hover:bg-[#fff0eb] disabled:opacity-50">{busyId === tool._id ? "Removing..." : "Remove"}</button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
