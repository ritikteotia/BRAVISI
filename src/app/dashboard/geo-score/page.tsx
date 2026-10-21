"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function GeoScoreRedirect() {
  const router = useRouter();
  useEffect(() => {
    router.replace("/dashboard");
  }, [router]);

  return (
    <div className="p-8 text-center text-xs text-muted-foreground font-mono">
      Redirecting to GEO Intelligence Overview...
    </div>
  );
}
