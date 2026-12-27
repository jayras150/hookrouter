import { HookRouterLoadingBars } from "@/components/magicui/hookrouter-loading-bars";

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed px-6 py-16 text-center">
      {icon ? <div className="mb-4 text-muted-foreground">{icon}</div> : null}
      <h3 className="text-base font-semibold">{title}</h3>
      {description ? (
        <p className="mt-1 max-w-sm text-sm text-muted-foreground">{description}</p>
      ) : null}
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}

export function ErrorState({
  title,
  description,
  onRetry,
}: {
  title?: string;
  description?: string;
  onRetry?: () => void;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-destructive/30 px-6 py-16 text-center">
      <h3 className="text-base font-semibold text-destructive">
        {title ?? "Terjadi kesalahan"}
      </h3>
      <p className="mt-1 max-w-sm text-sm text-muted-foreground">
        {description ?? "Gagal memuat data. Silakan coba lagi."}
      </p>
      {onRetry ? (
        <button
          onClick={onRetry}
          className="mt-4 rounded-md border px-4 py-2 text-sm font-medium hover:bg-accent"
        >
          Coba lagi
        </button>
      ) : null}
    </div>
  );
}

export function LoadingState({ rows = 4 }: { rows?: number }) {
  return <div className="fixed inset-0 z-[100] grid place-items-center bg-background"><HookRouterLoadingBars /></div>;
}