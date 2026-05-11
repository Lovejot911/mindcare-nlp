import { AdminDashboard } from "@/components/AdminDashboard";
import { Protected } from "@/components/Protected";

export default function AdminPage() {
  return (
    <Protected adminOnly>
      <AdminDashboard />
    </Protected>
  );
}
