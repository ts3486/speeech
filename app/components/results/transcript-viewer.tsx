import { cn } from "@/lib/utils";

export function TranscriptViewer({
  transcript,
  fillers
}: {
  transcript: string;
  fillers: { items: Array<{ word: string }> } | null;
}) {
  const fillerSet = new Set((fillers?.items ?? []).map((item) => item.word.toLowerCase()));
  const tokens = transcript.split(/(\s+)/);

  return (
    <p className="whitespace-pre-wrap leading-relaxed">
      {tokens.map((token, index) => {
        const normalized = token.trim().toLowerCase();
        const isFiller = normalized && fillerSet.has(normalized);
        if (!isFiller) {
          return <span key={index}>{token}</span>;
        }
        return (
          <span
            key={index}
            className={cn("rounded bg-amber-200/70 px-1 py-0.5 text-amber-900", "dark:bg-amber-800/60 dark:text-amber-100")}
          >
            {token}
          </span>
        );
      })}
    </p>
  );
}
