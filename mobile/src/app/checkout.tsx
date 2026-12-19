// Checkout: who served you, what they did, suggested tip %, pick a tip, stars review (web app #/checkout).
import { router, useLocalSearchParams } from "expo-router";
import React, { useEffect, useState } from "react";
import { ActivityIndicator, Pressable, Text, View } from "react-native";
import { LoginCard } from "@/components/LoginCard";
import { Button, Card, Chip, Chips, Field, H2, Icon, Muted, Row, Screen } from "@/components/ui";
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
  if (err && !t) return <Screen title="Check out" back><Card><Text style={{ color: C.danger }}>{err}</Text></Card></Screen>;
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
          <View style={{ width: 72, height: 72, borderRadius: 36, backgroundColor: C.free, alignItems: "center", justifyContent: "center" }}>
            <Icon name="check" size={38} color="#fff" />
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

  const why = team ? t.reasons.slice(1) : t.reasons;
  const tipBox = (key: string, label: string, sub: string, on: boolean, press: () => void, suggested = false) => (
    <Pressable key={key} accessibilityRole="button" accessibilityState={{ selected: on }} onPress={press}
      style={{ width: "31%", flexGrow: 1, minHeight: 70, borderRadius: 18, borderWidth: 2, alignItems: "center", justifyContent: "center", borderColor: on ? C.copper : "transparent", backgroundColor: on ? C.tint : C.soft }}>
      {suggested ? <Text style={{ position: "absolute", top: -11, fontSize: 11, fontWeight: "700", color: "#fff", backgroundColor: C.copper, borderRadius: 10, overflow: "hidden", paddingHorizontal: 8, paddingVertical: 2 }}>Suggested</Text> : null}
      <Text style={{ fontSize: 19, fontWeight: "700", color: on ? C.copper : C.ink }}>{label}</Text>
      {sub ? <Text style={{ fontSize: 13, color: C.muted }}>{sub}</Text> : null}
    </Pressable>
  );

  return (
    <Screen title="Check out" subtitle={tableName} back footer={(
      <>
        {err ? <Text style={{ color: C.danger, fontSize: 14 }}>{err}</Text> : null}
        <Button title="Send tip and review" testID="send-tip" busy={busy} onPress={send} />
      </>
    )}>
      <Card>
        {t.served ? (
          <>
            <Row style={{ justifyContent: "flex-start", gap: 14 }}>
              <View style={{ width: 50, height: 50, borderRadius: 25, backgroundColor: C.copper, alignItems: "center", justifyContent: "center" }}>
                <Text style={{ color: "#fff", fontWeight: "800", fontSize: 21 }}>{names[0]?.[0] || "?"}</Text>
              </View>
              <View>
                <Muted>Served by</Muted>
                <Text testID="served-by" style={{ fontSize: 18, fontWeight: "700", color: C.ink }}>{names.join(" & ")}</Text>
              </View>
            </Row>
            <Chips>
              {t.duties.map((d) => (
                <View key={d.n} style={{ backgroundColor: C.goodBg, borderRadius: 16, paddingHorizontal: 12, paddingVertical: 6 }}>
                  <Text style={{ fontSize: 14, fontWeight: "600", color: C.good }}>{d.words}{d.count > 1 ? ` ×${d.count}` : ""}</Text>
                </View>
              ))}
            </Chips>
          </>
        ) : <Text style={{ fontSize: 16, lineHeight: 22, color: C.ink }}>No duties were logged for your table, so the suggestion is the standard tip. It goes to the team.</Text>}
        {!t.session.ended_at ? <Muted style={{ fontSize: 13 }}>Checking out also releases your table and gives you your seat points.</Muted> : null}
      </Card>

      <Card>
        <Field label="Bill (NT$)" value={bill} onChangeText={setBill} keyboardType="numeric" placeholder="Amount on your receipt" testID="bill" />
        <H2>Suggested tip: {t.suggested_pct}%</H2>
        <Muted style={{ fontSize: 13 }}>{why.length ? why.join(" · ") : team ? "Standard tip for the team." : "Standard service."}</Muted>
        <View style={{ flexDirection: "row", gap: 10, flexWrap: "wrap", marginTop: 6 }}>
          {t.options.map((p) => tipBox(String(p), `${p}%`, amount(p) != null ? `NT$${amount(p)}` : "", custom == null && pct === p, () => { setCustom(null); setPct(p); }, p === t.suggested_pct))}
          {tipBox("other", "Other", "NT$", custom != null, () => setCustom(custom ?? ""))}
          {tipBox("none", "No tip", "", custom == null && pct === 0, () => { setCustom(null); setPct(0); })}
          {t.options.length === 3 ? <View style={{ width: "31%", flexGrow: 1 }} /> : null}
        </View>
        {custom != null ? <Field label="Tip amount (NT$)" value={custom} onChangeText={setCustom} keyboardType="numeric" /> : null}
        <Muted style={{ fontSize: 13 }}>Tipping is always optional. All of it goes to {team ? "the team" : names.length > 1 ? "your servers" : names[0]}.</Muted>
      </Card>

      <Card>
        <H2 first>How was the service?</H2>
        <View style={{ flexDirection: "row", justifyContent: "space-between", maxWidth: 300 }}>
          {[1, 2, 3, 4, 5].map((n) => (
            <Pressable key={n} testID={`star-${n}`} accessibilityRole="button" accessibilityLabel={`${n} star${n > 1 ? "s" : ""}`} onPress={() => setStars(n)}
              style={{ width: 48, height: 48, alignItems: "center", justifyContent: "center" }}>
              <Icon name="star" size={40} color={n <= stars ? "#e09a12" : "#cfc3b8"} fill={n <= stars ? "#e09a12" : "none"} />
            </Pressable>
          ))}
        </View>
        <Chips>
          {t.tags.map((g) => (
            <Chip key={g} label={g} on={tags.includes(g)}
              onPress={() => setTags(tags.includes(g) ? tags.filter((x) => x !== g) : [...tags, g])} />
          ))}
        </Chips>
        <Field label="Comment (optional)" value={comment} onChangeText={setComment} maxLength={200}
          placeholder={`Anything you'd like to tell ${names[0] || "the staff"}`} />
      </Card>
    </Screen>
  );
}
