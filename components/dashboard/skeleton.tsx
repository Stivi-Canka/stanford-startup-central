// A static loading state for dashboard pages (DESIGN.md §2.6: no shimmer).
export function DashboardSkeleton({ tiles = 6 }: { tiles?: number }) {
  return (
    <div role="status" aria-label="Loading">
      <div aria-hidden="true">
        <div className="h-3 w-32 rounded-sm bg-app-raised" />
        <div className="mt-4 h-7 w-64 max-w-full rounded-sm bg-app-raised" />
        <div className="mt-3 h-4 w-80 max-w-full rounded-sm bg-app-surface" />
        <div className="mt-10 grid grid-cols-1 gap-px overflow-hidden rounded-sm border border-app-line bg-app-line min-[420px]:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: tiles }, (_, i) => (
            <div key={i} className="h-[132px] bg-app-surface" />
          ))}
        </div>
      </div>
    </div>
  );
}
