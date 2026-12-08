import { cn } from "@/lib/utils";

// The app system's surface (DESIGN.md §2.2): near-black graphite with a faint
// dot grid every 8px. Static CSS, fixed behind the content; no canvas, no
// day/night. Place inside an `isolate` wrapper.

const GRID: React.CSSProperties = {
  backgroundImage: "radial-gradient(circle at 1px 1px, rgb(255 255 255 / 0.05) 0.8px, transparent 1.2px)",
  backgroundSize: "8px 8px",
};

export function AppBackground({ className }: { className?: string }) {
  return (
    <div aria-hidden="true" className={cn("pointer-events-none fixed inset-0 -z-10 bg-app-bg", className)}>
      <div className="absolute inset-0" style={GRID} />
    </div>
  );
}
