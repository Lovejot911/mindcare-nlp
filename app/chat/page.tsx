import { ChatInterface } from "@/components/ChatInterface";
import { Protected } from "@/components/Protected";

export default function ChatPage({ searchParams }: { searchParams?: { sessionId?: string } }) {
  return (
    <Protected>
      <ChatInterface initialSessionId={searchParams?.sessionId} />
    </Protected>
  );
}
