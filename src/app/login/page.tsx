"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);
  const [loading, setLoading] = React.useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const json = await res.json();
      if (!json?.ok) {
        setError(json?.error?.message ?? "Sign in failed.");
        return;
      }
      const sp = new URLSearchParams(window.location.search);
      const next = sp.get("next");
      router.push(next && next.startsWith("/") ? next : json.data.user.role === "admin" || json.data.user.role === "staff" ? "/admin" : "/account");
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="container-cs max-w-md py-16">
      <div className="rounded-[var(--radius-lg)] border border-steel bg-white p-8">
        <p className="eyebrow">Account</p>
        <h1 className="mt-1 font-display text-3xl font-bold text-navy">Sign In</h1>
        <p className="mt-2 text-sm text-slate">Access your orders, tracking, saved addresses, and Phone Care bookings.</p>

        {error && <p className="mt-4 rounded bg-danger-50 p-3 text-sm text-danger">{error}</p>}

        <form onSubmit={onSubmit} className="mt-6 space-y-4">
          <div>
            <Label htmlFor="email">Email</Label>
            <Input id="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
          <div>
            <Label htmlFor="password">Password</Label>
            <Input id="password" type="password" required value={password} onChange={(e) => setPassword(e.target.value)} />
          </div>
          <Button type="submit" variant="primary" size="lg" className="w-full" disabled={loading}>
            {loading ? "Signing in..." : "Sign In"}
          </Button>
        </form>

        <p className="mt-6 text-center text-sm text-slate">
          New to CHIPSTORE?{" "}
          <Link href="/register" className="font-semibold text-signal hover:underline">
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
}
