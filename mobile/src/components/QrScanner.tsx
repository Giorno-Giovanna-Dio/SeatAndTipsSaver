import { CameraView, useCameraPermissions } from "expo-camera";
import React, { useRef } from "react";
import { Modal, Pressable, StyleSheet, Text, View } from "react-native";
import { C } from "@/lib/theme";
import { Button } from "./ui";

// Table QR cards hold "<server>/checkin?table=T1" (scripts/make_qr.py). Also accept seatsaver://table/T1 or "T1".
export function tableFromCode(raw: string): string | null {
  const s = raw.trim();
  const q = s.match(/[?&#]table=([A-Za-z0-9_-]+)/);
  if (q) return q[1].toUpperCase();
  const deep = s.match(/table\/([A-Za-z0-9_-]+)/);
  if (deep) return deep[1].toUpperCase();
  if (/^[A-Za-z0-9_-]{1,12}$/.test(s)) return s.toUpperCase();
  return null;
}

export function QrScanner({ visible, onClose, onTable }: {
  visible: boolean; onClose: () => void; onTable: (id: string) => void;
}) {
  const [perm, requestPerm] = useCameraPermissions();
  const done = useRef(false);
  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose} onShow={() => { done.current = false; }}>
      <View style={st.wrap}>
        {!perm?.granted ? (
          <View style={st.ask}>
            <Text style={st.title}>Scan the table QR</Text>
            <Text style={st.body}>SeatSaver needs the camera to read the QR card on your table.</Text>
            <Button title="Allow camera" onPress={requestPerm} />
          </View>
        ) : (
          <CameraView
            style={StyleSheet.absoluteFill}
            facing="back"
            barcodeScannerSettings={{ barcodeTypes: ["qr"] }}
            onBarcodeScanned={(r) => {
              if (done.current) return;
              const id = tableFromCode(r.data);
              if (id) {
                done.current = true;
                onTable(id);
              }
            }}
          />
        )}
        {perm?.granted ? <View style={st.frame} pointerEvents="none" /> : null}
        <Pressable onPress={onClose} style={st.close}><Text style={st.closeText}>Cancel</Text></Pressable>
      </View>
    </Modal>
  );
}

const st = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: C.espresso, justifyContent: "center" },
  ask: { padding: 24, gap: 14 },
  title: { color: C.cream, fontSize: 24, fontWeight: "800" },
  body: { color: "#D9C8B8", fontSize: 15 },
  frame: { position: "absolute", alignSelf: "center", width: 240, height: 240, borderWidth: 3, borderColor: C.copper, borderRadius: 24 },
  close: { position: "absolute", bottom: 48, alignSelf: "center", backgroundColor: "rgba(0,0,0,0.5)", paddingHorizontal: 24, paddingVertical: 12, borderRadius: 99 },
  closeText: { color: "#fff", fontWeight: "700", fontSize: 16 },
});
