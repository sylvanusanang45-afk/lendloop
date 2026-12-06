"use client";

import { useMemo, useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "../../../../convex/_generated/api";
import type { Id } from "../../../../convex/_generated/dataModel";
import { errorMessage, dateInputToEnd, dateInputToStart, tomorrowInputValue } from "@/lib/format";
import PageHeading from "@/components/dashboard/PageHeading";
import Notice from "@/components/dashboard/Notice";

type ToolOption = { _id: Id<"tools">; name: string; category: string };

const categories = ["All", "Power Tools", "Hand Tools", "Garden Tools", "Cleaning Equipment", "Kitchen Equipment", "Electronics", "Other"];
const icons: Record<string, string> = {
  "Power Tools": "⚡", "Hand Tools": "🔨", "Garden Tools": "🌱",
  "Cleaning Equipment": "🧹", "Kitchen Equipment": "🍳", Electronics: "🔌", Other: "🧰",
};

export default function ExplorePage() {
  const [category, setCategory] = useState("All");
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<ToolOption | null>(null);
  const [startDate, setStartDate] = useState(tomorrowInputValue());
  const [endDate, setEndDate] = useState(tomorrowInputValue());
  const [message, setMessage] = useState("");
  const [feedback, setFeedback] = useState<{ tone: "success" | "error"; text: string } | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const tools = useQuery(api.tools.listAvailable, {});
  const createRequest = useMutation(api.borrowing.createRequest);

  const filtered = useMemo(() => {
    if (!tools) return [];
    return tools.filter((tool) => (category === "All" || tool.category === category) && tool.name.toLowerCase().includes(search.trim().toLowerCase()));
  }, [tools, category, search]);

  async function submitRequest(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selected) return;
    if (!startDate || !endDate || endDate < startDate) {
      setFeedback({ tone: "error", text: "Choose a return date that is the same day or later than the start date." });
      return;
    }
    setSubmitting(true);
    setFeedback(null);
    try {
      await createRequest({
        toolId: selected._id,
        startDate: dateInputToStart(startDate),
        endDate: dateInputToEnd(endDate),
        ...(message.trim() ? { message: message.trim() } : {}),
      });
      setFeedback({ tone: "success", text: `Your request for ${selected.name} has been sent to its lender.` });
      setSelected(null);
      setMessage("");
    } catch (error) {
      setFeedback({ tone: "error", text: errorMessage(error, "We couldn't send your request.") });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-[1200px] px-6 py-10 md:px-10 md:py-14">
      <PageHeading
        eyebrow="The neighbourhood shed"
        title={<>Good tools are<br /><span className="font-serif font-medium italic text-[#ed633d]">meant to be shared.</span></>}
        description="Browse the things your neighbours are happy to lend. Find what you need, make a request, and give useful things another reason to be used."
      />

      {feedback && <div className="mt-7"><Notice tone={feedback.tone}>{feedback.text}</Notice></div>}

      <div className="mt-12 flex flex-col gap-5 border-y border-[#20271f]/10 py-6 md:flex-row md:items-center md:justify-between">
        <div className="flex gap-2 overflow-x-auto pb-1">
          {categories.map((item) => (
            <button key={item} onClick={() => setCategory(item)} aria-pressed={category === item} className={`shrink-0 rounded-full px-4 py-2.5 text-[11px] font-semibold transition ${category === item ? "bg-[#20271f] text-white" : "border border-[#20271f]/10 text-[#62695e] hover:bg-white"}`}>{item}</button>
          ))}
        </div>
        <input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Find a tool..." aria-label="Search tools" className="w-full rounded-full border border-[#20271f]/15 bg-[#fbfaf6] px-5 py-3 text-xs outline-none focus:border-[#ed633d] md:w-64" />
      </div>

      <div className="mt-8 flex items-center justify-between">
        <p className="text-xs font-semibold">{tools === undefined ? "Finding tools..." : `${filtered.length} ${filtered.length === 1 ? "tool" : "tools"} to explore`}</p>
        <p className="text-[10px] text-[#92958b]">Shared by your community</p>
      </div>

      {tools === undefined ? (
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{[1,2,3].map((item) => <div key={item} className="h-64 animate-pulse rounded-2xl bg-[#e9e6dc]" />)}</div>
      ) : filtered.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-dashed border-[#20271f]/20 bg-[#fbfaf6] px-6 py-20 text-center">
          <span className="text-4xl">🧰</span>
          <h2 className="mt-5 font-serif text-2xl italic">{search || category !== "All" ? "No tools match that search." : "Nothing on this shelf yet."}</h2>
          <p className="mx-auto mt-3 max-w-sm text-xs leading-6 text-[#777c72]">{search || category !== "All" ? "Try a different name or category. There may be something waiting for you." : "Your community's collection is just getting started. Be the first to share something."}</p>
        </div>
      ) : (
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((tool) => (
            <article key={tool._id} className="group flex min-h-[260px] flex-col rounded-2xl border border-[#20271f]/10 bg-[#fbfaf6] p-6 transition duration-300 hover:-translate-y-1 hover:shadow-lg hover:shadow-[#20271f]/5">
              <div className="flex items-start justify-between">
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#dce4d3] text-2xl">{icons[tool.category] || "🧰"}</span>
                <span className="rounded-full bg-[#dce4d3] px-3 py-1.5 text-[9px] font-bold text-[#52634d]">Available</span>
              </div>
              <div className="mt-8">
                <p className="text-[9px] font-bold uppercase tracking-[1.8px] text-[#ed633d]">{tool.category}</p>
                <h2 className="mt-2 text-xl font-bold tracking-tight">{tool.name}</h2>
              </div>
              <div className="mt-auto border-t border-[#20271f]/10 pt-5">
                <p className="text-[10px] leading-5 text-[#92958b]">A neighbour has made this tool available to borrow.</p>
                <button onClick={() => { setSelected(tool); setFeedback(null); }} className="mt-4 w-full rounded-full bg-[#20271f] px-5 py-3 text-xs font-semibold text-white transition hover:bg-[#ed633d]">Request to borrow</button>
              </div>
            </article>
          ))}
        </div>
      )}

      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#20271f]/55 p-4" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setSelected(null); }}>
          <section role="dialog" aria-modal="true" aria-labelledby="borrow-title" className="my-8 w-full max-w-lg rounded-3xl bg-[#fbfaf6] p-7 shadow-2xl md:p-9">
            <div className="flex items-start justify-between gap-4">
              <div><p className="text-[9px] font-bold uppercase tracking-[2px] text-[#ed633d]">Borrowing request</p><h2 id="borrow-title" className="mt-2 font-serif text-3xl italic">{selected.name}</h2><p className="mt-1 text-xs text-[#777c72]">{selected.category}</p></div>
              <button onClick={() => setSelected(null)} aria-label="Close request form" className="rounded-full bg-[#f1eee5] px-3 py-2 text-sm">✕</button>
            </div>
            <form onSubmit={submitRequest} className="mt-7 space-y-5">
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block text-xs font-semibold">Borrow from
                  <input type="date" required min={tomorrowInputValue()} value={startDate} onChange={(event) => setStartDate(event.target.value)} className="mt-2 block w-full rounded-xl border border-[#20271f]/15 bg-white px-3 py-3 text-sm outline-none focus:border-[#ed633d]" />
                </label>
                <label className="block text-xs font-semibold">Return by
                  <input type="date" required min={startDate || tomorrowInputValue()} value={endDate} onChange={(event) => setEndDate(event.target.value)} className="mt-2 block w-full rounded-xl border border-[#20271f]/15 bg-white px-3 py-3 text-sm outline-none focus:border-[#ed633d]" />
                </label>
              </div>
              <label className="block text-xs font-semibold">A note to the lender <span className="font-normal text-[#92958b]">(optional)</span>
                <textarea value={message} onChange={(event) => setMessage(event.target.value)} maxLength={500} rows={4} placeholder="Let them know a little about what you need it for..." className="mt-2 block w-full resize-y rounded-xl border border-[#20271f]/15 bg-white px-4 py-3 text-sm outline-none focus:border-[#ed633d]" />
                <span className="mt-1 block text-right text-[10px] text-[#92958b]">{message.length}/500</span>
              </label>
              <p className="rounded-xl bg-[#f1eee5] px-4 py-3 text-[11px] leading-5 text-[#62695e]">Your request will be sent to the tool owner. Your booking is only confirmed after they approve it.</p>
              <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
                <button type="button" onClick={() => setSelected(null)} className="rounded-full border border-[#20271f]/15 px-6 py-3 text-xs font-semibold">Cancel</button>
                <button type="submit" disabled={submitting} className="rounded-full bg-[#ed633d] px-7 py-3 text-xs font-semibold text-white disabled:opacity-60">{submitting ? "Sending request..." : "Send request"}</button>
              </div>
            </form>
          </section>
        </div>
      )}
    </div>
  );
}
