import React, { useState, useRef, useEffect } from "react";
import { MessageCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import {
  useMentalHealthClassifier,
  Prediction
} from "@/hooks/useMentalHealthClassifier";
//import { useLocalChatbot } from "@/hooks/useLocalChatbot";
import { mapPredictionToRiskSentiment,getBlendedRuleResponse, getRuleBasedResponseWithConcerns } from "@/utils/riskSentimentMapper";
import { getNextState, suggestCopingStrategy, DialogueContext, DialogueState } from "@/utils/therapeuticFlow";
import { useUserSegment } from '@/hooks/UserSegmentContext';
import { useMentalHealthData } from "@/hooks/useMentalHealthData";
import { supabase } from "@/integrations/supabase/client";

type Message = {
  from: "user" | "bot";
  content: string;
  isRiskUpdate?: boolean;
};

export const ChatWidget: React.FC = () => {
  const { predict, isModelLoaded } = useMentalHealthClassifier();
  const { segment, loading: segmentLoading, error: segmentError } = useUserSegment();
  
  const { addDataPoint } = useMentalHealthData(segment?.communityName || '',
    {
      department: segment?.department || '',
      jobRole: segment?.jobRole,
    });

  useEffect(() => {
    if (isModelLoaded) {
      predict("I'm feeling stressed")
        .then(results => console.log(results))
        .catch(err => console.error(err));
    }
  }, [isModelLoaded]);
  //const { generateTherapeuticResponse, isReady: isLLMReady } = useLocalChatbot();

  const [messages, setMessages] = useState<Message[]>([
    {
      from: "bot",
      content: "Hi, I'm here to listen — and to help, if you'd like. Your privacy is protected. What's on your mind today? 💙"
    }
  ]);
  const [input, setInput] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [lastPredictions, setLastPredictions] = useState<Prediction[] | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  const [dialogueContext, setDialogueContext] = useState<DialogueContext>({
    riskLevel: "Low",
    sentiment: "Neutral",
    currentState: "GREETING",
    lastUserMessage: ""
  });

  // Auto-scroll
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const sendMessage = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!input.trim()) return;
  
    const userMsg = { from: "user" as const, content: input.trim() };
    setMessages((msgs) => [...msgs, userMsg]);
    setInput("");
    setIsGenerating(true);
  
    try {
      let newRisk: "Low" | "Moderate" | "High" | "Severe" = "Low";
      let newSentiment: "Positive" | "Neutral" | "Negative" = "Neutral";
      let predictions: Prediction[] = [];
  
      if (isModelLoaded) {
        predictions = await predict(input.trim());
        setLastPredictions(predictions);
        const top = predictions[0];
        
        // Store predictions for mental health indicators chart
        console.log('Sending predictions to mental health data:', predictions);
        addDataPoint(predictions);
        
        const mapped = mapPredictionToRiskSentiment(top);
        newRisk = mapped.riskLevel;
        newSentiment = mapped.sentiment;
      }
  
      const nextStage = getNextState(
        { ...dialogueContext, riskLevel: newRisk, sentiment: newSentiment, lastUserMessage: input.trim() },
        input.trim()
      );
  
      let selectedStrategy = dialogueContext.selectedStrategy;
      if (nextStage === "COPING_STRATEGY" && !selectedStrategy) {
        selectedStrategy = suggestCopingStrategy(newRisk, newSentiment);
      }
  
      const newContext: DialogueContext = {
        riskLevel: newRisk,
        sentiment: newSentiment,
        currentState: nextStage,
        selectedStrategy,
        lastUserMessage: input.trim()
      };
  
      setDialogueContext(newContext);
  
      // USE ONLY RULE-BASED RESPONSE — NO LLM
      const botResponse = getRuleBasedResponseWithConcerns(
        predictions[0].label,
        predictions[0].probability,
        input.trim() // <-- Pass the raw user message
      );
    
      setMessages(msgs => [
        ...msgs,
        {
          from: "bot",
          content: botResponse
        }
      ]);
    } catch (err) {
      console.error(err);
      setMessages(msgs => [
        ...msgs,
        {
          from: "bot",
          content: "I'm here for you. Sometimes my mind needs a moment — want to try again?"
        }
      ]);
    } finally {
      setIsGenerating(false);
    }
  };
  // Fallback if LLM not ready — Enhanced to handle uncertainty
  const getFallbackResponse = (predictions: Prediction[], input: string,) => {
    const topPrediction = predictions[0];
    const confidence = topPrediction.probability;
  
    if (confidence >= 0.8) {
      return getRuleBasedResponse(topPrediction.label, confidence,);
    }
  
    const top3 = predictions.slice(0, 3);
    return getBlendedRuleResponse(top3, input);
  };
  
  return (
    <Card className="w-full max-w-md h-[500px] flex flex-col shadow-lg border-2 border-blue-100">
      <CardHeader className="flex flex-row items-center gap-2 bg-blue-50 border-b p-3">
        <MessageCircle className="text-blue-600" />
        <CardTitle className="text-blue-900 text-lg">Compassionate Companion</CardTitle>
        <div className="ml-auto flex items-center gap-2">
          <Badge
            variant={dialogueContext.riskLevel === "Severe" || dialogueContext.riskLevel === "High" ? "destructive" : "secondary"}
            className="text-xs"
          >
            {dialogueContext.riskLevel}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="flex flex-col flex-1 p-0 overflow-hidden">
        <div className="flex-1 min-h-0">
          <ScrollArea className="h-full">
            <div className="flex flex-col gap-3 p-3">
              {messages.map((msg, i) => (
                <div
                  key={i}
                  className={cn(
                    "rounded-xl px-4 py-2.5 max-w-[85%] whitespace-pre-line leading-relaxed break-words",
                    msg.from === "user"
                      ? "bg-blue-100 self-end text-gray-900 ml-auto"
                      : msg.isRiskUpdate
                      ? "bg-primary/10 border border-primary/20 self-start text-primary font-medium"
                      : "bg-gray-100 self-start text-gray-700"
                  )}
                >
                  {msg.content}
                </div>
              ))}
              {isGenerating && (
                <div className="bg-gray-100 self-start text-gray-600 rounded-xl px-4 py-2.5 max-w-[85%]">
                  <span className="animate-pulse">...</span>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>
          </ScrollArea>
        </div>
        <div className="p-3 border-t bg-background/50">
          <form
            className="flex gap-2"
            onSubmit={sendMessage}
            autoComplete="off"
          >
            <Input
              placeholder="Share what's on your mind..."
              value={input}
              onChange={e => setInput(e.target.value)}
              className="rounded-full bg-white border flex-1"
              disabled={isGenerating}
            />
            <Button
              type="submit"
              disabled={!input.trim() || isGenerating}
              className="rounded-full px-6"
              variant="default"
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

function getRuleBasedResponse(label: string, confidence: number) {
  throw new Error("Function not implemented.");
}
