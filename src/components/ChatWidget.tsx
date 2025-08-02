
import React, { useState, useRef, useEffect } from "react";
import { MessageCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { useRiskContext } from "@/hooks/useRiskContext";

type Message = {
  from: "user" | "bot";
  content: string;
  isRiskUpdate?: boolean;
};

const welcomeBotMessage = "Hi! 👋 I'm your mental health assistant. How can I help you today?";

const getRiskBasedResponse = (riskLevel: string, userMessage: string) => {
  const responses = {
    "Low Risk": [
      "That's great to hear! It sounds like you're managing well. Keep up the healthy habits!",
      "I'm glad you're feeling stable. Would you like some tips to maintain your well-being?",
      "It's wonderful that you're in a good place mentally. How can I support you further?"
    ],
    "Moderate Risk": [
      "I understand you might be experiencing some challenges. Let's talk about what's on your mind.",
      "It's important to address stress early. What specific areas would you like to work on?",
      "You're taking the right step by reaching out. How has your mood been lately?"
    ],
    "High Risk": [
      "I can see you're going through a difficult time. Your mental health is important, and I'm here to help.",
      "It takes courage to acknowledge when things are tough. Let's explore some coping strategies together.",
      "I'm concerned about how you're feeling. Have you considered speaking with a mental health professional?"
    ],
    "Severe Risk": [
      "I'm very concerned about your well-being. It's crucial that you reach out for professional support immediately.",
      "Your safety is the top priority. Please consider contacting a crisis helpline or your healthcare provider.",
      "You don't have to go through this alone. Immediate professional help is strongly recommended."
    ]
  };
  
  const riskResponses = responses[riskLevel as keyof typeof responses] || responses["Moderate Risk"];
  return riskResponses[Math.floor(Math.random() * riskResponses.length)];
};

const getResourcesForRisk = (riskLevel: string) => {
  const resources = {
    "Low Risk": "Continue with self-care practices, regular exercise, and maintaining social connections.",
    "Moderate Risk": "Consider stress management techniques, mindfulness practices, or talking to a counselor.",
    "High Risk": "I recommend scheduling an appointment with a mental health professional for proper assessment and support.",
    "Severe Risk": "Please contact a crisis helpline immediately: National Suicide Prevention Lifeline (988) or emergency services (911)."
  };
  
  return resources[riskLevel as keyof typeof resources] || resources["Moderate Risk"];
};

export const ChatWidget: React.FC = () => {
  const { 
    currentRiskLevel, 
    shouldShowRiskMessage, 
    clearRiskMessage, 
    lastAssessmentType,
    previousRiskLevel,
    riskTrend
  } = useRiskContext();
  const [messages, setMessages] = useState<Message[]>([
    { from: "bot", content: welcomeBotMessage }
  ]);
  const [input, setInput] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to bottom on new messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // Generate assessment type display name
  const getAssessmentTypeDisplay = (type: string | null) => {
    switch (type) {
      case 'daily': return 'Daily Check-in';
      case 'weekly': return 'Weekly Review';
      case 'full': return 'Full Assessment';
      default: return 'Assessment';
    }
  };

  // Generate trend message
  const getTrendMessage = () => {
    if (!previousRiskLevel || !riskTrend) return '';
    
    const trendEmojis = {
      improved: '📈 Great news! Your risk level has improved',
      declined: '📉 Your risk level has increased',
      stable: '📊 Your risk level remains stable'
    };
    
    const comparisonText = lastAssessmentType === 'daily' 
      ? 'compared to yesterday'
      : lastAssessmentType === 'weekly' 
      ? 'compared to last week'
      : 'compared to your previous assessment';
    
    return `${trendEmojis[riskTrend]} ${comparisonText} (was ${previousRiskLevel}).`;
  };

  // Show risk level message when assessment is completed
  useEffect(() => {
    if (shouldShowRiskMessage && currentRiskLevel) {
      const assessmentType = getAssessmentTypeDisplay(lastAssessmentType);
      const trendMessage = getTrendMessage();
      
      let content = `🎯 ${assessmentType} Complete! Your current risk level is: **${currentRiskLevel}**.`;
      
      if (trendMessage) {
        content += ` ${trendMessage}`;
      }
      
      content += ` ${getResourcesForRisk(currentRiskLevel)}`;

      const riskMessage = {
        from: "bot" as const,
        content,
        isRiskUpdate: true
      };
      setMessages(prev => [...prev, riskMessage]);
      clearRiskMessage();
    }
  }, [shouldShowRiskMessage, currentRiskLevel, clearRiskMessage, lastAssessmentType, previousRiskLevel, riskTrend]);

  // Enhanced bot reply with risk-based responses
  const sendMessage = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!input.trim()) return;

    const userMsg = { from: "user" as const, content: input.trim() };
    setMessages((msgs) => [...msgs, userMsg]);
    const userInput = input.trim();
    setInput("");

    // Risk-based bot response
    setTimeout(() => {
      let botResponse = "I'm here to help you. Can you tell me more about how you're feeling?";
      
      if (currentRiskLevel) {
        botResponse = getRiskBasedResponse(currentRiskLevel, userInput);
      } else if (userInput.toLowerCase().includes('stress') || userInput.toLowerCase().includes('anxious')) {
        botResponse = "I hear that you're feeling stressed or anxious. These feelings are valid and I'm here to help you work through them.";
      } else if (userInput.toLowerCase().includes('help') || userInput.toLowerCase().includes('support')) {
        botResponse = "I'm glad you're reaching out for support. That's a positive step. What specific area would you like help with?";
      }
      
      setMessages(msgs => [
        ...msgs,
        {
          from: "bot",
          content: botResponse
        }
      ]);
    }, 800);
  };

  return (
    <Card className="w-full max-w-md h-[500px] flex flex-col shadow-lg border-2 border-blue-100">
      <CardHeader className="flex flex-row items-center gap-2 bg-blue-50 border-b py-3 px-4 flex-shrink-0">
        <MessageCircle className="text-blue-600" />
        <CardTitle className="text-blue-900 text-lg">Counseling Assistant</CardTitle>
        {currentRiskLevel && (
          <Badge variant={currentRiskLevel.includes('High') || currentRiskLevel.includes('Severe') ? 'destructive' : 'secondary'} className="ml-auto text-xs">
            {currentRiskLevel}
          </Badge>
        )}
      </CardHeader>
      <CardContent className="flex flex-col flex-1 p-0 overflow-hidden">
        <div className="flex-1 flex flex-col min-h-0">
          <ScrollArea className="flex-1 px-4 py-2">
            <div className="flex flex-col gap-3 pr-2">
              {messages.map((msg, i) => (
                <div key={i} className={cn(
                  "rounded-xl px-3 py-2 max-w-[85%] break-words",
                  msg.from === "user"
                    ? "bg-blue-100 self-end text-right text-gray-900"
                    : msg.isRiskUpdate
                    ? "bg-primary/10 border border-primary/20 self-start text-left text-primary font-medium"
                    : "bg-gray-100 self-start text-left text-gray-600"
                )}>
                  {msg.content}
                </div>
              ))}
              <div ref={messagesEndRef} />
            </div>
          </ScrollArea>
        </div>
        <div className="border-t bg-background p-3 flex-shrink-0">
          <form
            className="flex gap-2"
            onSubmit={sendMessage}
            autoComplete="off"
          >
            <Input
              placeholder="Type your message..."
              value={input}
              onChange={e => setInput(e.target.value)}
              className="rounded-full bg-white border flex-1"
            />
            <Button
              type="submit"
              disabled={!input.trim()}
              className="rounded-full px-6"
              variant="default"
              aria-label="Send"
            >
              Send
            </Button>
          </form>
        </div>
      </CardContent>
    </Card>
  );
};

export default ChatWidget;
