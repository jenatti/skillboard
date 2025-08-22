// apps/web/app/page.tsx
export default async function Home() {
  const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/health`, { cache: "no-store" })
    .then(r => r.json())
    .catch(() => null);

  return (
    <main className="flex min-h-screen items-center justify-center p-24">
      <div className="space-y-2 text-center">
        <h1 className="text-3xl font-bold">SaaS Foundry</h1>
        <p className="opacity-70">API health: {res?.ok ? "OK" : "DOWN"}</p>
      </div>
    </main>
  );
}