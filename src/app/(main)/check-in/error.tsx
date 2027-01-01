"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/button";

export default function CheckInError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Check-in page error:", error);
  }, [error]);

  return (
    <div className="p-4 space-y-3 text-center py-12">
      <h2 className="text-base font-semibold text-foreground">
        Could not load Check-in page
      </h2>
      <p className="text-xs text-muted-foreground break-words">
        {error.message || "An unexpected error occurred."}
      </p>
      <Button size="sm" onClick={reset}>
        Try again
      </Button>
    </div>
  );
}
