import React, { useState } from "react";
import { Switch, Text, View } from "react-native";
import { Button, Card, Field, H2, Muted, Row, Screen } from "@/components/ui";
import { LiveBackend, normalizeUrl } from "@/lib/api";
import { defaultServerUrl, useStore } from "@/lib/store";
import { C } from "@/lib/theme";

export default function Settings() {
  const { serverUrl, setServerUrl, forceDemo, setForceDemo, mode, showToast } = useStore();
  const [url, setUrl] = useState(serverUrl);
  const [result, setResult] = useState<string>("");
  const [busy, setBusy] = useState(false);

  const save = async () => {
    setBusy(true);
    const u = normalizeUrl(url);
    const ok = await new LiveBackend(u, null).health();
    setResult(ok ? `Connected to ${u}` : `No answer from ${u}. The app will use demo data until it answers.`);
    await setServerUrl(u);
    setUrl(u);
    showToast(ok ? "Server saved" : "Saved, but the server didn't answer");
    setBusy(false);
  };

  return (
    <Screen title="Settings" subtitle={`Now: ${mode === "live" ? "live data" : mode === "demo" ? "demo data" : "connecting"}`} back>
      <Card>
        <H2 first>Server</H2>
        <Muted>The laptop running the SeatSaver server, e.g. http://192.168.1.20:8000 (same Wi-Fi), or the café's https address.</Muted>
        <Field label="Server URL" value={url} onChangeText={setUrl} autoCapitalize="none" autoCorrect={false}
          keyboardType="url" placeholder="http://192.168.1.20:8000" testID="server-url" />
        {result ? <Text style={{ color: result.startsWith("Connected") ? C.free : C.danger }}>{result}</Text> : null}
        <Button title="Save and test" onPress={save} busy={busy} />
        <Button title="Use default address" kind="ghost" onPress={() => setUrl(defaultServerUrl())} />
      </Card>
      <Card>
        <Row>
          <View style={{ flex: 1 }}>
            <H2 first>Demo mode</H2>
            <Muted>Show bundled sample data instead of the live café. Every screen is labelled "Demo data".</Muted>
          </View>
          <Switch value={forceDemo} onValueChange={setForceDemo} trackColor={{ true: C.copper, false: C.line }} />
        </Row>
      </Card>
      <Card>
        <H2 first>About</H2>
        <Muted>SeatSaver · Fair seats for everyone. CSC9017 IoT Applications and Practice, NTNU, Team 03.</Muted>
        <Muted>Privacy: the camera keeps anonymous IDs on the board; only table states, counts and times are stored.</Muted>
      </Card>
    </Screen>
  );
}
