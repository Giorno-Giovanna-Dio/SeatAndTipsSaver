import React, { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { useStore } from "@/lib/store";
import { C } from "@/lib/theme";
import { Button, Card, DemoLogin, Field, H2, Muted } from "./ui";

// Customer account: email + password, same as the web app (POST /api/auth/login or /api/auth/signup).
export function LoginCard({ onDone }: { onDone?: () => void }) {
  const { signIn, showToast, mode } = useStore();
  const [signup, setSignup] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    setMsg("");
    if (!email.trim() || !password) return setMsg("Enter your email and password.");
    setBusy(true);
    try {
      const n = await signIn(email.trim(), password, signup, name);
      showToast(signup ? `Account created. Welcome, ${n}` : `Welcome back, ${n}`);
      onDone?.();
    } catch (e: any) {
      setMsg(e?.message || "Couldn't log in.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={{ gap: 12 }}>
    <DemoLogin role="guest" names={["Email", "Password"]} onDone={onDone} />
    <Card>
      <H2 first>{signup ? "Create an account" : "Log in"}</H2>
      {mode === "demo" ? <Muted>Demo mode: any email and password works.</Muted> : null}
      {signup ? <Field label="Your name" value={name} onChangeText={setName} placeholder="e.g. Amy" maxLength={30} testID="name" /> : null}
      <Field label="Email" value={email} onChangeText={setEmail} placeholder="you@example.com" autoCapitalize="none"
        keyboardType="email-address" autoComplete="email" testID="email" />
      <Field label="Password" value={password} onChangeText={setPassword} secureTextEntry
        placeholder={signup ? "At least 6 characters" : ""} onSubmitEditing={submit} testID="password" />
      {msg ? <Text style={{ color: C.danger, fontSize: 14 }}>{msg}</Text> : null}
      <Button title={signup ? "Create account" : "Log in"} kind="secondary" onPress={submit} busy={busy} testID="login-submit" />
      <Pressable onPress={() => { setSignup(!signup); setMsg(""); }} style={{ alignSelf: "center", minHeight: 44, justifyContent: "center" }}>
        <Text style={{ color: C.copper, fontWeight: "700" }}>
          {signup ? "Have an account? Log in" : "New here? Create an account"}
        </Text>
      </Pressable>
    </Card>
    </View>
  );
}
