export default function PageShell({
  title,
  children,
}: {
  title: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-10 sm:px-6 sm:py-14">
      <h1 className="mb-8 font-heading text-3xl font-semibold tracking-tight sm:text-4xl">{title}</h1>
      <div className="flex flex-col gap-6">{children}</div>
    </div>
  );
}
