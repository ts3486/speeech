import type { GoldenSample } from "./logicalPresentation.eval";

export const storytellingGoldens: GoldenSample[] = [
  {
    transcript:
      "The first time I pitched our product I froze. The projector glitched, my slides disappeared, and all I saw were thirty skeptical faces. So I told a story about a customer whose hospital stayed open during a blackout because of us. Suddenly the room leaned in, and that is when I learned to lead with outcomes, not features.",
    expectedScoreRange: [70, 90]
  },
  {
    transcript:
      "Three winters ago I promised my grandmother I would learn her miso recipe. She never wrote it down; instead she cooked by rhythm and smell. I spent weeks burning the broth, but I kept a journal of every attempt. On her last birthday we finally tasted the same warmth, and now I cook it for my friends when they need comfort.",
    expectedScoreRange: [75, 95]
  },
  {
    transcript:
      "When our team lost the robotics finals, I stayed in the lab. I rewound the match video until sunrise and realized our robot hesitated before lifting the final crate. That pause traced back to a single misordered instruction. Fixing it took two lines of code and taught me that resilience is often hidden in boring debug logs.",
    expectedScoreRange: [65, 85]
  }
];
