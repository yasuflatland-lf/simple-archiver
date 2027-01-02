import { useJobStore } from "@/store/jobStore";

export function ErrorBanner() {
  const error = useJobStore((s) => s.error);
  if (error === null) return null;
  return (
    <p
      role="alert"
      className="shrink-0 border-b border-line-subtle px-3 py-2 text-[13px] text-status-danger-foreground"
    >
      {error}
    </p>
  );
}
