// Deep link: seatsaver://table/T1 (QR scan or NFC tag) -> My table with the table code filled in.
import { router, useLocalSearchParams } from "expo-router";
import { useEffect } from "react";
import { View } from "react-native";
import { useStore } from "@/lib/store";

export default function TableLink() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { setPendingTable } = useStore();
  useEffect(() => {
    if (id) setPendingTable(String(id).toUpperCase());
    router.replace("/mytable");
  }, [id, setPendingTable]);
  return <View />;
}
