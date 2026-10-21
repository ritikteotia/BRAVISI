"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function RoadmapRedirect() {
  const router = useRouter();
  useEffect(() => {
    router.replace("/dashboard/actions");
  }, [router]);

  return (
    <div className="p-8 text-center text-xs text-muted-foreground font-mono">
      Redirecting to Actions Backlog...
    </div>
  );
}
