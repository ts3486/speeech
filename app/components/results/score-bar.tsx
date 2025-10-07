import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";

export function ScoreBar({
  label,
  score,
  explanation
}: {
  label: string;
  score: number;
  explanation: string;
}) {
  return (
    <div className="flex flex-col gap-2 rounded-lg border border-border/50 bg-background/80 p-4">
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium text-foreground capitalize">{label.replace(/_/g, " ")}</span>
        <span className="text-sm font-semibold text-foreground">{Math.round(score)}</span>
      </div>
      <Progress value={score} className="h-2" />
      <p className="text-xs text-muted-foreground">{explanation}</p>
    </div>
  );
}
