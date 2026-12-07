import Icon from "@/components/dashboard/Icon";

export default function ToolImage({ src, name, className = "" }: { src?: string | null; name: string; className?: string }) {
  return (
    <div className={`relative flex shrink-0 items-center justify-center overflow-hidden bg-[#e9e6dc] ${className}`}>
      {src ? <img src={src} alt={name} className="h-full w-full object-cover" loading="lazy" /> : <div className="flex flex-col items-center gap-2 text-[#92958b]"><Icon name="image" size={24} /><span className="text-[10px]">Add a photo</span></div>}
    </div>
  );
}
