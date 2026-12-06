export default function PageHeading({
  eyebrow,
  title,
  description,
  action,
}: {
  eyebrow: string;
  title: React.ReactNode;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
      <div className="max-w-2xl">
        <p className="text-[10px] font-bold uppercase tracking-[2.5px] text-[#ed633d]">{eyebrow}</p>
        <h1 className="mt-4 text-4xl font-bold leading-tight tracking-[-0.055em] md:text-5xl">{title}</h1>
        <p className="mt-4 max-w-xl text-sm leading-7 text-[#777c72]">{description}</p>
      </div>
      {action}
    </div>
  );
}
