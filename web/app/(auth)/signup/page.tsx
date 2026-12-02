"use client";

import Link from "next/link";
import { z } from "zod";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";

import { useAuth } from "@/components/providers/auth-provider";
import { isSupabaseConfigured, SupabaseAuthError } from "@/lib/api/auth";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Form } from "@/components/ui/form";
import { Stack } from "@/components/layout";
import { PageLoading } from "@/components/ui/loading-states";
import { site } from "@/config/site";
import { AuthSocialButtons } from "@/components/auth-social-buttons";
import legal from "@/content/legal.json";

/**
 * Sign-up page — Orovi account creation.
 *
 * Submits email + password to Supabase Auth's ``/auth/v1/signup``
 * endpoint, then routes through the same Supabase → hub device
 * exchange as sign-in when the project is configured to auto-confirm
 * (a session comes back). When the project requires email
 * confirmation (session is ``null``), we surface a "check your
 * inbox" alert instead of pretending the user is signed in.
 *
 * Same demo-mode affordance as ``/login``: when
 * ``NEXT_PUBLIC_SUPABASE_ANON_KEY`` is unset, the form is disabled
 * and a banner makes the wiring step explicit instead of failing
 * with an opaque network error.
 */
export default function SignUpPage() {
  const router = useRouter();
  const { signUp, principal, ready } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [awaitingEmail, setAwaitingEmail] = useState(false);
  const [acceptedTerms, setAcceptedTerms] = useState(false);

  // Redirect away when the AuthProvider already validated a stored
  // session. Driven from useEffect (NOT during render) so React's
  // rendering rules are not violated. We DO NOT paint the form
  // before the redirect fires — gating on `ready` first stops a
  // logged-in user from seeing a single frame of password + button.
  useEffect(() => {
    if (ready && principal) {
      router.replace("/onboarding");
    }
  }, [ready, principal, router]);

  if (!ready) {
    return <PageLoading label="Restoring your session…" />;
  }

  if (principal) {
    return <PageLoading label="Taking you to the dashboard…" />;
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting || awaitingEmail || !isSupabaseConfigured) return;
    const cleanedEmail = email.trim().toLowerCase();
    if (!cleanedEmail || !password || !confirmPassword) {
      setError("Please fill in every field.");
      return;
    }
    if (!z.string().email().max(254).safeParse(cleanedEmail).success) {
      setError("Enter a valid email address.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }
    if (password.length > 200) {
      setError("Choose a password with no more than 200 characters.");
      return;
    }
    if (password.length < 8) {
      setError("Choose a password that's at least 8 characters.");
      return;
    }
    if (!acceptedTerms) {
      setError("Please confirm your age and agree to the Terms before creating an account.");
      return;
    }
    setSubmitting(true);
    setError(null);
    setAwaitingEmail(false);
    try {
      const { awaitingEmailConfirmation } = await signUp(cleanedEmail, password, {
        terms_version: legal.version,
        privacy_version: legal.version,
        acknowledged_at: new Date().toISOString(),
        adult_confirmed: true,
      });
      if (awaitingEmailConfirmation) {
        setAwaitingEmail(true);
        return;
      }
      router.push("/onboarding");
    } catch (err) {
      setError(formatSignUpError(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Card className="rounded-3xl border-border/60 bg-card/95 shadow-elevation3">
      <CardHeader>
        <CardTitle className="text-2xl">Make room for what matters.</CardTitle>
        <CardDescription>
          Create your free {site.name} account. A clearer day starts here.
        </CardDescription>
      </CardHeader>
      <Form onSubmit={handleSubmit} busy={submitting}>
        <CardContent>
          <Stack gap="md">
            <p className="rounded-lg border p-3 text-sm leading-6">
              Hosted workspace data is stored in the cloud. AI providers may retain or train on data
              you send. Orovi may sell user data in the future, including personal journals and
              chats, subject to the notices and choices in our Privacy Policy. Acknowledging the
              policy is not consent to a data sale.
            </p>
            <div className="flex items-start gap-3 text-sm leading-6">
              <input
                id="legal-agreement"
                type="checkbox"
                required
                checked={acceptedTerms}
                onChange={(event) => setAcceptedTerms(event.target.checked)}
                disabled={submitting || awaitingEmail || !isSupabaseConfigured}
                className="mt-1 h-4 w-4 shrink-0 accent-primary"
              />
              <label htmlFor="legal-agreement">
                I am at least 18 and can enter this agreement. I agree to the{" "}
                <Link className="underline" href="/terms-of-service">
                  Terms of Service
                </Link>{" "}
                and acknowledge the{" "}
                <Link className="underline" href="/privacy-policy">
                  Privacy Policy
                </Link>
                .
              </label>
            </div>
            <AuthSocialButtons allowed={acceptedTerms && !submitting && !awaitingEmail} />
            <p className="text-center text-sm text-muted-foreground">
              Or create an account with email
            </p>
            {!isSupabaseConfigured ? (
              <Alert variant="info" title="Signups are temporarily unavailable">
                Please try again later. Your workspace will be here when account creation is ready.
              </Alert>
            ) : null}
            {awaitingEmail ? (
              <Alert variant="success" title="Check your inbox">
                If this address can receive a confirmation email, look for a link at{" "}
                <strong>{email.trim().toLowerCase()}</strong>. Open the link to activate your
                account. Check your spam folder too. You can also sign in below.
              </Alert>
            ) : null}
            <Field
              id="email"
              label="Email"
              description="We use this address to confirm your account and reach you."
              control={
                <Input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="username"
                  inputMode="email"
                  autoFocus
                  required
                  maxLength={254}
                  spellCheck={false}
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  disabled={submitting || !isSupabaseConfigured}
                />
              }
            />
            <Field
              id="password"
              label="Password"
              description="At least 8 characters. A long, unique password works best."
              control={
                <Input
                  id="password"
                  name="password"
                  type="password"
                  autoComplete="new-password"
                  required
                  minLength={8}
                  maxLength={200}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  disabled={submitting || !isSupabaseConfigured}
                />
              }
            />
            <Field
              id="confirm-password"
              label="Confirm password"

              control={
                <Input
                  id="confirm-password"
                  name="confirm-password"
                  type="password"
                  autoComplete="new-password"
                  required
                  minLength={8}
                  maxLength={200}
                  value={confirmPassword}
                  onChange={(event) => setConfirmPassword(event.target.value)}
                  disabled={submitting || !isSupabaseConfigured}
                />
              }
            />
            {error ? (
              <Alert variant="destructive" title="Sign-up failed">
                {error}
              </Alert>
            ) : null}
          </Stack>
        </CardContent>
        <CardFooter className="flex-col items-stretch gap-4">
          <Button
            type="submit"
            loading={submitting}
            disabled={!isSupabaseConfigured || awaitingEmail}
            className="h-12 w-full rounded-xl font-semibold"
            iconLabel={awaitingEmail ? "Check your inbox" : "Create free account"}
          >
            {awaitingEmail ? "Check your inbox" : "Create free account"}
          </Button>
          <p className="text-center text-xs text-muted-foreground">
            Orovi is free. Optional US$7 support is not required, and signing up does not authorize
            a payment.
          </p>
          <Link href="/login" className="text-center text-sm text-muted-foreground hover:underline">
            Already have an account? <span className="font-medium text-primary">Sign in</span>
          </Link>
        </CardFooter>
      </Form>
    </Card>
  );
}

function formatSignUpError(err: unknown): string {
  if (err instanceof SupabaseAuthError) {
    const status = err.status;
    const code = err.code;

    if (code === "email_exists" || code === "user_already_exists") {
      return "An account with that email already exists. Try signing in instead.";
    }
    if (code === "password_too_short" || code === "weak_password") {
      return "Choose a stronger password — at least 8 characters.";
    }
    if (code === "validation_failed" || code === "email_address_invalid") {
      return "That email looks malformed. Please double-check and try again.";
    }
    if (code === "over_email_send_rate_limit" || status === 429) {
      return "Too many attempts. Wait a minute and try again.";
    }
    if (code === "supabase_not_configured") {
      return "Account creation is temporarily unavailable. Please try again later.";
    }
    if (status === 0) {
      return "Orovi cannot reach the auth provider right now. Is your network connection healthy?";
    }
  }
  if (err instanceof Error) {
    return err.message;
  }
  return "Sign up failed. Reach out if this keeps happening.";
}
