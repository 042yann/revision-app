"use client";

import { Suspense } from "react";
import ImportPanel from "@/components/ImportPanel";

export default function ImportPage() {
  return (
    <Suspense fallback={null}>
      <ImportPanel />
    </Suspense>
  );
}
