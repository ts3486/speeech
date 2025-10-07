type NudgeContext = {
  pace?: number;
  silenceMs?: number;
  locale: "en" | "ja";
  lastNudgeAt?: number;
};

const HINTS: Record<"en" | "ja", string[]> = {
  en: ["Slow down", "Wrap up soon", "Add an example", "Clear thesis", "Pause briefly"],
  ja: ["ゆっくり話して", "そろそろまとめて", "具体例を入れて", "結論をはっきりと", "一拍おこう"]
};

export function generateNudge(context: NudgeContext): string {
  const hints = HINTS[context.locale];
  if (!hints?.length) {
    return "Keep going";
  }
  if (context.pace && context.pace > 180) {
    return context.locale === "ja" ? "少しゆっくりと" : "Slow your pace";
  }
  if (context.silenceMs && context.silenceMs > 5000) {
    return context.locale === "ja" ? "声が聞こえません" : "We lost audio";
  }
  const index = Math.floor(Math.random() * hints.length);
  return hints[index] ?? hints[0];
}
