import { SkelHeader, SkelStats, SkelTable } from "@/components/Skeleton";

export default function Loading() {
  return (
    <main className="container stack">
      <SkelHeader />
      <SkelStats />
      <div className="card">
        <SkelTable rows={6} />
      </div>
    </main>
  );
}
