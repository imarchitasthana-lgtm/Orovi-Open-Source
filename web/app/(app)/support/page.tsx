"use client";

import { useState } from "react";
import { Copy, LifeBuoy, Send } from "lucide-react";

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "@/components/ui/toast-helpers";
import { createTicket, getDiagnostics, supportCategorySchema } from "@/lib/api/support";
import { ApiError } from "@/lib/api/errors";

const FAQ = [
  {
    q: "Where does my data live?",
    a: "Your workspace data is stored by the configured backend. AI messages and permitted context may be sent to the configured cloud provider. Review Privacy settings and our Privacy Policy for details.",
  },
  {
    q: "The AI isn't answering — what should I check?",
    a: "Check AI settings and your connection. Cloud AI needs a configured provider and an internet connection. If it is busy or unavailable, try again later; your tasks, calendar, and journal remain available.",
  },
  {
    q: "My journal won't sync between devices.",
    a: "Sync is offline-first: each device keeps its own copy and merges when it can reach the hub. If a merge looks wrong, include a diagnostics block (below) with your ticket.",
  },
  {
    q: "How do I report a bug?",
    a: "Use the form on this page. Include what you were doing, what you expected, and what happened instead. A diagnostics block helps us triage much faster — and it never contains your private content.",
  },
];

const CATEGORIES = supportCategorySchema.options;

export default function SupportPage() {
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [contact, setContact] = useState("");
  const [category, setCategory] = useState<string>("general");
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setSubmitting(true);
    try {
      await createTicket({
        subject,
        message,
        category,
        contact: contact.trim() || null,
      });
      setSent(true);
      toast.success("Ticket sent — we'll get back to you.");
    } catch (error) {
      const detail = error instanceof ApiError ? ` (${error.message})` : "";
      toast.error(`Couldn't send the ticket${detail}`);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleCopyDiagnostics() {
    try {
      const diagnostics = await getDiagnostics();
      const block = [
        "Orovi support diagnostics (no private content)",
        JSON.stringify(diagnostics, null, 2),
      ].join("\n\n");
      await navigator.clipboard.writeText(block);
      toast.success("Diagnostics copied — paste them into your ticket.");
    } catch {
      toast.error("Couldn't fetch diagnostics.");
    }
  }

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-4 py-8">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight">Help &amp; support</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Support tickets are stored by Orovi. Avoid including sensitive journal or account information
          unless you send it.
        </p>
      </header>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <LifeBuoy className="h-4 w-4" aria-hidden="true" />
            Common questions
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Accordion type="single" collapsible className="w-full">
            {FAQ.map((item) => (
              <AccordionItem key={item.q} value={item.q}>
                <AccordionTrigger>{item.q}</AccordionTrigger>
                <AccordionContent>{item.a}</AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Contact support</CardTitle>
          <CardDescription>
            Tell us what happened. The more specific, the faster we can help. You can also email us
            directly at{" "}
            <a
              href="mailto:orovilife@gmail.com"
              className="underline underline-offset-2 hover:text-foreground/80"
            >
              orovilife@gmail.com
            </a>
            .
          </CardDescription>
        </CardHeader>
        <CardContent>
          {sent ? (
            <div className="flex flex-col items-start gap-3">
              <p className="text-sm">
                Thanks — your ticket is in the inbox. If you have a diagnostics block, you can still
                copy it below and email it to us.
              </p>
              <Button variant="outline" size="sm" onClick={handleCopyDiagnostics}>
                <Copy className="mr-2 h-4 w-4" aria-hidden="true" />
                Copy diagnostics
              </Button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
              <div className="flex flex-col gap-2">
                <label htmlFor="support-subject" className="text-sm font-medium">
                  Subject
                </label>
                <input
                  id="support-subject"
                  required
                  minLength={3}
                  maxLength={120}
                  value={subject}
                  onChange={(event) => setSubject(event.target.value)}
                  className="rounded-md border border-border bg-background px-3 py-2 text-sm"
                  placeholder="Brief summary"
                />
              </div>

              <div className="flex flex-col gap-2">
                <label htmlFor="support-category" className="text-sm font-medium">
                  Category
                </label>
                <select
                  id="support-category"
                  value={category}
                  onChange={(event) => setCategory(event.target.value)}
                  className="rounded-md border border-border bg-background px-3 py-2 text-sm"
                >
                  {CATEGORIES.map((value) => (
                    <option key={value} value={value}>
                      {value}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-col gap-2">
                <label htmlFor="support-message" className="text-sm font-medium">
                  What happened?
                </label>
                <textarea
                  id="support-message"
                  required
                  minLength={10}
                  maxLength={5000}
                  rows={6}
                  value={message}
                  onChange={(event) => setMessage(event.target.value)}
                  className="rounded-md border border-border bg-background px-3 py-2 text-sm"
                  placeholder="What you were doing, what you expected, and what happened instead."
                />
              </div>

              <div className="flex flex-col gap-2">
                <label htmlFor="support-contact" className="text-sm font-medium">
                  Contact (optional)
                </label>
                <input
                  id="support-contact"
                  type="email"
                  maxLength={254}
                  value={contact}
                  onChange={(event) => setContact(event.target.value)}
                  className="rounded-md border border-border bg-background px-3 py-2 text-sm"
                  placeholder="you@example.com"
                />
              </div>

              <div className="flex items-center justify-between gap-4">
                <Button variant="outline" type="button" onClick={handleCopyDiagnostics}>
                  <Copy className="mr-2 h-4 w-4" aria-hidden="true" />
                  Copy diagnostics
                </Button>
                <Button type="submit" loading={submitting}>
                  <Send className="mr-2 h-4 w-4" aria-hidden="true" />
                  Send ticket
                </Button>
              </div>
              <p className="text-xs text-muted-foreground">
                Diagnostics are system facts only — no journal entries, task titles, or notes are
                ever included.
              </p>
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
