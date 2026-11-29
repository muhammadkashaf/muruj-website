import { Suspense } from "react";
import Wizard from "@/components/trip-designer/Wizard";
export default function TripDesignerPage() {
  return (
    <Suspense
      fallback={
        <div className="td-wrap td-loading" aria-busy="true">
          <div className="td-skeleton" />
        </div>
      }
    >
      <Wizard />
    </Suspense>
  );
}
