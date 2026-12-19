import { LogList, StaffPage, useStaffData } from "@/components/staff";
import { Card } from "@/components/ui";
import type { WaiterMe } from "@/lib/types";

export default function Activity() {
  const me = useStaffData<WaiterMe>("crew", "/api/waiter/me");
  return (
    <StaffPage role="crew" title="Activity" subtitle="What you logged, and whether the camera saw your visit." state={me}>
      {(d) => <Card><LogList logs={d.recent_logs} /></Card>}
    </StaffPage>
  );
}
