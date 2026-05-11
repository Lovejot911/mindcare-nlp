import { ChatInterface } from "@/components/ChatInterface";
import { Protected } from "@/components/Protected";

export default function ChatPage() {
  return (
    <Protected>
      <ChatInterface />
    </Protected>
  );
}
