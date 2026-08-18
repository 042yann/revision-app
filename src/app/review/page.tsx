"use client";

import { Suspense } from "react";
import ReviewSession from "@/components/ReviewSession";

export default function ReviewPage() {
  return (
    <Suspense fallback={null}>
      <ReviewSession />
    </Suspense>
  );
}
