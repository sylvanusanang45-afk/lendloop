"use client";

import { useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useMutation, useQuery } from "convex/react";
import { api } from "../../../../../../convex/_generated/api";
import type { Doc, Id } from "../../../../../../convex/_generated/dataModel";
import PageHeading from "@/components/dashboard/PageHeading";
import Notice from "@/components/dashboard/Notice";
import { errorMessage } from "@/lib/format";
import ToolImage from "@/components/dashboard/ToolImage";
import Icon from "@/components/dashboard/Icon";

const categories = ["Power Tools", "Hand Tools", "Garden Tools", "Cleaning Equipment", "Kitchen Equipment", "Electronics", "Other"] as const;
const conditions = ["new", "good", "fair", "poor"] as const;

export default function EditListingPage() {
  const params = useParams<{ toolId: string }>();
  const tool = useQuery(api.tools.getMineById, { toolId: params.toolId as Id<"tools"> });

  if (tool === undefined) {
    return <div className="mx-auto max-w-3xl px-6 py-16 text-sm text-[#777c72]">Loading your listing...</div>;
  }
  if (tool === null) {
    return <div className="mx-auto max-w-3xl px-6 py-16"><Notice>This listing could not be found or you don’t have permission to edit it.</Notice><Link href="/dashboard/listings" className="mt-5 inline-block text-xs font-semibold text-[#ed633d]">Back to your listings</Link></div>;
  }

  return <EditListingForm key={tool._id} tool={tool} />;
}

function EditListingForm({ tool }: { tool: Doc<"tools"> & { imageUrl: string | null } }) {
  const router = useRouter();
  const updateTool = useMutation(api.tools.update);
  const generateUploadUrl = useMutation(api.tools.generateUploadUrl);
  const [name, setName] = useState(tool.name);
  const [category, setCategory] = useState<(typeof categories)[number]>(tool.category as (typeof categories)[number]);
  const [condition, setCondition] = useState<(typeof conditions)[number]>(tool.condition);
  const [description, setDescription] = useState(tool.description);
  const [photo, setPhoto] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(tool.imageUrl);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      let imageStorageId;
      if (photo) {
        const uploadUrl = await generateUploadUrl();
        const response = await fetch(uploadUrl, { method: "POST", headers: { "Content-Type": photo.type }, body: photo });
        if (!response.ok) throw new Error("The photo could not be uploaded. Please try again.");
        const result = await response.json() as { storageId: string };
        imageStorageId = result.storageId;
      }
      await updateTool({ toolId: tool._id, name, category, condition, description, ...(imageStorageId ? { imageStorageId: imageStorageId as Id<"_storage"> } : {}) });
      router.push("/dashboard/listings");
    } catch (err) {
      setError(errorMessage(err, "We couldn't update your listing."));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto max-w-[900px] px-6 py-10 md:px-10 md:py-14">
      <Link href="/dashboard/listings" className="text-xs font-semibold text-[#777c72] hover:text-[#ed633d]">← Back to your listings</Link>
      <div className="mt-8"><PageHeading eyebrow="Keep it current" title={<>Edit your<br /><span className="font-serif font-medium italic text-[#ed633d]">listing.</span></>} description="Update the details neighbours see when they browse the community collection." /></div>
      <form onSubmit={submit} className="mt-10 rounded-2xl border border-[#20271f]/10 bg-[#fbfaf6] p-6 md:p-8">
        {error && <div className="mb-6"><Notice>{error}</Notice></div>}
        <div className="mb-6"><p className="text-xs font-semibold">Tool photo</p><label className="mt-3 flex cursor-pointer items-center gap-4 rounded-xl border border-dashed border-[#20271f]/20 bg-white p-3 transition hover:border-[#ed633d]/60">{photoPreview ? <ToolImage src={photoPreview} name={name} className="h-20 w-24 rounded-lg" /> : <div className="flex h-20 w-24 items-center justify-center rounded-lg bg-[#f1eee5] text-[#777c72]"><Icon name="image" size={26}/></div>}<span><span className="block text-xs font-semibold">{photo ? photo.name : "Change tool photo"}</span><span className="mt-1 block text-[10px] text-[#92958b]">JPG, PNG or WebP · up to 5 MB</span></span><input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={(event) => { const file = event.target.files?.[0]; if (!file) return; if (file.size > 5 * 1024 * 1024) { setError("Choose an image smaller than 5 MB."); return; } setPhoto(file); setPhotoPreview(URL.createObjectURL(file)); setError(""); }} /></label></div>
        <div className="grid gap-6 md:grid-cols-2">
          <label className="block text-xs font-semibold">Tool name<input required minLength={2} maxLength={80} value={name} onChange={(e) => setName(e.target.value)} className="mt-2 block w-full rounded-xl border border-[#20271f]/15 bg-white px-4 py-3 text-sm outline-none focus:border-[#ed633d]" /></label>
          <label className="block text-xs font-semibold">Category<select value={category} onChange={(e) => setCategory(e.target.value as (typeof categories)[number])} className="mt-2 block w-full rounded-xl border border-[#20271f]/15 bg-white px-4 py-3 text-sm outline-none focus:border-[#ed633d]">{categories.map((item) => <option key={item}>{item}</option>)}</select></label>
          <label className="block text-xs font-semibold">Condition<select value={condition} onChange={(e) => setCondition(e.target.value as (typeof conditions)[number])} className="mt-2 block w-full rounded-xl border border-[#20271f]/15 bg-white px-4 py-3 text-sm outline-none focus:border-[#ed633d]">{conditions.map((item) => <option key={item} value={item}>{item === "new" ? "Like new" : item === "poor" ? "Well-loved" : item[0].toUpperCase() + item.slice(1)}</option>)}</select></label>
          <div className="md:col-span-2"><label className="block text-xs font-semibold">Description<textarea required minLength={10} maxLength={1000} rows={5} value={description} onChange={(e) => setDescription(e.target.value)} className="mt-2 block w-full rounded-xl border border-[#20271f]/15 bg-white px-4 py-3 text-sm leading-6 outline-none focus:border-[#ed633d]" /><span className="mt-1 block text-right text-[10px] text-[#92958b]">{description.length}/1000</span></label></div>
        </div>
        <div className="mt-8 flex flex-col-reverse gap-3 border-t border-[#20271f]/10 pt-6 sm:flex-row sm:justify-end">
          <Link href="/dashboard/listings" className="rounded-full border border-[#20271f]/15 px-6 py-3 text-center text-xs font-semibold">Cancel</Link>
          <button type="submit" disabled={saving} className="rounded-full bg-[#ed633d] px-7 py-3 text-xs font-semibold text-white disabled:opacity-60">{saving ? "Saving changes..." : "Save changes"}</button>
        </div>
      </form>
    </div>
  );
}
