import { Card } from "@/components/ui/card";

export function MetricCard({
  label,
  value,
  description
}: {
  label: string;
  value: string;
  description?: string;
}) {
  return (
    <Card className="flex flex-col gap-1 border-muted-foreground/40 bg-background/60 p-4">
      <span className="text-sm text-muted-foreground">{label}</span>
      <span className="text-2xl font-semibold text-foreground">{value}</span>
      {description && <span className="text-xs text-muted-foreground">{description}</span>}
    </Card>
  );
}
