import { HistoryView } from "@/components/HistoryView";
import { Protected } from "@/components/Protected";

export default function HistoryPage() {
  return (
    <Protected>
      <HistoryView />
    </Protected>
  );
}
