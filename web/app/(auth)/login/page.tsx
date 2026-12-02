"use client";

import { AuthSocialButtons } from "@/components/auth-social-buttons";
import Link from "next/link";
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
import { loginDestination } from "@/lib/auth/login-destination";
import { signInToFeedbackLab } from "@/lib/feedback-lab/sign-in";

/**
 * Sign-in page — Orovi Auth, then hub device exchange for the workspace.
 * The feedback lab validates the Orovi account directly without a hub device.
 *
 * Submits email + password through the two-step Supabase →
 * /auth/device-register handshake so the browser receives a
 * hub-issued device token for the rest of Orovi.
 *
 * If a cached principal restored on mount, we redirect to the
 * dashboard from a ``useEffect`` (NOT during render) so React's
 * rendering rules are not violated and SSR + hydration stay clean.
 */
export default function LoginPage() {
  const router = useRouter();
  const { signIn, principal, ready } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Redirect away when the AuthProvider already validated a stored
  // session. Driven from useEffect (NOT during render) so React's
  // rendering rules are not violated. We DO NOT paint the form
  // before the redirect fires — gating on `ready` first stops a
  // logged-in user from seeing a single frame of password + button.
  useEffect(() => {
    if (ready && principal) {
      router.replace(loginDestination(window.location.search));
    }
  }, [ready, principal, router]);

  if (!ready) {
    return <PageLoading label="Restoring your session…" />;
  }

  if (principal) {
    return <PageLoading label="Opening your workspace…" />;
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const cleanedEmail = email.trim().toLowerCase();
    if (!cleanedEmail || !password) {
      setError("Please enter your email and password.");
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      if (loginDestination(window.location.search) === "/feedback-lab") {
        await signInToFeedbackLab(cleanedEmail, password);
        window.location.assign("/feedback-lab");
        return;
      }
      await signIn(cleanedEmail, password);
      router.push(loginDestination(window.location.search));
    } catch (err) {
      setError(formatSignInError(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Card className="rounded-3xl border-border/60">
      <CardHeader>
        <CardTitle>Sign in</CardTitle>
        <CardDescription>
          Sign in with the email and password you used to create your {site.name} account.
        </CardDescription>
      </CardHeader>
      <Form onSubmit={handleSubmit} busy={submitting}>
        <CardContent>
          <Stack gap="md">
            <AuthSocialButtons />
            <p className="text-center text-sm text-muted-foreground">Or sign in with email</p>
            {!isSupabaseConfigured ? (
              <Alert variant="info" title="Sign in is temporarily unavailable">
                Please try again later. Your account details are safe to keep using when the service
                is back.
              </Alert>
            ) : null}
            <Field
              id="email"
              label="Email"
              description="The address you used when your Orovi account was created."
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
              description="Use the password for your Orovi account."
              control={
                <Input
                  id="password"
                  name="password"
                  type="password"
                  autoComplete="current-password"
                  required
                  minLength={1}
                  maxLength={200}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  disabled={submitting || !isSupabaseConfigured}
                />
              }
            />
            {error ? (
              <Alert variant="destructive" title="Sign-in failed">
                {error}
              </Alert>
            ) : null}
          </Stack>
        </CardContent>
        <CardFooter>
          <Link
            href="/signup"
            className="min-w-0 flex-1 truncate text-sm text-muted-foreground underline-offset-4 hover:underline"
          >
            New to {site.name}? <span className="font-medium text-primary">Create an account</span>
          </Link>
          <Button
            type="submit"
            loading={submitting}
            disabled={!isSupabaseConfigured}
            iconLabel="Sign in"
          >
            Sign in
          </Button>
        </CardFooter>
      </Form>
    </Card>
  );
}

function formatSignInError(err: unknown): string {
  if (err instanceof SupabaseAuthError) {
    const status = err.status;
    const code = err.code;
    // typed via instanceof — narrowed fields below are safe

    if (code === "email_not_confirmed") {
      return "Please confirm your email — check your inbox for the welcome link Orovi sent.";
    }
    if (code === "over_email_send_rate_limit" || status === 429) {
      return "Too many attempts. Wait a minute and try again.";
    }
    if (code === "user_banned") {
      return "This account has been suspended. Please contact support.";
    }
    if (code === "validation_failed" || code === "email_address_invalid") {
      return "That email looks malformed. Please double-check and try again.";
    }
    if (code === "supabase_not_configured") {
      return "Sign in is temporarily unavailable. Please try again later.";
    }
    if (status === 400 || code === "invalid_grant" || code === "invalid_credentials") {
      return "Invalid email or password.";
    }
    if (status === 0) {
      return "Orovi cannot reach the auth provider right now. Is your network connection healthy?";
    }
  }
  if (err instanceof Error) {
    return err.message;
  }
  return "Sign in failed. Reach out if this keeps happening.";
}
