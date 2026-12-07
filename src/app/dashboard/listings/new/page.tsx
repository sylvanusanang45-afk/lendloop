"use client";

import { useState } from "react";
import Link from "next/link";
import { useMutation } from "convex/react";
import { useRouter } from "next/navigation";
import { api } from "../../../../../convex/_generated/api";
import PageHeading from "@/components/dashboard/PageHeading";
import Notice from "@/components/dashboard/Notice";
import { errorMessage } from "@/lib/format";
import ToolImage from "@/components/dashboard/ToolImage";
import Icon from "@/components/dashboard/Icon";
import type { Id } from "../../../../../convex/_generated/dataModel";

const categories = ["Power Tools", "Hand Tools", "Garden Tools", "Cleaning Equipment", "Kitchen Equipment", "Electronics", "Other"] as const;
const conditions = [
  { value: "new", label: "Like new", note: "Unused or barely used" },
  { value: "good", label: "Good", note: "Works well, normal signs of use" },
  { value: "fair", label: "Fair", note: "Works, with visible wear" },
  { value: "poor", label: "Well-loved", note: "Usable, but has notable wear" },
] as const;

export default function NewListingPage() {
  const router = useRouter();
  const createTool = useMutation(api.tools.create);
  const generateUploadUrl = useMutation(api.tools.generateUploadUrl);
  const [name, setName] = useState("");
  const [category, setCategory] = useState<(typeof categories)[number]>("Hand Tools");
  const [condition, setCondition] = useState<(typeof conditions)[number]["value"]>("good");
  const [description, setDescription] = useState("");
  const [photo, setPhoto] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSaving(true);
    try {
      if (!photo) throw new Error("Please add a clear photo of the actual tool before publishing.");
      let imageStorageId;
      if (photo) {
        const uploadUrl = await generateUploadUrl();
        const uploadResponse = await fetch(uploadUrl, { method: "POST", headers: { "Content-Type": photo.type }, body: photo });
        if (!uploadResponse.ok) throw new Error("The photo could not be uploaded. Please try again.");
        const result = await uploadResponse.json() as { storageId: string };
        imageStorageId = result.storageId;
      }
      await createTool({ name, category, condition, description, ...(imageStorageId ? { imageStorageId: imageStorageId as Id<"_storage"> } : {}) });
      router.push("/dashboard/listings");
    } catch (err) {
      setError(errorMessage(err, "We couldn't save your listing."));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto max-w-[1000px] px-6 py-10 md:px-10 md:py-14">
      <Link href="/dashboard/listings" className="text-xs font-semibold text-[#777c72] hover:text-[#ed633d]">← Back to your listings</Link>
      <div className="mt-8"><PageHeading eyebrow="Pass it along" title={<>Give a useful thing<br /><span className="font-serif font-medium italic text-[#ed633d]">another life.</span></>} description="Tell your neighbours what you're happy to share. Be clear about its condition so everyone knows what to expect." /></div>
      <div className="mt-10 grid gap-8 lg:grid-cols-[1fr_300px]">
        <form onSubmit={submit} className="rounded-2xl border border-[#20271f]/10 bg-[#fbfaf6] p-6 md:p-8">
          {error && <div className="mb-6"><Notice>{error}</Notice></div>}
          <div className="space-y-6">
            <div><p className="text-xs font-semibold">A photo of your actual tool <span className="text-[#ed633d]">*</span></p><p className="mt-1 text-[10px] text-[#92958b]">Add a clear photo so neighbours know exactly what they are borrowing.</p><label className="mt-3 flex cursor-pointer items-center gap-4 rounded-xl border border-dashed border-[#20271f]/20 bg-white p-3 transition hover:border-[#ed633d]/60">{photoPreview ? <ToolImage src={photoPreview} name={name || "Tool preview"} className="h-20 w-24 rounded-lg" /> : <div className="flex h-20 w-24 items-center justify-center rounded-lg bg-[#f1eee5] text-[#777c72]"><Icon name="image" size={26}/></div>}<span className="min-w-0"><span className="block text-xs font-semibold">{photo ? photo.name : "Choose a tool photo"}</span><span className="mt-1 block text-[10px] text-[#92958b]">JPG, PNG or WebP · up to 5 MB</span></span><input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={(event) => { const file = event.target.files?.[0]; if (!file) return; if (file.size > 5 * 1024 * 1024) { setError("Choose an image smaller than 5 MB."); return; } setPhoto(file); setPhotoPreview(URL.createObjectURL(file)); setError(""); }} /></label></div>
            <label className="block text-xs font-semibold">Tool name
              <input required minLength={2} maxLength={80} value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Cordless drill" className="mt-2 block w-full rounded-xl border border-[#20271f]/15 bg-white px-4 py-3.5 text-sm outline-none focus:border-[#ed633d]" />
              <span className="mt-1 block text-[10px] font-normal text-[#92958b]">Give it a name neighbours will recognise.</span>
            </label>
            <label className="block text-xs font-semibold">Category
              <select value={category} onChange={(e) => setCategory(e.target.value as (typeof categories)[number])} className="mt-2 block w-full rounded-xl border border-[#20271f]/15 bg-white px-4 py-3.5 text-sm outline-none focus:border-[#ed633d]">
                {categories.map((item) => <option key={item} value={item}>{item}</option>)}
              </select>
            </label>
            <fieldset>
              <legend className="text-xs font-semibold">Condition</legend>
              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                {conditions.map((item) => (
                  <label key={item.value} className={`cursor-pointer rounded-xl border p-4 transition ${condition === item.value ? "border-[#ed633d] bg-[#fff3ee]" : "border-[#20271f]/10 bg-white hover:border-[#20271f]/25"}`}>
                    <span className="flex items-center gap-2 text-xs font-semibold"><input type="radio" name="condition" value={item.value} checked={condition === item.value} onChange={() => setCondition(item.value)} />{item.label}</span>
                    <span className="mt-2 block pl-5 text-[10px] font-normal text-[#92958b]">{item.note}</span>
                  </label>
                ))}
              </div>
            </fieldset>
            <label className="block text-xs font-semibold">Description
              <textarea required minLength={10} maxLength={1000} rows={5} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="What should someone know before borrowing it? Mention useful details, accessories or anything to handle with care." className="mt-2 block w-full resize-y rounded-xl border border-[#20271f]/15 bg-white px-4 py-3.5 text-sm leading-6 outline-none focus:border-[#ed633d]" />
              <span className="mt-1 block text-right text-[10px] font-normal text-[#92958b]">{description.length}/1000 · At least 10 characters</span>
            </label>
          </div>
          <div className="mt-8 flex flex-col-reverse gap-3 border-t border-[#20271f]/10 pt-6 sm:flex-row sm:justify-end">
            <Link href="/dashboard/listings" className="rounded-full border border-[#20271f]/15 px-6 py-3 text-center text-xs font-semibold">Cancel</Link>
            <button type="submit" disabled={saving} className="rounded-full bg-[#ed633d] px-7 py-3 text-xs font-semibold text-white hover:bg-[#d9502c] disabled:opacity-60">{saving ? "Saving listing..." : "Publish listing"}</button>
          </div>
        </form>
        <aside className="h-fit rounded-2xl bg-[#dce4d3] p-6">
          <span className="text-2xl">✳</span>
          <h2 className="mt-4 font-serif text-2xl italic">A good listing builds trust.</h2>
          <ul className="mt-4 space-y-3 text-xs leading-6 text-[#52634d]">
            <li>Be honest about wear and tear.</li>
            <li>Include the details you'd want to know as a borrower.</li>
            <li>Only list things you’re comfortable lending.</li>
            <li>Keep personal contact details out of the description.</li>
          </ul>
        </aside>
      </div>
    </div>
  );
}
