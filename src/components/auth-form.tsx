"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  sendEmailVerification,
  sendPasswordResetEmail,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  type User,
} from "firebase/auth";
import { clientAuth, clientConfigured } from "@/lib/firebase/client";
import { Brand } from "./marketing";
import { Button } from "./ui/button";
const schema = z.object({ email: z.email(), password: z.string() });
export function AuthForm({ mode }: { mode: string }) {
  const router = useRouter();
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<z.infer<typeof schema>>({ resolver: zodResolver(schema) });
  async function session(user: User) {
    const response = await fetch("/api/v1/session", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ idToken: await user.getIdToken(true) }),
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error.message);
    router.push("/dashboard");
    router.refresh();
  }
  async function submit(data: z.infer<typeof schema>) {
    setBusy(true);
    setMessage("");
    try {
      const auth = clientAuth();
      if (mode === "forgot-password") {
        await sendPasswordResetEmail(auth, data.email);
        setMessage(
          "If the account exists, a password reset email has been sent.",
        );
      } else if (mode === "register") {
        if (data.password.length < 12)
          throw new Error("Use at least 12 characters for your password.");
        const credential = await createUserWithEmailAndPassword(
          auth,
          data.email,
          data.password,
        );
        await sendEmailVerification(credential.user);
        await signOut(auth);
        setMessage("Check your inbox to verify your email, then sign in.");
      } else {
        const credential = await signInWithEmailAndPassword(
          auth,
          data.email,
          data.password,
        );
        await session(credential.user);
      }
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Unable to sign in.");
    } finally {
      setBusy(false);
    }
  }
  async function google() {
    setBusy(true);
    try {
      const user = await signInWithPopup(
        clientAuth(),
        new GoogleAuthProvider(),
      );
      await session(user.user);
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Google sign-in failed.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <main className="auth-page">
      <section className="auth-story">
        <Brand />
        <div>
          <span className="eyebrow" style={{ color: "#94d7b0" }}>
            Find your next opportunity
          </span>
          <h1>
            Good research.
            <br />
            Better connections.
          </h1>
          <p>
            Build a pipeline of local businesses you understand, with evidence
            to make every conversation more useful.
          </p>
        </div>
        <small>Business discovery, with a clearer purpose.</small>
      </section>
      <section className="auth-form">
        <div style={{ marginBottom: 35 }}>
          <Brand />
        </div>
        <h1>
          {mode === "register"
            ? "Create your account"
            : mode === "forgot-password"
              ? "Reset your password"
              : "Welcome back."}
        </h1>
        <p>
          {mode === "register"
            ? "Start your free workspace. No payment required."
            : "Your next opportunity is waiting."}
        </p>
        {!clientConfigured && (
          <div className="notice" style={{ marginTop: 22 }}>
            Authentication needs Firebase configuration. See README.md before
            signing in.
          </div>
        )}
        {message && (
          <div role="status" className="notice" style={{ marginTop: 22 }}>
            {message}
          </div>
        )}
        <form onSubmit={handleSubmit(submit)}>
          <label>
            Email address
            <input
              type="email"
              autoComplete="email"
              {...register("email")}
              required
            />
          </label>
          {errors.email && <p>Enter a valid email address.</p>}
          {mode !== "forgot-password" && (
            <label>
              Password
              <input
                type="password"
                autoComplete={
                  mode === "register" ? "new-password" : "current-password"
                }
                {...register("password")}
                minLength={mode === "register" ? 12 : 1}
                required
              />
            </label>
          )}
          {mode === "forgot-password" && (
            <input type="hidden" value="" {...register("password")} />
          )}
          <Button disabled={!clientConfigured || busy}>
            {busy
              ? "Please wait…"
              : mode === "register"
                ? "Create free account"
                : mode === "forgot-password"
                  ? "Send reset email"
                  : "Sign in"}
          </Button>
        </form>
        {mode !== "forgot-password" && (
          <Button
            variant="outline"
            disabled={!clientConfigured || busy}
            onClick={google}
          >
            Continue with Google
          </Button>
        )}
        <div className="auth-links">
          <Link href={mode === "register" ? "/login" : "/register"}>
            {mode === "register"
              ? "Already have an account?"
              : "Create an account"}
          </Link>
          <Link href="/forgot-password">Forgot password?</Link>
        </div>
        <p style={{ fontSize: 11, marginTop: 30 }}>
          By continuing, review our{" "}
          <Link className="text-link" href="/terms">
            terms
          </Link>{" "}
          and{" "}
          <Link className="text-link" href="/privacy">
            privacy policy
          </Link>
          .
        </p>
      </section>
    </main>
  );
}
