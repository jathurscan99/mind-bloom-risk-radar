
import React, { useState, useRef, useEffect } from "react";
import { MessageCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";

type Message = {
  from: "user" | "bot";
  content: string;
};

const welcomeBotMessage = "Hi! 👋 I'm your mental health assistant. How can I help you today?";

export const ChatWidget: React.FC = () => {
  const [messages, setMessages] = useState<Message[]>([
    { from: "bot", content: welcomeBotMessage }
  ]);
  const [input, setInput] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to bottom on new messages
  useEffect(() => {
    scrollRef.current?.scrollTo(0, scrollRef.current.scrollHeight);
  }, [messages]);

  // Demo bot reply
  const sendMessage = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!input.trim()) return;

    const userMsg = { from: "user" as const, content: input.trim() };
    setMessages((msgs) => [...msgs, userMsg]);
    setInput("");

    // Fake bot response (replace with API call)
    setTimeout(() => {
      setMessages(msgs => [
        ...msgs,
        {
          from: "bot",
          content: `Thanks for sharing. (Imagine your model gives helpful advice & prediction here.)`
        }
      ]);
    }, 800);
  };

  return (
    <Card className="w-full max-w-md h-[475px] flex flex-col shadow-lg border-2 border-blue-100">
      <CardHeader className="flex flex-row items-center gap-2 bg-blue-50 border-b">
        <MessageCircle className="text-blue-600" />
        <CardTitle className="text-blue-900 text-lg">Counseling Assistant</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col flex-1 p-2 pb-3">
        <ScrollArea
          className="flex-1 overflow-y-auto px-2 mb-1"
          ref={scrollRef}
        >
          <div className="flex flex-col gap-2 pb-3">
            {messages.map((msg, i) => (
              <div key={i} className={cn(
                "rounded-xl px-3 py-2 max-w-[85%]",
                msg.from === "user"
                  ? "bg-blue-100 self-end text-right text-gray-900"
                  : "bg-gray-100 self-start text-left text-gray-600"
              )}>
                {msg.content}
              </div>
            ))}
          </div>
        </ScrollArea>
        <form
          className="flex mt-2 gap-2"
          onSubmit={sendMessage}
          autoComplete="off"
        >
          <Input
            placeholder="Type your message..."
            value={input}
            onChange={e => setInput(e.target.value)}
            className="rounded-full bg-white border"
          />
          <Button
            type="submit"
            disabled={!input.trim()}
            className="rounded-full"
            variant="default"
            aria-label="Send"
          >
            Send
          </Button>
        </form>
      </CardContent>
    </Card>
  );
};

export default ChatWidget;
