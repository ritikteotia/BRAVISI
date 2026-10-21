"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function CitationsRedirect() {
  const router = useRouter();
  useEffect(() => {
    router.replace("/dashboard/models");
  }, [router]);

  return (
    <div className="p-8 text-center text-xs text-muted-foreground font-mono">
      Redirecting to Models Breakdown...
    </div>
  );
}
