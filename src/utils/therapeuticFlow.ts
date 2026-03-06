
import { RiskLevel, Sentiment } from './riskSentimentMapper';

export type DialogueState =
  | "GREETING"
  | "VALIDATE"
  | "COPING_STRATEGY"
  | "REFLECT"
  | "ESCALATE"
  | "FREE_TALK"
  | "CLOSURE";

export type CopingStrategy = "breathing" | "grounding" | "journal" | "distraction" | "affirmation";

export interface DialogueContext {
  riskLevel: RiskLevel;
  sentiment: Sentiment;
  currentState: DialogueState;
  selectedStrategy?: CopingStrategy;
  lastUserMessage: string;
}

export const getNextState = (
  context: DialogueContext,
  userInput: string
): DialogueState => {
  const { riskLevel, currentState } = context;

  // Always escalate if severe
  if (riskLevel === "Severe") return "ESCALATE";

  // User-led transitions
  const wantsHelp = /help|try|yes|okay|sure|maybe/i.test(userInput);
  const mentionsCoping = /breathe|calm|ground|relax|pause|technique|exercise/i.test(userInput);
  const wantsToVent = /just listen|vent|talk|not fix|just hear/i.test(userInput);
  const showingInsight = /better|calmer|realized|understand|helped/i.test(userInput);

  switch (currentState) {
    case "GREETING":
      return "VALIDATE";

    case "VALIDATE":
      if (wantsToVent) return "FREE_TALK";
      if ((wantsHelp || mentionsCoping) && riskLevel !== "Low") {
        return "COPING_STRATEGY";
      }
      return "VALIDATE"; // Keep validating until user signals readiness

    case "COPING_STRATEGY":
      if (showingInsight) return "REFLECT";
      return "COPING_STRATEGY"; // Stay until user feels shift

    case "REFLECT":
      return "CLOSURE";

    case "FREE_TALK":
      if (wantsHelp || mentionsCoping) return "COPING_STRATEGY";
      return "FREE_TALK";

    case "CLOSURE":
      return "CLOSURE";

    default:
      return "VALIDATE";
  }
};

export const suggestCopingStrategy = (riskLevel: RiskLevel, sentiment: Sentiment): CopingStrategy => {
  if (riskLevel === "Severe" || riskLevel === "High") return "breathing";
  if (sentiment === "Negative") return "grounding";
  return "journal";
};