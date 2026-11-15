import React, { useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  createUserWithEmailAndPassword,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
} from "firebase/auth";
import { auth, baseUrl } from "../lib/api";
import { useWorkspace } from "./workspace";
import { Button, Field, Loading, s } from "./ui";
export function Feedback() {
  const w = useWorkspace();
  return (
    <>
      {w.error ? (
        <View accessibilityRole="alert" style={[s.notice, s.error]}>
          <Text style={s.body}>{w.error}</Text>
        </View>
      ) : null}
      {w.notice ? (
        <View accessibilityLiveRegion="polite" style={s.notice}>
          <Text style={s.body}>{w.notice}</Text>
        </View>
      ) : null}
    </>
  );
}
export function Gate({ children }: { children: React.ReactNode }) {
  const w = useWorkspace();
  const [mode, setMode] = useState<"login" | "register" | "reset">("login"),
    [email, setEmail] = useState(""),
    [password, setPassword] = useState("");
  if (w.authReady && w.user?.emailVerified && w.ready) return children;
  async function authenticate() {
    if (mode === "reset") {
      await sendPasswordResetEmail(auth, email.trim());
      w.setNotice(
        "If an account exists, password reset instructions will arrive by email. Check your spam folder too.",
      );
      return;
    }
    if (mode === "register") {
      const c = await createUserWithEmailAndPassword(
        auth,
        email.trim(),
        password,
      );
      await sendEmailVerification(c.user);
      w.setNotice("Check your inbox and verify your email.");
      return;
    }
    await signInWithEmailAndPassword(auth, email.trim(), password);
  }
  return (
    <SafeAreaView style={s.page}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={s.content}
        >
          <Text style={[s.eyebrow, { marginTop: 30 }]}>BUSINESS FINDER</Text>
          <Text style={s.title}>
            Good businesses.{"\n"}
            <Text style={s.accent}>Great possibilities.</Text>
          </Text>
          <Text style={s.body}>
            Your next connection starts with a little local knowledge.
          </Text>
          <Feedback />
          {!w.authReady ? (
            <Loading label="Opening your workspace…" />
          ) : !baseUrl ? (
            <View style={s.card}>
              <Text style={s.h2}>Connect your backend</Text>
              <Text style={s.body}>
                Set EXPO_PUBLIC_API_BASE_URL in .env.local, then restart Expo.
                Use your computer’s network address for phone testing.
              </Text>
            </View>
          ) : w.user ? (
            !w.user.emailVerified ? (
              <View style={s.card}>
                <Text style={s.h2}>Verify your email</Text>
                <Text style={s.body}>
                  Open the verification email sent to {w.user.email}, then sign
                  in again.
                </Text>
                <Button
                  title="Resend verification"
                  disabled={w.busy}
                  onPress={() =>
                    void w.action(async () => {
                      await sendEmailVerification(w.user!);
                      w.setNotice("Verification email sent.");
                    })
                  }
                />
                <Button
                  title="Return to sign in"
                  quiet
                  onPress={() => void w.action(() => signOut(auth))}
                />
              </View>
            ) : (
              <View style={s.card}>
                <Text style={s.h2}>Connect to your workspace</Text>
                <Text style={s.body}>
                  Keep the backend running and your phone on the same Wi-Fi as
                  your computer.
                </Text>
                <Button
                  title={w.busy ? "Connecting…" : "Retry connection"}
                  disabled={w.busy}
                  onPress={() => void w.action(w.connect)}
                />
                <Button
                  quiet
                  title="Sign out"
                  onPress={() => void w.action(() => signOut(auth))}
                />
              </View>
            )
          ) : (
            <View style={s.card}>
              <Text style={s.h2}>
                {mode === "login"
                  ? "Welcome back"
                  : mode === "register"
                    ? "Create your account"
                    : "Reset your password"}
              </Text>
              <Field
                label="Email"
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
                autoComplete="email"
              />
              {mode !== "reset" && (
                <Field
                  label="Password"
                  value={password}
                  onChangeText={setPassword}
                  secureTextEntry
                  autoCapitalize="none"
                  autoComplete={
                    mode === "register" ? "new-password" : "current-password"
                  }
                />
              )}
              <Button
                title={
                  w.busy
                    ? "Please wait…"
                    : mode === "login"
                      ? "Sign in"
                      : mode === "register"
                        ? "Create account"
                        : "Send reset email"
                }
                disabled={
                  w.busy || !email.trim() || (mode !== "reset" && !password)
                }
                onPress={() => void w.action(authenticate)}
              />
              <Button
                quiet
                title={
                  mode === "login" ? "Create an account" : "Back to sign in"
                }
                onPress={() => setMode(mode === "login" ? "register" : "login")}
              />
              {mode === "login" && (
                <Button
                  quiet
                  title="Forgot password?"
                  onPress={() => setMode("reset")}
                />
              )}
              <Text style={s.small}>
                Use email and password in Expo Go. If you previously used
                Google, choose Forgot password to set a password for the same
                account.
              </Text>
            </View>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
