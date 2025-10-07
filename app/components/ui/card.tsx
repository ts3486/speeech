import { cn } from "@/lib/utils";

export function Card({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "rounded-xl border border-border/60 bg-card/60 p-6 shadow-sm supports-[backdrop-filter]:bg-card/40",
        className
      )}
      {...props}
    />
  );
}
