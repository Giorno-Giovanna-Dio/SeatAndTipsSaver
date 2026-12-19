// Checkout: who served you, what they did, suggested tip %, pick a tip, stars review (web app #/checkout).
import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import React, { useEffect, useState } from "react";
import { ActivityIndicator, Pressable, Text, View } from "react-native";
import { LoginCard } from "@/components/LoginCard";
import { Button, Card, Chip, Field, H2, Muted, Row, Screen } from "@/components/ui";
import { useStore } from "@/lib/store";
import { C } from "@/lib/theme";
import type { CheckoutBody, CheckoutResult, TipInfo } from "@/lib/types";

export default function Checkout() {
  const { session } = useLocalSearchParams<{ session: string }>();
  const id = Number(session);
  const { token, backend, tables, refresh } = useStore();
  const [t, setT] = useState<TipInfo | null>(null);
  const [err, setErr] = useState("");
  const [bill, setBill] = useState("");
  const [pct, setPct] = useState<number | null>(null);
  const [custom, setCustom] = useState<string | null>(null);
  const [stars, setStars] = useState(0);
  const [tags, setTags] = useState<string[]>([]);
  const [comment, setComment] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<CheckoutResult | null>(null);

  useEffect(() => {
    if (!token || !id) return;
    backend.tip(id).then((r) => {
      setT(r);
      setPct(r.suggested_pct);
      if (r.bill_hint_twd) setBill(String(r.bill_hint_twd));
    }).catch((e) => setErr(e?.message || "Couldn't load checkout."));
  }, [token, id, backend]);

  if (!token) return <Screen title="Check out" back><LoginCard /></Screen>;
  if (err) return <Screen title="Check out" back><Card><Text style={{ color: C.danger }}>{err}</Text></Card></Screen>;
  if (!t) return <Screen title="Check out" back><ActivityIndicator color={C.copper} /></Screen>;
  if (t.checked_out && !done) {
    return <Screen title="Check out" back><Card><Text>You've already checked out this visit. Thank you!</Text></Card></Screen>;
  }

  const names = t.served_by.map((x) => x.name);
  const team = !t.served;
  const billN = Number(bill) || 0;
  const amount = (p: number) => (billN ? Math.round((billN * p) / 100) : null);
  const tableName = tables.find((x) => x.id === t.table_id)?.name || t.table_id;

  if (done) {
    const c = done.checkout;
    return (
      <Screen title="Thank you!" subtitle={tableName}>
        <Card style={{ alignItems: "center", paddingVertical: 28 }}>
          <View style={{ width: 64, height: 64, borderRadius: 32, backgroundColor: C.free, alignItems: "center", justifyContent: "center" }}>
            <Ionicons name="checkmark" size={38} color="#fff" />
          </View>
          {c.tip_twd ? (
            <Text testID="thanks" style={{ fontSize: 17, color: C.ink, textAlign: "center" }}>
              {names.length ? `${names.join(" & ")} ${names.length > 1 ? "get" : "gets"}` : "The team gets"} your tip of{" "}
              <Text style={{ fontWeight: "800" }}>NT${c.tip_twd}</Text>{c.tip_pct != null ? ` (${c.tip_pct}%)` : ""}.
            </Text>
          ) : <Text testID="thanks" style={{ fontSize: 17, color: C.ink }}>Your review was sent.</Text>}
          {done.left ? <Muted>Table released · +{done.left.total} seat points</Muted> : null}
          <Muted>Your review helps the café suggest fairer tips.</Muted>
        </Card>
        <Button title="See my seat points" onPress={() => router.navigate("/points")} />
      </Screen>
    );
  }

  const send = async () => {
    setErr("");
    const body: CheckoutBody = { stars: stars || null, tags, comment };
    if (billN) body.bill_twd = billN;
    if (custom != null) {
      if (custom === "" || isNaN(Number(custom))) return setErr("Enter the tip amount, or pick an option.");
      body.tip_twd = Math.round(Number(custom));
    } else if (pct && pct > 0) {
      if (!billN) return setErr("Enter the bill so we can work out the tip, or tip an amount with Other.");
      body.tip_pct = pct;
    } else body.tip_twd = 0;
    setBusy(true);
    try {
      setDone(await backend.checkout(t.session.id, body));
      await refresh();
    } catch (e: any) {
      setErr(e?.message || "Couldn't send.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen title="Check out" subtitle={tableName} back>
      <Card>
        {t.served ? (
          <>
            <Row style={{ justifyContent: "flex-start" }}>
              <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: "#F4A340", alignItems: "center", justifyContent: "center" }}>
                <Text style={{ color: "#fff", fontWeight: "900", fontSize: 17 }}>{names[0]?.[0] || "?"}</Text>
              </View>
              <View>
                <Muted>Served by</Muted>
                <Text testID="served-by" style={{ fontSize: 18, fontWeight: "800", color: C.copper }}>{names.join(" & ")}</Text>
              </View>
            </Row>
            <View style={{ gap: 6 }}>
              {t.duties.map((d) => (
                <Row key={d.n} style={{ justifyContent: "flex-start" }}>
                  <Ionicons name="checkmark-circle" size={18} color={C.free} />
                  <Text style={{ fontSize: 15, color: C.ink }}>{d.words}{d.count > 1 ? `  ×${d.count}` : ""}</Text>
                </Row>
              ))}
            </View>
            <Muted>Confirmed by the café camera (orange shirt at your table ≥10 s, within ±3 min of the log).</Muted>
          </>
        ) : <Text style={{ fontSize: 15, color: C.ink }}>No duties were logged for your table, so the suggestion is the standard tip. It goes to the team.</Text>}
        {!t.session.ended_at ? <Muted>Checking out also releases your table and gives you your seat points.</Muted> : null}
      </Card>

      <Card>
        <Field label="Bill (NT$)" value={bill} onChangeText={setBill} keyboardType="numeric" placeholder="Amount on your receipt" testID="bill" />
        <Text style={{ fontSize: 22, fontWeight: "800", color: C.ink, marginTop: 4 }}>Suggested tip: {t.suggested_pct}%</Text>
        <Muted>
          {(team ? t.reasons.slice(1) : t.reasons).length
            ? ["Base 10%", ...(team ? t.reasons.slice(1) : t.reasons)].join(" · ")
            : team ? "Standard tip for the team." : "Base 10% · standard service."}
        </Muted>
        <View style={{ flexDirection: "row", gap: 8, flexWrap: "wrap" }}>
          {t.options.map((p) => (
            <Chip key={p} label={`${p}%`} on={custom == null && pct === p}
              sub={amount(p) != null ? `NT$${amount(p)}` : p === t.suggested_pct ? "suggested" : " "}
              onPress={() => { setCustom(null); setPct(p); }} />
          ))}
          <Chip label="Other" sub="NT$" on={custom != null} onPress={() => setCustom(custom ?? "")} />
          <Chip label="No tip" sub=" " on={custom == null && pct === 0} onPress={() => { setCustom(null); setPct(0); }} />
        </View>
        {custom != null ? <Field label="Tip amount (NT$)" value={custom} onChangeText={setCustom} keyboardType="numeric" /> : null}
        <Muted>Tipping is always optional. All of it goes to {team ? "the team" : names.length > 1 ? "your servers" : names[0]}.</Muted>
      </Card>

      <Card>
        <H2>How was the service?</H2>
        <View style={{ flexDirection: "row", gap: 6 }}>
          {[1, 2, 3, 4, 5].map((n) => (
            <Pressable key={n} testID={`star-${n}`} accessibilityLabel={`${n} star${n > 1 ? "s" : ""}`} onPress={() => setStars(n)} hitSlop={4}>
              <Ionicons name={n <= stars ? "star" : "star-outline"} size={36} color={n <= stars ? "#E0A126" : "#CBBBAE"} />
            </Pressable>
          ))}
        </View>
        <View style={{ flexDirection: "row", gap: 8, flexWrap: "wrap" }}>
          {t.tags.map((g) => (
            <Chip key={g} label={g} on={tags.includes(g)}
              onPress={() => setTags(tags.includes(g) ? tags.filter((x) => x !== g) : [...tags, g])} />
          ))}
        </View>
        <Field label="Comment (optional)" value={comment} onChangeText={setComment} maxLength={200}
          placeholder={`Anything you'd like to tell ${names[0] || "the staff"}`} />
      </Card>

      {err ? <Text style={{ color: C.danger }}>{err}</Text> : null}
      <Button title="Send tip and review" testID="send-tip" busy={busy} onPress={send} />
    </Screen>
  );
}
