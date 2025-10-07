import { ResultsScreen } from "@/components/results/results-screen";

type ResultsPageProps = {
  params: { sessionId: string };
};

export default function ResultsPage({ params }: ResultsPageProps) {
  return <ResultsScreen sessionId={params.sessionId} />;
}
