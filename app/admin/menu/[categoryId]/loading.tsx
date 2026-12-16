import { SkelHeader, SkelList } from "@/components/Skeleton";

export default function Loading() {
  return (
    <main className="container stack">
      <SkelHeader />
      <SkelList rows={4} cards={1} />
    </main>
  );
}
