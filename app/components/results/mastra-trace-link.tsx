"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";

export function MastraTraceLink({ runId }: { runId: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(runId);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="flex items-center gap-2 text-sm">
      <span className="font-medium text-muted-foreground">Mastra run</span>
      <code className="rounded bg-muted px-2 py-1 text-xs">{runId}</code>
      <Button onClick={handleCopy} size="sm" variant="ghost">
        {copied ? "Copied" : "Copy"}
      </Button>
    </div>
  );
}
