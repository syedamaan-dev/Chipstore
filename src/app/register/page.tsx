"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { FieldError, Input, Label } from "@/components/ui/input";

export default function RegisterPage() {
  const router = useRouter();
  const [fullName, setFullName] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);
  const [fields, setFields] = React.useState<Record<string, string>>({});
  const [loading, setLoading] = React.useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setFields({});
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ full_name: fullName, email, password }),
      });
      const json = await res.json();
      if (!json?.ok) {
        setError(json?.error?.message ?? "Registration failed.");
        if (json?.error?.fields) setFields(json.error.fields);
        return;
      }
      router.push("/account");
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="container-cs max-w-md py-16">
      <div className="rounded-[var(--radius-lg)] border border-steel bg-white p-8">
        <p className="eyebrow">Account</p>
        <h1 className="mt-1 font-display text-3xl font-bold text-navy">Create Account</h1>
        <p className="mt-2 text-sm text-slate">Track orders, manage Canadian addresses, and view repair requests.</p>

        {error && <p className="mt-4 rounded bg-danger-50 p-3 text-sm text-danger">{error}</p>}

        <form onSubmit={onSubmit} className="mt-6 space-y-4">
          <div>
            <Label htmlFor="full_name">Full Name</Label>
            <Input id="full_name" required value={fullName} onChange={(e) => setFullName(e.target.value)} />
            <FieldError message={fields.full_name} />
          </div>
          <div>
            <Label htmlFor="email">Email</Label>
            <Input id="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
            <FieldError message={fields.email} />
          </div>
          <div>
            <Label htmlFor="password">Password</Label>
            <Input id="password" type="password" required value={password} onChange={(e) => setPassword(e.target.value)} />
            <p className="mt-1 text-xs text-slate">At least 10 characters with a letter and a number.</p>
            <FieldError message={fields.password} />
          </div>
          <Button type="submit" variant="primary" size="lg" className="w-full" disabled={loading}>
            {loading ? "Creating account..." : "Create Account"}
          </Button>
        </form>

        <p className="mt-6 text-center text-sm text-slate">
          Already have an account?{" "}
          <Link href="/login" className="font-semibold text-signal hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
