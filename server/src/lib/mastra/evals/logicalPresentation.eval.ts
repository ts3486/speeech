export type GoldenSample = {
  transcript: string;
  expectedScoreRange: [number, number];
};

export const logicalPresentationGoldens: GoldenSample[] = [
  {
    transcript:
      "Today I will outline our market expansion. First, the thesis: we will enter Southeast Asia this year because the demand for compliance automation is exploding. We will support this thesis with customer demand, regulatory pressure, and operational readiness.",
    expectedScoreRange: [70, 90]
  },
  {
    transcript:
      "Our new pricing strategy works in three steps. We start by segmenting our users, we introduce usage based billing, and finally we add success coaching for the top quartile. This order matters because it builds clarity, proportional value capture, and a path to expansion.",
    expectedScoreRange: [65, 85]
  },
  {
    transcript:
      "Let me recap the outage from Monday. Root cause was a configuration drift on the edge network. We detected it within six minutes, mitigated in nine, and shipped a permanent fix in two hours. The key lessons are to automate the rollback path and alert on config diffs in staging.",
    expectedScoreRange: [75, 95]
  }
];
