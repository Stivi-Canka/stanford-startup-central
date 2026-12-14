import { DOSSIER_MARK_SIZE, DOSSIER_SPREAD } from "@/components/paper/dossier";
import styles from "@/components/paper/dossier.module.css";
import { Skeleton, SkeletonText } from "@/components/paper/skeleton";
import { cn } from "@/lib/utils";

/** Reserve the same cover, spine and timeline columns while the record streams in. */
export function DossierSkeleton({ className }: { className?: string }) {
  return (
    <div role="status" className={cn(DOSSIER_SPREAD, className)}>
      <span className="sr-only">Loading startup</span>
      <div aria-hidden="true" className={styles.spread}>
        <div className={styles.jacket}>
          <div className={styles.identity}>
            <Skeleton radius="paper" tone="strong" className={styles.logo} style={{ width: DOSSIER_MARK_SIZE, height: DOSSIER_MARK_SIZE }} />
            <SkeletonText lines={2} className="w-28" />
          </div>
          <Skeleton tone="strong" className="my-5 h-10 w-2/3" />
          <SkeletonText lines={2} lineHeight="lg" />
          <div className={styles.actions}>
            <Skeleton radius="control" tone="strong" className="h-9 w-24 [@media(pointer:coarse)]:h-11" />
            <Skeleton radius="control" className="h-9 w-28 [@media(pointer:coarse)]:h-11" />
          </div>
          <SkeletonText lines={4} className="mt-6 border-t border-rule pt-5" />
          <div className={styles.founders}>
            <Skeleton className="mb-4 h-4 w-24" />
            <SkeletonText lines={4} className="w-2/3" />
          </div>
          <div className={styles.quad} />
        </div>
        <div className={styles.story}>
          <Skeleton tone="strong" className="mb-5 h-5 w-40" />
          <SkeletonText lines={4} />
          <div className={cn(styles.feedHead, "mt-6")}><Skeleton className="h-5 w-24" /></div>
          <div className={styles.timeline}>
            {[0, 1].map((i) => (
              <div key={i} className={styles.post}>
                <Skeleton radius="paper" className="aspect-square w-full" />
                <div>
                  <SkeletonText lines={2} className="mb-4 w-28" />
                  <SkeletonText lines={4} />
                </div>
              </div>
            ))}
          </div>
          <div className={styles.dates}>
            <Skeleton className="h-3 w-28" />
          </div>
        </div>
      </div>
    </div>
  );
}
