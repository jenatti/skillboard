// apps/web/app/page.tsx
import Link from "next/link";

export default async function Home() {
  const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/health`, { cache: "no-store" })
    .then(r => r.json())
    .catch(() => null);

  return (
    <main className="flex min-h-screen items-center justify-center p-24">
      <div className="space-y-4 text-center">
        <h1 className="text-3xl font-bold">SaaS Foundry</h1>
        <p className="opacity-70">API health: {res?.ok ? "OK" : "DOWN"}</p>
        <div className="flex items-center justify-center gap-3 pt-2">
          <Link href="/dashboard" className="px-4 py-2 rounded bg-black text-white">Dashboard</Link>
          <Link href="/login" className="px-4 py-2 rounded border">Login</Link>
          <Link href="/register" className="px-4 py-2 rounded border">Register</Link>
        </div>
      </div>
    </main>
  );
}