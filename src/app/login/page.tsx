"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Receipt } from "lucide-react";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, Input, Label } from "@/components/ui/form";
import { StatusMessage } from "@/components/status-message";

type AuthMode = "login" | "signup";

function LoginForm() {
  const [mode, setMode] = useState<AuthMode>("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();
  const searchParams = useSearchParams();
  const visibleError = error || searchParams.get("error");

  async function submit() {
    setIsLoading(true);
    setError(null);
    setMessage(null);
    const supabase = createSupabaseBrowserClient();

    const result =
      mode === "login"
        ? await supabase.auth.signInWithPassword({ email, password })
        : await supabase.auth.signUp({ email, password });

    setIsLoading(false);

    if (result.error) {
      setError(result.error.message);
      return;
    }

    if (mode === "signup" && !result.data.session) {
      setMessage("Check your email to confirm your account, then log in.");
      return;
    }

    router.push(searchParams.get("next") || "/dashboard");
    router.refresh();
  }

  async function continueWithGoogle() {
    setIsLoading(true);
    setError(null);
    setMessage(null);

    const supabase = createSupabaseBrowserClient();
    const next = searchParams.get("next") || "/dashboard";
    const redirectTo = `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}`;
    const { error: oauthError } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo
      }
    });

    if (oauthError) {
      setIsLoading(false);
      setError(oauthError.message);
    }
  }

  return (
    <div className="flex min-h-[calc(100vh-3rem)] items-center justify-center py-8">
      <Card className="w-full max-w-md">
        <CardHeader>
          <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-md bg-teal-700 text-white">
            <Receipt size={22} aria-hidden="true" />
          </div>
          <CardTitle className="text-2xl">ReceiptBuddy</CardTitle>
          <p className="text-sm text-muted-foreground">
            Track expenses manually or from receipt images.
          </p>
        </CardHeader>
        <CardContent>
          <form
            className="grid gap-4"
            onSubmit={(event) => {
              event.preventDefault();
              submit();
            }}
          >
            {visibleError ? <StatusMessage type="error">{visibleError}</StatusMessage> : null}
            {message ? <StatusMessage type="success">{message}</StatusMessage> : null}

            <Button
              type="button"
              variant="secondary"
              onClick={continueWithGoogle}
              disabled={isLoading}
              className="w-full"
            >
              Continue with Google
            </Button>

            <div className="flex items-center gap-3 text-xs uppercase tracking-wide text-muted-foreground">
              <span className="h-px flex-1 bg-border" />
              Email
              <span className="h-px flex-1 bg-border" />
            </div>

            <Field>
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                required
              />
            </Field>
            <Field>
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                minLength={6}
                required
              />
            </Field>

            <Button type="submit" disabled={isLoading}>
              {isLoading ? "Working..." : mode === "login" ? "Log in" : "Create account"}
            </Button>
            <Button
              type="button"
              variant="ghost"
              onClick={() => {
                setMode(mode === "login" ? "signup" : "login");
                setError(null);
                setMessage(null);
              }}
            >
              {mode === "login" ? "Need an account? Sign up" : "Have an account? Log in"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[calc(100vh-3rem)] items-center justify-center py-8">
          <div className="h-96 w-full max-w-md animate-pulse rounded-lg bg-white" />
        </div>
      }
    >
      <LoginForm />
    </Suspense>
  );
}
