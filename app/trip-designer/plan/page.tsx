import { Suspense } from "react";
import Plan from "@/components/trip-designer/Plan";
export default function PlanPage() {
  return (
    <Suspense
      fallback={
        <div className="td-wrap td-loading" aria-busy="true">
          <div className="td-skeleton" />
        </div>
      }
    >
      <Plan />
    </Suspense>
  );
}
