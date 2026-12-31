"use client";

import * as React from "react";
import { Button } from "@/components/ui/button";
import { FieldError, Input, Label, Textarea } from "@/components/ui/input";

export default function ContactPage() {
  const [name, setName] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [subject, setSubject] = React.useState("");
  const [message, setMessage] = React.useState("");
  const [sent, setSent] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [fields, setFields] = React.useState<Record<string, string>>({});
  const [loading, setLoading] = React.useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setFields({});
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, subject, message }),
      });
      const json = await res.json();
      if (!json?.ok) {
        setError(json?.error?.message ?? "Please check the form.");
        if (json?.error?.fields) setFields(json.error.fields);
        return;
      }
      setSent(true);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="container-cs max-w-2xl py-12">
      <p className="eyebrow">Support</p>
      <h1 className="mt-1 font-display text-3xl font-bold text-navy sm:text-4xl">Contact CHIPSTORE</h1>
      <p className="mt-2 text-sm text-slate">Questions about an order, product compatibility, or Phone Care? Send us a message.</p>

      {sent ? (
        <div className="mt-8 rounded-[var(--radius-lg)] border border-care/30 bg-care-50 p-6 text-sm text-care-700">
          <h2 className="font-display text-lg font-bold">Message received</h2>
          <p className="mt-1">Thank you for reaching out. Our team has logged your request and will reply to {email}.</p>
        </div>
      ) : (
        <form onSubmit={onSubmit} className="mt-8 space-y-5 rounded-[var(--radius-lg)] border border-steel bg-white p-6 sm:p-8">
          {error && <p className="rounded bg-danger-50 p-3 text-sm text-danger">{error}</p>}
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="name">Name</Label>
              <Input id="name" required value={name} onChange={(e) => setName(e.target.value)} />
              <FieldError message={fields.name} />
            </div>
            <div>
              <Label htmlFor="email">Email</Label>
              <Input id="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
              <FieldError message={fields.email} />
            </div>
          </div>
          <div>
            <Label htmlFor="subject">Subject</Label>
            <Input id="subject" required value={subject} onChange={(e) => setSubject(e.target.value)} />
            <FieldError message={fields.subject} />
          </div>
          <div>
            <Label htmlFor="message">Message</Label>
            <Textarea id="message" required value={message} onChange={(e) => setMessage(e.target.value)} />
            <FieldError message={fields.message} />
          </div>
          <Button type="submit" variant="primary" size="lg" className="w-full" disabled={loading}>
            {loading ? "Sending..." : "Send Message"}
          </Button>
        </form>
      )}
    </div>
  );
}
