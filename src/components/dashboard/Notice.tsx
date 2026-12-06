export default function Notice({
  tone = "error",
  children,
}: {
  tone?: "error" | "success" | "info";
  children: React.ReactNode;
}) {
  const styles = {
    error: "border-[#e7b7a9] bg-[#fff0eb] text-[#8b3827]",
    success: "border-[#c5d2bd] bg-[#edf3e9] text-[#405b3d]",
    info: "border-[#d8d5c9] bg-[#f1eee5] text-[#62695e]",
  };
  return (
    <div role="status" className={`rounded-xl border px-4 py-3 text-xs leading-6 ${styles[tone]}`}>
      {children}
    </div>
  );
}
