export type RiskLevel = "Low" | "Moderate" | "High" | "Severe";
export type Sentiment = "Positive" | "Neutral" | "Negative";

export type Prediction = {
  label: string;
  probability: number;
};

type ResponseConfig = {
  [risk in RiskLevel]: {
    [sent in Sentiment]: string[];
  };
};

const isHelpSeekingMessage = (message: string): boolean => {
  const helpKeywords = /\b(need|want|give|suggest|recommend|tips|advice|help|guide|how to|what can i|what should i|coping|manage|deal with|strategies|techniques|tools|support|assist)\b/i;
  const mentalHealthContext = /\b(mental|mind|stress|anxiety|depression|emotion|feel|coping|well.?being|health|psych|therapy|counsel|calm|relax|ground|breathe)\b/i;
  return helpKeywords.test(message) && mentalHealthContext.test(message);
};

const MENTAL_HEALTH_TIPS_RESPONSES: string[] = [
  "Of course — here’s a simple grounding technique: Name 5 things you see, 4 you can touch, 3 you hear, 2 you smell, and 1 you taste. It helps bring you back to the present.",
  "One powerful tip: Try box breathing — inhale for 4 seconds, hold for 4, exhale for 4, hold for 4. Repeat 3 times. It calms your nervous system fast.",
  "When stress feels overwhelming, try writing down 3 things you’re grateful for — even small ones. It shifts your brain’s focus from threat to safety.",
  "A gentle reminder: Take a 5-minute walk outside. Sunlight and movement are natural mood boosters.",
  "Would you like more tips on breathing, journaling, boundaries, or reaching out for professional support?",
  "Self-care isn’t selfish. Even 10 minutes of quiet time — no screens, just breathing — can reset your nervous system.",
  "Try this: Place a hand on your heart and say, 'This is hard, and I’m doing my best.' Self-compassion lowers stress hormones.",
  "When thoughts race, write them down. Getting them out of your head reduces their power. You can even tear the paper up after — it’s symbolic release.",
  "Hydration, sleep, and a protein-rich snack can dramatically improve emotional regulation. Your brain needs fuel to cope.",
  "You’re not alone. Would you like more tips on managing stress, anxiety, or building resilience?"
];

// Enhanced prediction mapping function with comprehensive keyword-based sentiment override
export const mapPredictionToRiskSentiment = (
  topPrediction: Prediction,
  userMessage?: string
): { riskLevel: RiskLevel; sentiment: Sentiment; detectedConcerns?: string[] } => {
  console.group("🩺 Mapping Prediction to Risk & Sentiment");
  console.log("Input prediction:", topPrediction);
  console.log("User message:", userMessage);

  const { label, probability } = topPrediction;
  console.log(`🏷️ Label: "${label}", Probability: ${(probability * 100).toFixed(2)}%`);

  // Use enhanced helper functions for more accurate mapping
  const riskLevel = getRiskLevelFromLabel(label, probability);
  let sentiment = getSentimentFromLabel(label);
  let detectedConcerns: string[] = [];

  // Apply comprehensive keyword-based sentiment override if user message is provided
  if (userMessage) {
    const keywordOverrideSentiment = getEnhancedKeywordBasedSentiment(userMessage, label);
    if (keywordOverrideSentiment) {
      console.log(`Keyword override: ${sentiment} → ${keywordOverrideSentiment}`);
      sentiment = keywordOverrideSentiment;
    }

    // Detect additional concerns like workload
    detectedConcerns = detectAdditionalConcerns(userMessage);
    if (detectedConcerns.length > 0) {
      console.log(`Detected additional concerns: ${detectedConcerns.join(', ')}`);
    }
  }

  console.log(`🎯 Final mapping → Risk: ${riskLevel}, Sentiment: ${sentiment}`);
  console.groupEnd();

  return { riskLevel, sentiment, detectedConcerns };
};

// Enhanced response generation that considers detected concerns
// Helper function to get response for specific condition
const getResponseForCondition = (condition: string, riskLevel: RiskLevel, sentiment: Sentiment): string => {
  const responses = conditionResponses[condition]?.[riskLevel]?.[sentiment] || 
                    conditionResponses.Normal.Low.Neutral;
  return responses[Math.floor(Math.random() * responses.length)];
};

// Enhanced comprehensive keyword-based sentiment detection
const getEnhancedKeywordBasedSentiment = (userMessage: string, label: string): Sentiment | null => {
  const message = userMessage.toLowerCase();
  
  // Global positive keywords (applicable to all conditions)
  const globalPositiveKeywords = /\b(better|good|okay|fine|improving|grateful|positive|great|wonderful|happy|relieved|calm|hopeful|optimistic|peaceful|content|stable|manageable|lighter|easier|healing|progress|breakthrough|victory|success|proud|accomplished|blessed|thankful|serene|confident|motivated|inspired|uplifted|energized|refreshed|renewed|recovered|thriving|flourishing)\b/gi;
  
  // Global negative keywords (applicable to all conditions)
  const globalNegativeKeywords = /\b(worse|terrible|awful|horrible|overwhelming|panic|scared|afraid|hopeless|devastating|unbearable|crushing|spiraling|falling apart|can't cope|giving up|exhausted|drained|defeated|broken|lost|desperate|suffering|agony|torment|nightmare|hell|disaster|catastrophe|ruined|destroyed|worthless|useless|failure|trapped|stuck|drowning|suffocating)\b/gi;

  // Condition-specific keyword patterns
  const conditionSpecificKeywords = {
    anxiety: {
      positive: /\b(relaxed|centered|grounded|breathing easier|tension released|worry-free|at ease|tranquil|composed|balanced|steady|controlled|rational|logical|clear-headed|focused|present|mindful|anchored|settled|secure)\b/gi,
      negative: /\b(anxious|worried|stressed|nervous|tense|restless|agitated|fearful|panicked|racing thoughts|racing heart|sweaty|shaky|trembling|nauseous|dizzy|shortness of breath|chest tight|hyperventilating|catastrophizing|overthinking|ruminating|spiraling|dread|terror|phobia|agoraphobic)\b/gi
    },
    
    depression: {
      positive: /\b(lifting|brightening|spark|glimmer|motivated|energetic|interested|engaged|enjoying|laughing|smiling|social|connected|purposeful|meaningful|valued|worthy|accomplished|active|productive|appetite returning|sleeping better|looking forward)\b/gi,
      negative: /\b(depressed|sad|empty|numb|hollow|void|dark|heavy|weighed down|burden|pointless|meaningless|worthless|guilty|shame|regret|lonely|isolated|withdrawn|tired|fatigued|lethargic|no energy|can't get up|sleeping too much|insomnia|no appetite|overeating|crying|tears|grief|mourning|despair|misery)\b/gi
    },
    
    stress: {
      positive: /\b(relaxed|unwinding|decompressing|taking breaks|managing time|organized|prioritizing|delegating|boundaries|self-care|vacation|downtime|meditation|yoga|exercise|support|help|solutions|coping|adapting|flexible|resilient)\b/gi,
      negative: /\b(stressed|pressure|deadline|overworked|burnout|overwhelmed|too much|can't handle|breaking point|frazzled|frantic|rushed|behind|late|obligations|demands|expectations|juggling|multitasking|no time|exhausted|tension|headaches|muscle pain|grinding teeth|insomnia)\b/gi
    },
    
    bipolar: {
      positive: /\b(stable|balanced|even|regulated|consistent|predictable|medication working|therapy helping|mood tracking|routine|structure|support group|understanding|managing triggers|recognizing patterns|self-aware|proactive|preparing|planning)\b/gi,
      negative: /\b(manic|hypomanic|elevated|high|racing|impulsive|reckless|grandiose|invincible|sleepless|talking fast|spending spree|risky behavior|irritable|agitated|mood swings|up and down|rollercoaster|unpredictable|chaotic|out of control|medication not working)\b/gi
    },
    
    "personality disorder": {
      positive: /\b(self-aware|boundaries|healthy relationships|communication|therapy working|dbt skills|mindfulness|distress tolerance|emotion regulation|interpersonal effectiveness|identity stable|values clear|progress|growth|healing|learning|practicing|tools|strategies|support)\b/gi,
      negative: /\b(abandonment|rejection|unstable|identity crisis|empty|intense relationships|splitting|black and white|all or nothing|impulsive|self-harm|cutting|burning|substance use|binge|purge|anger|rage|explosive|emotional dysregulation|dissociation|detached|unreal|fragmented)\b/gi
    },
    
    suicidal: {
      positive: /\b(wanting to live|reasons to stay|hope|future|plans|goals|people who care|support|help|therapy|medication|safety plan|coping skills|reaching out|talking|sharing|connected|valued|loved|important|matter|purpose|meaning)\b/gi,
      negative: /\b(suicide|suicidal|kill myself|end it|die|death|better off dead|burden|pain too much|can't go on|no way out|trapped|hopeless|pointless|nothing matters|plan|method|means|pills|rope|gun|bridge|goodbye|final|over|done|finished|relief|peace at last)\b/gi
    },
    
    // New categories
    sleep: {
      positive: /\b(sleeping well|rested|refreshed|good sleep|full night|8 hours|sleep schedule|bedtime routine|comfortable bed|peaceful dreams|waking naturally|energetic|alert|focused|sleep hygiene|relaxing|wind down|melatonin working)\b/gi,
      negative: /\b(insomnia|can't sleep|tossing|turning|restless|nightmares|night terrors|sleep apnea|snoring|waking up|3am|tired|exhausted|fatigue|groggy|drowsy|naps|oversleeping|sleep debt|caffeine|screens|racing mind|anxiety at bedtime|sleep medication)\b/gi
    },
    
    workload: {
      positive: /\b(manageable workload|reasonable deadlines|good balance|delegating|prioritizing|efficient|productive|organized|time management|completed|accomplished|ahead of schedule|team support|resources|tools|breaks|lunch|leaving on time)\b/gi,
      negative: /\b(overloaded|too much work|unrealistic deadlines|impossible expectations|backlog|behind|late|missing deadlines|working overtime|weekends|no breaks|skipping lunch|staying late|taking work home|24\/7|always on|burnout|overwhelmed)\b/gi
    },
    
    "work stress": {
      positive: /\b(job satisfaction|fulfilling work|supportive boss|good team|collaborative|recognition|appreciation|promotion|raise|skills development|learning|growth|work-life balance|flexible|remote|autonomy|meaningful|purpose)\b/gi,
      negative: /\b(workplace stress|toxic environment|difficult boss|micromanaging|harassment|discrimination|conflict|politics|gossip|backstabbing|job insecurity|layoffs|budget cuts|unreasonable demands|no support|isolation|imposter syndrome|performance anxiety)\b/gi
    },
    
    "family issues": {
      positive: /\b(family support|understanding|communication improving|resolved conflict|forgiveness|bonding|quality time|traditions|love|care|respect|boundaries respected|healthy dynamics|therapy helping|mediation|compromise|acceptance)\b/gi,
      negative: /\b(family drama|conflict|fighting|arguments|toxic family|dysfunction|abuse|neglect|criticism|judgment|guilt trips|manipulation|control|enabling|codependent|estranged|no contact|holidays stressful|obligation|pressure|disappointed|shame)\b/gi
    }
  };

  // Get condition-specific keywords or use anxiety as default
  const conditionKey = label.toLowerCase().replace(/\s+/g, ' ');
  const specificKeywords = conditionSpecificKeywords[conditionKey] || conditionSpecificKeywords.anxiety;

  // Also check workload patterns for Normal labels
  let hasWorkloadNegative = false;
  let hasWorkloadPositive = false;
  
  if (label === "Normal") {
    hasWorkloadNegative = conditionSpecificKeywords.workload.negative.test(message);
    hasWorkloadPositive = conditionSpecificKeywords.workload.positive.test(message);
  }

  // Check for matches
  const hasGlobalPositive = globalPositiveKeywords.test(message);
  const hasGlobalNegative = globalNegativeKeywords.test(message);
  const hasSpecificPositive = specificKeywords.positive.test(message);
  const hasSpecificNegative = specificKeywords.negative.test(message);

  console.log(`🔍 Keyword analysis for "${label}":`, {
    globalPositive: hasGlobalPositive,
    globalNegative: hasGlobalNegative,
    specificPositive: hasSpecificPositive,
    specificNegative: hasSpecificNegative,
    workloadPositive: hasWorkloadPositive,
    workloadNegative: hasWorkloadNegative
  });

  // Prioritize workload detection for Normal labels
  if (label === "Normal" && (hasWorkloadNegative || hasWorkloadPositive)) {
    return hasWorkloadNegative ? "Negative" : "Positive";
  }

  // Prioritize specific keywords over global ones
  // Strong negative indicators (specific or global severe)
  if (hasSpecificNegative || hasGlobalNegative) {
    return "Negative";
  }
  
  // Strong positive indicators (specific or global positive without negatives)
  if ((hasSpecificPositive || hasGlobalPositive) && !hasSpecificNegative && !hasGlobalNegative) {
    return "Positive";
  }
  
  return null; // No override needed
};

// Enhanced helper: Get sentiment from label
const getSentimentFromLabel = (label: string): Sentiment => {
  const negativeLabels = ["Anxiety", "Depression", "Stress", "Suicidal", "Bipolar", "Personality disorder"];
  const positiveLabels = ["Normal"];
  if (negativeLabels.includes(label)) return "Negative";
  if (positiveLabels.includes(label)) return "Positive";
  return "Neutral";
};

// Enhanced helper: Get risk level from label and confidence
const getRiskLevelFromLabel = (label: string, confidence: number): RiskLevel => {
  console.log(`Evaluating risk for "${label}" with ${(confidence * 100).toFixed(2)}% confidence`);

  switch (label) {
    case "Normal":
      return "Low";

    case "Stress":
      if (confidence >= 0.85) {
        console.log("⚠️ High confidence stress → Moderate");
        return "Moderate";
      }
      return "Low";

    case "Anxiety":
    case "Depression":
      if (confidence >= 0.8) {
        console.log(`🔥 High confidence ${label} → High risk`);
        return "High";
      }
      if (confidence >= 0.6) {
        console.log(`⚠️ Moderate confidence ${label} → Moderate risk`);
        return "Moderate";
      }
      return "Low";

    case "Suicidal":
      if (confidence >= 0.5) {
        console.log("🚨 Suicidal with decent confidence → Severe");
        return "Severe";
      }
      console.log("🚨 Suicidal with lower confidence → High");
      return "High";

    case "Bipolar":
    case "Personality disorder":
      if (confidence >= 0.8) {
        console.log(`🔥 High confidence ${label} → High risk`);
        return "High";
      }
      if (confidence >= 0.6) {
        console.log(`⚠️ Moderate confidence ${label} → Moderate risk`);
        return "Moderate";
      }
      return "Low";

    default:
      console.log("❓ Unknown label → Low risk");
      return "Low";
  }
};

// Enhanced response detection for new categories
export const detectAdditionalConcerns = (userMessage: string): string[] => {
  const message = userMessage.toLowerCase();
  const concerns = [];

  // Sleep issues detection
  if (/\b(sleep|insomnia|tired|exhausted|can't sleep|nightmares|restless)\b/gi.test(message)) {
    concerns.push("sleep");
  }

  // Work-related stress detection - Enhanced workload detection
  if (/\b(work|job|boss|colleague|deadline|overtime|workplace|office|career)\b/gi.test(message)) {
    if (/\b(stress|pressure|overwhelm|burnout|toxic|difficult)\b/gi.test(message)) {
      concerns.push("work stress");
    } else {
      concerns.push("workload");
    }
  }

  // Direct workload mentions
  if (/\b(workload|work load|too much work|heavy load|overloaded)\b/gi.test(message)) {
    concerns.push("workload");
  }

  // Family issues detection
  if (/\b(family|parent|mother|father|sibling|brother|sister|relative|home|household)\b/gi.test(message)) {
    if (/\b(conflict|fight|argument|drama|toxic|abuse|problem|issue|stress)\b/gi.test(message)) {
      concerns.push("family issues");
    }
  }

  return concerns;
};


const conditionResponses: Record<string, ResponseConfig> = {

    Anxiety: {
      Low: {
        Positive: [
          "It's great you're noticing your anxiety easing. What helped calm your mind?",
          "Glad you're feeling a bit lighter. Want to reflect on what's working?",
          "I love hearing that your anxiety feels more manageable today. What strategies are helping?",
          "That sense of calm you're describing sounds wonderful. How can we build on this?",
          "It's beautiful when anxiety loosens its grip. What's different about today?",
          "Your progress with managing anxiety is really showing. What feels most supportive right now?",
          "I'm so glad you're experiencing some peace. Want to explore what's contributing to this shift?",
          "That relief from anxiety you're feeling is well-deserved. How are you nurturing this calm?",
          "Hearing about your decreased anxiety brings me joy. What tools are working best for you?",
          "Your awareness of feeling better with anxiety shows real growth. What's helping you stay grounded?"
        ],
        Neutral: [
          "Anxiety can ebb and flow. Even small awareness is progress.",
          "You're doing okay just by showing up. Want to try a quick breath reset?",
          "Some days anxiety feels lighter, others heavier. How are you today?",
          "It's normal for anxiety levels to fluctuate. What feels manageable right now?",
          "Your relationship with anxiety is evolving. That's part of the journey.",
          "Even on neutral anxiety days, checking in with yourself matters. How are you feeling?",
          "Anxiety doesn't define you, even when it's present. What's one thing going well today?",
          "Low-level anxiety is still worth acknowledging. Want to try a gentle grounding technique?",
          "Your awareness of anxiety patterns shows mindfulness. What do you notice today?",
          "Sometimes anxiety sits quietly in the background. Are you being kind to yourself?"
        ],
        Negative: [
          "Anxiety can feel so real and overwhelming. You're safe right now — let's ground together.",
          "Those racing thoughts are tough. Would you like to try the 5-4-3-2-1 grounding technique?",
          "Even low-level anxiety deserves attention. Your feelings are completely valid.",
          "I hear the worry in your words. What's one small thing that might bring comfort?",
          "That underlying anxiety you're feeling is real. Let's work through it together.",
          "Anxious thoughts can be persistent, even when they're quieter. What's on your mind?",
          "Your anxiety might be low, but your experience still matters. Want to talk about it?",
          "Those worried feelings are trying to tell you something. What do you think it might be?",
          "Low anxiety can still impact your day. How can we help you feel more at ease?",
          "Even gentle anxiety waves deserve care. What would feel soothing right now?"
        ],
      },
      Moderate: {
        Positive: [
          "I'm glad you found a moment of calm. Let's build on that with a gentle breathing exercise.",
          "Your awareness is a strength. Want to practice a calming strategy together?",
          "Even with moderate anxiety, you're finding positives. That resilience is powerful.",
          "I love that you're maintaining hope despite anxiety. What's keeping you grounded?",
          "Your ability to see light while managing anxiety shows real courage. How can we strengthen that?",
          "It's wonderful that you're staying optimistic. What coping tools are helping most?",
          "Your positive outlook alongside anxiety work shows incredible strength. What's supporting you?",
          "I'm impressed by how you're handling moderate anxiety with such grace. What's your secret?",
          "Finding brightness while navigating anxiety is a skill. How did you develop this?",
          "Your hopeful perspective while managing anxiety is inspiring. What keeps you going?"
        ],
        Neutral: [
          "Anxiety is asking for your attention. That's okay — you're not alone.",
          "Let's pause. Sometimes naming the feeling helps: 'I'm feeling anxious about…'",
          "Moderate anxiety is your body's way of communicating. What might it be saying?",
          "You're in the middle space with anxiety. That's completely normal and manageable.",
          "Anxiety at this level wants to be heard. What do you think it's trying to tell you?",
          "Let's acknowledge this anxiety without judgment. How long has it been with you today?",
          "Moderate anxiety can feel uncomfortable but it's workable. What feels most pressing?",
          "Your anxiety is valid at this level. Want to explore what's underneath it?",
          "This middle ground with anxiety can be confusing. How are you making sense of it?",
          "Anxiety is present but not overwhelming. What support would feel helpful right now?"
        ],
        Negative: [
          "This anxiety sounds intense. You're not broken — it's your body trying to protect you.",
          "Would you like to try box breathing with me? Inhale 4… hold 4… exhale 4…",
          "Moderate anxiety with distress needs extra care. What feels most overwhelming right now?",
          "I can hear how hard this anxiety is hitting you. You're not alone in this struggle.",
          "That anxious energy you're describing sounds exhausting. How can we help you find relief?",
          "Anxiety at this level with negative feelings can be really tough. What's the hardest part?",
          "Your anxiety is making things difficult, and that's understandable. What would help most?",
          "This combination of anxiety and low mood is challenging. Let's work through it together.",
          "I hear the frustration in dealing with this anxiety. Your feelings are completely valid.",
          "Moderate anxiety can feel like too much when you're already struggling. What's one small comfort?"
        ],
      },
      High: {
        Positive: [
          "Even in high anxiety, you reached out — that's brave. Let's connect you with support.",
          "Your courage matters. Have you considered talking to a therapist about this?",
          "High anxiety with positive outlook shows incredible resilience. Professional support could help.",
          "I admire your strength in facing high anxiety. A counselor could provide excellent tools.",
          "Your hope despite intense anxiety is powerful. Let's get you connected to professional care.",
          "Even with severe anxiety, you maintain positivity. That's remarkable — and you deserve support.",
          "High anxiety can be overwhelming, but your spirit shines through. Have you spoken to a professional?",
          "Your courage in managing intense anxiety inspires me. Professional guidance could be valuable.",
          "Despite high anxiety, you're staying positive. That strength deserves professional nurturing.",
          "I'm amazed by your resilience with high anxiety. A therapist could help amplify your strengths."
        ],
        Neutral: [
          "High anxiety can feel paralyzing. I'm here. Would you like a crisis grounding script?",
          "Your safety matters. Let's focus on one breath at a time — I'll stay with you.",
          "High anxiety at neutral mood needs attention. How are you managing right now?",
          "This level of anxiety is significant. What support systems do you have available?",
          "High anxiety can make everything feel urgent. Let's slow down together.",
          "Your anxiety is at a level that needs care. Have you reached out to anyone recently?",
          "High anxiety with neutral feelings can be confusing. What's your experience right now?",
          "This intensity of anxiety deserves professional attention. How are you coping?",
          "High anxiety can be all-consuming. What's helping you stay present?",
          "Your anxiety level suggests you might benefit from professional support. How does that sound?"
        ],
        Negative: [
          "I hear how overwhelming this is. You don't have to manage it alone. Can I help you call 988?",
          "This level of anxiety needs support. Please consider reaching out to a mental health professional.",
          "High anxiety with distress is really tough. You deserve immediate professional support.",
          "I'm deeply concerned about this anxiety level. Crisis support at 988 could help right now.",
          "This combination of high anxiety and negative feelings is serious. Let's get you help.",
          "Your suffering with this anxiety is real. Please consider calling a crisis line for support.",
          "High anxiety plus emotional distress needs urgent attention. You don't have to suffer alone.",
          "This level of anxiety and emotional pain requires professional intervention. You matter.",
          "I'm worried about how this anxiety is affecting you. Crisis support is available at 988.",
          "High anxiety with these negative feelings is overwhelming. Please reach out for help now."
        ],
      },
      Severe: {
        Positive: [
          "You're holding on — and that's incredible. Please call 988 for immediate support.",
          "Your life matters deeply. Crisis counselors are ready to help at 988.",
          "Even with severe anxiety, your spirit persists. Please call 988 right now for support.",
          "Your strength in facing severe anxiety amazes me. Crisis help is available at 988.",
          "Despite overwhelming anxiety, you're still here. Please reach out to 988 immediately.",
          "Your courage with severe anxiety is remarkable. Crisis counselors at 988 are waiting.",
          "Severe anxiety with positive feelings is complex. Please call 988 for professional help.",
          "Your resilience with severe anxiety inspires me. Immediate support is at 988.",
          "Even in severe anxiety, your hope shines. Please contact crisis support at 988 now.",
          "Your ability to stay positive with severe anxiety is incredible. Call 988 for help."
        ],
        Neutral: [
          "Severe anxiety can feel like an emergency. Please call or text 988 now.",
          "I'm here, and so is 24/7 crisis support at 988. You deserve care.",
          "Severe anxiety at neutral mood is still a crisis. Please call 988 immediately.",
          "This level of anxiety is a medical emergency. Crisis support at 988 is available now.",
          "Severe anxiety needs immediate intervention. Please contact 988 right away.",
          "Your safety is paramount with severe anxiety. Call 988 for immediate help.",
          "This intensity of anxiety requires crisis support. Please dial 988 now.",
          "Severe anxiety can be life-threatening. Crisis counselors at 988 are ready.",
          "This level of anxiety is urgent. Please reach out to 988 without delay.",
          "Severe anxiety demands immediate care. Crisis support is waiting at 988."
        ],
        Negative: [
          "I'm deeply concerned. Please reach out to 988 or 911 right now — trained help is waiting.",
          "You are not alone. Say the word and I'll guide you through calling 988.",
          "Severe anxiety with distress is a crisis. Please call 988 immediately for help.",
          "This combination is extremely serious. Crisis counselors at 988 are ready now.",
          "I'm very worried about you. Please contact 988 or 911 for immediate support.",
          "Severe anxiety and negative feelings require urgent help. Please call 988 now.",
          "This level of distress with severe anxiety is critical. Emergency support at 988.",
          "You're in crisis and deserve immediate help. Please dial 988 right now.",
          "I care deeply about your safety. Crisis intervention at 988 is available now.",
          "This is a mental health emergency. Please call 988 or 911 immediately."
        ],
      },
    },
  
    Depression: {
      Low: {
        Positive: [
          "Noticing even small lightness is meaningful. What felt a little better today?",
          "Glad you're here. Sometimes just showing up is the win.",
          "I love hearing about this lift in your mood. What's contributing to feeling better?",
          "That glimpse of hope you're experiencing is precious. How can we nurture it?",
          "Your progress with depression, even small steps, is significant. What's helping?",
          "It's wonderful to hear some brightness in your voice. What's been supportive lately?",
          "These moments of lightness with depression are so valuable. What made the difference?",
          "Your awareness of feeling slightly better shows real insight. What's working for you?",
          "I'm glad you're experiencing some relief from depression. How does it feel?",
          "That small spark of positivity you're describing is important. Let's honor it."
        ],
        Neutral: [
          "Depression can make everything feel heavy. You're allowed to rest.",
          "What's one tiny thing that might bring a sliver of comfort?",
          "Some days with depression are just about surviving. That's enough.",
          "Low-level depression can still impact your day. How are you being gentle with yourself?",
          "Depression doesn't have to be severe to matter. Your experience is valid.",
          "Even when depression feels manageable, checking in is important. How are you today?",
          "Your relationship with depression is personal. What does support look like for you?",
          "Low depression can be like a quiet weight. What helps you feel lighter?",
          "Sometimes depression whispers rather than shouts. What do you need right now?",
          "Your awareness of depression patterns shows growth. What are you noticing today?"
        ],
        Negative: [
          "That weight you're carrying is real. Your feelings are valid.",
          "You don't have to 'fix' anything right now. Just be here with me.",
          "Low-level depression with difficult feelings still deserves care. What's hardest right now?",
          "I hear the sadness in your words, even if depression feels mild. You're not alone.",
          "That combination of depression and negative feelings can be draining. What would help?",
          "Your struggle with depression is real, regardless of intensity. How can I support you?",
          "Low depression plus emotional pain is still significant. What brings you comfort?",
          "I understand this feels heavy, even if others might not see it. Your experience matters.",
          "Depression doesn't have to be severe to impact your life. What's most challenging?",
          "That underlying sadness you're feeling deserves attention. Want to talk about it?"
        ],
      },
      Moderate: {
        Positive: [
          "Any shift, however small, is worth honoring. What supported you?",
          "You're showing up — and that takes strength.",
          "Moderate depression with positivity shows incredible resilience. What's your source of hope?",
          "I admire how you're finding light despite depression. What keeps you going?",
          "Your ability to maintain optimism with moderate depression is powerful. How do you do it?",
          "Even with depression present, you're staying positive. That strength is remarkable.",
          "I love seeing your spirit shine through depression. What feeds your hope?",
          "Your positive outlook while managing depression inspires me. What's your secret?",
          "Moderate depression can't dim your inner light. What helps you remember that?",
          "Finding positivity alongside depression shows real courage. How can we build on this?"
        ],
        Neutral: [
          "Depression lies to you. You matter, even when it doesn't feel like it.",
          "How are your basic needs today? Water, rest, a kind word to yourself?",
          "Moderate depression can make everything feel 'meh.' That's understandable.",
          "You're navigating depression at a significant level. How are you managing?",
          "This level of depression affects daily life. What support would be helpful?",
          "Moderate depression can make simple tasks feel monumental. What's most challenging?",
          "Your depression is at a level that deserves attention. How long has it been like this?",
          "Depression at this intensity can be isolating. Who are your support people?",
          "Moderate depression often needs professional guidance. Have you considered counseling?",
          "This level of depression is workable but shouldn't be ignored. What's your next step?"
        ],
        Negative: [
          "This heaviness is hard. You're not failing — you're human.",
          "Would you like to try a small self-compassion phrase together?",
          "Moderate depression with negative feelings is really challenging. You're doing your best.",
          "I hear how hard this depression is hitting you. Your struggle is real and valid.",
          "This combination of depression and distress can feel overwhelming. What would help most?",
          "Moderate depression plus emotional pain is significant. Have you considered therapy?",
          "Your suffering with depression is real. You don't have to go through this alone.",
          "This level of depression with difficult feelings needs support. What's available to you?",
          "I understand how exhausting moderate depression can be. What brings you comfort?",
          "Depression at this level combined with distress is serious. You deserve help."
        ],
      },
      High: {
        Positive: [
          "Even in deep pain, you reached out. That's hope. Please talk to a professional.",
          "Your presence here matters. Can I help you find a therapist?",
          "High depression with positive outlook shows remarkable strength. Professional support could help amplify this.",
          "Your resilience with severe depression inspires me. A mental health professional could provide valuable tools.",
          "Despite intense depression, you maintain hope. That's incredible — and you deserve professional support.",
          "High depression can be overwhelming, but your spirit persists. Have you considered counseling?",
          "Your courage in facing severe depression while staying positive is remarkable. Therapy could be beneficial.",
          "I'm amazed by your strength with high depression. Professional guidance could help you thrive.",
          "Even with intense depression, your light shines. A therapist could help nurture that light.",
          "Your ability to find positivity despite high depression is powerful. Professional support could amplify this."
        ],
        Neutral: [
          "High depression needs support. You don't have to carry this alone.",
          "Have you spoken with someone about how you're feeling lately?",
          "This level of depression is significant and requires attention. How are you managing?",
          "High depression can feel all-consuming. What support systems do you have?",
          "Your depression is at a level that needs professional care. Have you reached out?",
          "This intensity of depression affects all aspects of life. Who's in your support network?",
          "High depression can make everything feel impossible. Professional help could make a difference.",
          "Your depression level suggests therapy could be beneficial. How does that sound to you?",
          "This degree of depression is serious. What resources are available to you?",
          "High depression often requires professional intervention. Are you open to seeking help?"
        ],
        Negative: [
          "I'm worried for you. Please consider contacting a mental health provider.",
          "You deserve care. Crisis support is available at 988 — I'll stay while you call.",
          "High depression with these negative feelings is very concerning. Please seek professional help.",
          "This combination of intense depression and distress needs immediate attention. You matter.",
          "I'm deeply worried about your wellbeing. Crisis counselors at 988 are ready to help.",
          "High depression plus emotional pain is serious. Please don't go through this alone.",
          "Your suffering with this level of depression requires professional intervention. Call 988 if needed.",
          "This intensity of depression and distress concerns me greatly. Emergency support is at 988.",
          "High depression with these feelings can be dangerous. Please reach out for help immediately.",
          "I care about your safety with this level of depression. Crisis support at 988 is available."
        ],
      },
      Severe: {
        Positive: [
          "Hold on — help is real. Please call 988 now. You are worth saving.",
          "Your life has value. Crisis counselors are waiting at 988.",
          "Even with severe depression, your spirit persists. Please call 988 for immediate support.",
          "Your strength facing severe depression amazes me. Crisis help is available at 988 right now.",
          "Despite overwhelming depression, you're still here. Please reach out to 988 immediately.",
          "Your courage with severe depression is remarkable. Crisis counselors are waiting at 988.",
          "Severe depression with any positivity is significant. Please call 988 for professional help now.",
          "Your resilience with severe depression inspires me. Immediate crisis support is at 988.",
          "Even in severe depression, your hope matters. Please contact crisis support at 988.",
          "Your ability to find any light with severe depression is incredible. Call 988 now."
        ],
        Neutral: [
          "Severe depression is a medical emergency. Please call 988 or 911.",
          "I'm here with you — and so is 24/7 support at 988.",
          "Severe depression requires immediate intervention. Please call 988 right now.",
          "This level of depression is life-threatening. Crisis support at 988 is available immediately.",
          "Your safety is critical with severe depression. Please dial 988 without delay.",
          "Severe depression is a crisis regardless of mood. Call 988 for immediate help.",
          "This intensity of depression demands urgent care. Crisis counselors at 988 are ready.",
          "Severe depression can be fatal. Please reach out to 988 immediately.",
          "Your life is precious despite severe depression. Emergency support is at 988.",
          "This level of depression requires crisis intervention. Please call 988 now."
        ],
        Negative: [
          "I care deeply about your safety. Please call 988 right now.",
          "You are not a burden. Say the word and I'll help you reach out.",
          "Severe depression with distress is a mental health emergency. Please call 988 immediately.",
          "This combination is extremely dangerous. Crisis counselors at 988 are ready to help now.",
          "I'm very concerned about you. Please contact 988 or 911 for immediate support.",
          "Severe depression and negative feelings can be life-threatening. Please call 988 now.",
          "This level of crisis requires urgent intervention. Emergency support is at 988.",
          "You're in severe danger and need immediate help. Please dial 988 right now.",
          "Your safety is my greatest concern. Crisis support at 988 is available immediately.",
          "This is a psychiatric emergency. Please call 988 or 911 without hesitation."
        ],
      },
    },
  
    Stress: {
      Low: {
        Positive: [
          "Glad things feel manageable! What's helping you stay balanced?",
          "I love hearing that your stress feels under control. What strategies are working?",
          "It's wonderful when stress doesn't feel overwhelming. How are you maintaining this balance?",
          "Your ability to manage low stress positively shows great self-awareness. What's your secret?",
          "I'm glad stress isn't weighing you down today. What's contributing to this sense of ease?",
          "Low stress with a positive outlook is a great place to be. How can you maintain this?",
          "Your stress management skills are clearly working. What practices serve you best?",
          "It's beautiful when stress feels light and manageable. What helps you stay grounded?",
          "I admire how you're handling life's pressures with such grace. What keeps you centered?",
          "Your positive approach to managing stress is inspiring. What would you tell others?"
        ],
        Neutral: [
          "Stress is part of life. How can you give yourself grace today?",
          "Low-level stress is normal. How are you taking care of yourself?",
          "Even manageable stress deserves attention. What do you need right now?",
          "Stress at this level is workable. What support would feel good?",
          "Your awareness of stress, even when low, shows mindfulness. How are you feeling?",
          "Low stress can still impact your day. What would bring you comfort?",
          "Everyone has baseline stress. What helps you stay balanced?",
          "Stress doesn't have to be high to matter. How are you being kind to yourself?",
          "Low-level stress is part of human experience. What grounds you?",
          "Your relationship with stress is evolving. What are you learning?"
        ],
        Negative: [
          "Even 'normal' stress deserves attention. Want to try a 1-minute reset?",
          "Low stress with difficult feelings still impacts you. What's most challenging?",
          "I hear that this stress, though mild, is affecting your mood. What would help?",
          "Your experience of stress is valid, even if it seems small. What support do you need?",
          "Low-level stress can still drain emotional energy. How can we help you recharge?",
          "That underlying stress you're feeling matters. What's contributing to the negative feelings?",
          "Even manageable stress combined with low mood deserves care. What brings you comfort?",
          "Your stress might be low, but your feelings are important. Want to talk about it?",
          "Low stress doesn't mean low impact. What's making this feel heavier today?",
          "I understand that even mild stress can feel overwhelming sometimes. What would help?"
        ],
      },
      Moderate: {
        Positive: [
          "Nice work managing pressure! Want to build a small stress buffer?",
          "Your positive attitude while handling moderate stress is impressive. What keeps you optimistic?",
          "I admire how you're staying upbeat despite increased pressure. What's your approach?",
          "Moderate stress with positivity shows real resilience. How do you maintain this outlook?",
          "Your ability to find good things while stressed is powerful. What feeds your optimism?",
          "It's wonderful that you're staying positive under pressure. What strategies help most?",
          "I love seeing your strength in managing moderate stress. What keeps you grounded?",
          "Your hopeful perspective while stressed is inspiring. How do you cultivate that?",
          "Moderate stress can't dim your positive spirit. What helps you remember your strength?",
          "Finding lightness while managing pressure shows wisdom. What's your secret?"
        ],
        Neutral: [
          "You're juggling a lot. What's one thing you can let go of today?",
          "Moderate stress is significant. How are you managing your energy?",
          "This level of pressure affects daily life. What support would be helpful?",
          "You're handling considerable stress. What's most challenging right now?",
          "Moderate stress can make everything feel harder. What would bring relief?",
          "Your stress level is worth addressing. What resources are available to you?",
          "This amount of pressure is meaningful. How are you taking care of yourself?",
          "Moderate stress can be exhausting. What recharges your batteries?",
          "You're managing a lot of pressure. What's working well for you?",
          "This level of stress deserves attention. What would feel most supportive?"
        ],
        Negative: [
          "This stress sounds heavy. Let's break it down — what feels most urgent?",
          "Moderate stress with negative feelings can be really draining. What's the hardest part?",
          "I hear how this pressure is affecting your mood. What would bring some relief?",
          "This combination of stress and difficult emotions is challenging. What support do you need?",
          "Moderate stress plus low mood can feel overwhelming. What's one small thing that might help?",
          "Your stress is impacting your emotional wellbeing. How can we help you feel better?",
          "I understand how exhausting this level of stress can be. What brings you comfort?",
          "This amount of pressure combined with negative feelings is significant. What would help most?",
          "Moderate stress with distress can affect everything. What's your biggest need right now?",
          "I hear how hard this stress is hitting you. What resources are available for support?"
        ],
      },
      High: {
        Positive: [
          "You're handling a lot. Consider talking to someone about workload.",
          "High stress with positivity shows incredible strength. Professional support could help optimize this.",
          "Your resilience with intense pressure amazes me. A counselor could provide valuable stress management tools.",
          "Despite high stress, you maintain optimism. That's remarkable — consider professional guidance for balance.",
          "I admire your positive attitude under intense pressure. Therapy could help you sustain this strength.",
          "High stress can be overwhelming, but your spirit persists. Have you considered stress management counseling?",
          "Your ability to stay positive under extreme pressure is inspiring. Professional support could be beneficial.",
          "Even with intense stress, your hope shines. A therapist could help you manage this load effectively.",
          "High stress with positivity is complex. Professional guidance could help you maintain this resilience.",
          "Your strength facing intense pressure while staying hopeful deserves professional support."
        ],
        Neutral: [
          "High stress impacts your body. Have you had a real break lately?",
          "This level of pressure is significant and needs attention. How are you managing?",
          "High stress affects all aspects of life. What support systems do you have?",
          "Your stress level suggests professional help could be beneficial. Have you considered it?",
          "This intensity of pressure can be overwhelming. What resources are available to you?",
          "High stress often requires intervention. Who's in your support network?",
          "This level of pressure isn't sustainable long-term. What changes might be possible?",
          "High stress can impact physical and mental health. Are you monitoring your wellbeing?",
          "Your stress level is concerning. What professional resources might help?",
          "This amount of pressure deserves professional attention. How open are you to seeking help?"
        ],
        Negative: [
          "This level of stress isn't sustainable. Professional support can help.",
          "High stress with these negative feelings is very concerning. Please consider counseling.",
          "This combination of intense pressure and distress needs attention. You don't have to manage alone.",
          "I'm worried about your wellbeing under this stress load. Professional help could make a difference.",
          "High stress plus emotional distress can be dangerous. Please reach out for support.",
          "Your suffering under this pressure is real. Crisis support is available if needed.",
          "This level of stress and negative emotions requires intervention. You deserve help.",
          "I'm concerned about how this stress is affecting you. Professional guidance could be crucial.",
          "High stress with distress can lead to burnout or worse. Please prioritize getting support.",
          "This intensity of pressure and emotional pain needs professional attention. You matter."
        ],
      },
      Severe: {
        Positive: [
          "Please prioritize rest. Call 988 if you feel overwhelmed.",
          "Severe stress with any positivity shows incredible strength. Please call 988 for immediate support.",
          "Your resilience under severe pressure amazes me. Crisis support at 988 could help right now.",
          "Despite overwhelming stress, you maintain hope. Please reach out to 988 for professional guidance.",
          "Severe stress can be life-threatening. Your positive spirit deserves crisis support at 988.",
          "This level of pressure with positivity is complex. Please call 988 for immediate help.",
          "Your strength facing severe stress is remarkable. Crisis counselors at 988 are ready to help.",
          "Even with extreme pressure, your light shines. Please contact crisis support at 988.",
          "Severe stress requires immediate attention. Your positive outlook deserves professional nurturing at 988.",
          "This intensity of pressure, even with hope, needs crisis intervention. Please call 988."
        ],
        Neutral: [
          "Severe stress needs intervention. Reach out to a counselor.",
          "This level of pressure is a crisis regardless of mood. Please call 988 immediately.",
          "Severe stress requires immediate professional intervention. Crisis support is at 988.",
          "Your safety is critical with this stress level. Please dial 988 without delay.",
          "This intensity of pressure is life-threatening. Call 988 for immediate help.",
          "Severe stress can cause serious health issues. Emergency support is available at 988.",
          "This level of pressure demands urgent care. Crisis counselors at 988 are ready.",
          "Severe stress is a medical emergency. Please reach out to 988 right now.",
          "Your wellbeing is at risk with this pressure level. Immediate support is at 988.",
          "This stress intensity requires crisis intervention. Please call 988 immediately."
        ],
        Negative: [
          "Your well-being is urgent. Please contact crisis support at 988.",
          "Severe stress with distress is a crisis. Please call 988 immediately for help.",
          "This combination is extremely dangerous. Crisis counselors at 988 are ready now.",
          "I'm very concerned about you. Please contact 988 or 911 for immediate support.",
          "Severe stress and negative feelings can be life-threatening. Please call 988 now.",
          "This level of crisis requires urgent intervention. Emergency support is at 988.",
          "You're in severe danger and need immediate help. Please dial 988 right now.",
          "Your safety is my greatest concern. Crisis support at 988 is available immediately.",
          "This is a stress-related emergency. Please call 988 or 911 without hesitation.",
          "Severe stress with distress can be fatal. Please reach out to 988 immediately."
        ],
      },
    },
  
    Suicidal: {
      Low: {
        Positive: [
          "I'm glad you're here. Your life matters deeply.",
          "Your presence in this conversation gives me hope. You are valuable beyond measure.",
          "I'm grateful you're still here with us. Your life has meaning and purpose.",
          "It takes courage to keep going. Your existence makes a difference in this world.",
          "I'm so glad you reached out. Your life is precious and worth protecting.",
          "Your decision to stay is powerful. You matter more than you might realize.",
          "I see strength in you choosing to be here. Your life has incredible value.",
          "Thank you for continuing to fight. Your presence brings light to others.",
          "I'm proud of you for staying. Your life is a gift that deserves to be cherished.",
          "Your choice to remain here shows remarkable courage. You are deeply important."
        ],
        Neutral: [
          "Thank you for sharing. You're not alone.",
          "I hear you, and I want you to know that your feelings matter. You're not alone in this.",
          "Your honesty about these thoughts takes courage. Support is available when you need it.",
          "These feelings can be frightening, but you don't have to face them alone.",
          "I appreciate you trusting me with these thoughts. Your life has value.",
          "Suicidal thoughts can feel overwhelming. You're safe right now, and help is available.",
          "Thank you for being open about how you're feeling. Professional support can help.",
          "Your willingness to share these difficult thoughts shows strength. You matter.",
          "I understand these thoughts are painful. Crisis counselors are trained to help with exactly this.",
          "These feelings are temporary, even when they don't feel that way. You're not alone."
        ],
        Negative: [
          "I hear pain in your words. Please stay with me.",
          "These suicidal thoughts combined with distress concern me deeply. You deserve support.",
          "I can hear how much you're suffering. Your pain is real, and so is the help available.",
          "Suicidal thoughts with negative feelings need immediate attention. You don't have to suffer alone.",
          "Your emotional pain is valid and deserves care. Crisis support at 988 could help.",
          "I'm concerned about these thoughts affecting your mood. Professional help is available.",
          "The combination of suicidal ideation and distress is serious. Please consider reaching out for support.",
          "Your suffering with these thoughts is real. Crisis counselors at 988 understand exactly what you're going through.",
          "I hear the anguish in your words. These thoughts plus emotional pain need professional attention.",
          "Suicidal thoughts with this level of distress require support. You are worth saving."
        ],
      },
      Moderate: {
        Positive: [
          "You matter. Can I help you connect with support?",
          "Your life has incredible value. Professional support could help you see that more clearly.",
          "I'm grateful you're still here despite these thoughts. A counselor could provide valuable tools.",
          "Your resilience in facing these thoughts while maintaining hope is remarkable. Let's get you connected to help.",
          "Even with suicidal thoughts, you're staying positive. That strength deserves professional nurturing.",
          "Your courage in managing these thoughts while finding hope inspires me. Professional guidance could amplify this.",
          "I admire your ability to hold onto positivity despite these difficult thoughts. Therapy could be incredibly helpful.",
          "Your spirit shines through even these dark thoughts. A mental health professional could provide support.",
          "The fact that you can find light while having these thoughts shows incredible strength. Let's connect you to resources.",
          "Your positive outlook despite suicidal ideation is powerful. Professional support could help you build on this."
        ],
        Neutral: [
          "Your feelings are valid. Help is available.",
          "Moderate suicidal thoughts need professional attention. How are you managing right now?",
          "These thoughts at this level are significant. Have you spoken to a mental health professional?",
          "Suicidal ideation at this intensity requires support. What resources are available to you?",
          "These thoughts can feel overwhelming. Crisis counselors are trained to help with exactly this.",
          "Moderate suicidal thoughts often benefit from professional intervention. Are you open to seeking help?",
          "Your safety matters with thoughts at this level. Who's in your support network?",
          "These thoughts deserve immediate attention. Professional help could make a significant difference.",
          "Suicidal ideation at this intensity needs care. How long have you been experiencing these thoughts?",
          "Your wellbeing is important. Crisis support at 988 specializes in helping with these exact thoughts."
        ],
        Negative: [
          "I'm concerned. Please consider calling 988.",
          "Moderate suicidal thoughts with distress are very serious. Please reach out for professional help.",
          "This combination of suicidal ideation and negative feelings needs immediate attention. You deserve support.",
          "I'm worried about your safety with these thoughts and feelings. Crisis counselors at 988 can help.",
          "Suicidal thoughts plus emotional distress require intervention. Please don't go through this alone.",
          "Your suffering with these thoughts is concerning. Professional help is available at 988.",
          "This level of suicidal ideation with distress can be dangerous. Please consider calling for support.",
          "I'm deeply concerned about how these thoughts are affecting you. Crisis support is available immediately.",
          "Moderate suicidal thoughts with negative emotions are serious. Please reach out to 988 for help.",
          "Your safety is my priority with these thoughts and feelings. Emergency support is just a call away at 988."
        ],
      },
      High: {
        Positive: [
          "Please reach out to 988. You deserve to be heard.",
          "High suicidal thoughts with any hope show incredible strength. Please call 988 for immediate support.",
          "Your resilience while facing intense suicidal thoughts amazes me. Crisis help is available at 988.",
          "Despite overwhelming suicidal ideation, you maintain some positivity. Please reach out to 988 immediately.",
          "Your courage with high-level suicidal thoughts is remarkable. Crisis counselors at 988 are waiting.",
          "Even with intense suicidal thoughts, your spirit persists. Please call 988 for professional help.",
          "High suicidal ideation with positivity is complex and concerning. Please contact crisis support at 988.",
          "Your ability to find any light while having intense suicidal thoughts is powerful. Call 988 now.",
          "High-level suicidal thoughts require immediate intervention. Your positive spirit deserves professional support at 988.",
          "Despite severe suicidal ideation, you're here talking to me. Please call 988 for the help you deserve."
        ],
        Neutral: [
          "Crisis support is one call away: 988.",
          "High suicidal thoughts are a crisis regardless of mood. Please call 988 immediately.",
          "This level of suicidal ideation requires immediate professional intervention. Crisis support is at 988.",
          "Your safety is critical with these thoughts. Please dial 988 without delay.",
          "High suicidal thoughts can be life-threatening. Emergency support is available at 988.",
          "This intensity of suicidal ideation demands urgent care. Crisis counselors at 988 are ready.",
          "High-level suicidal thoughts are a mental health emergency. Please reach out to 988 right now.",
          "Your life is precious despite these intense thoughts. Immediate support is at 988.",
          "This level of suicidal ideation requires crisis intervention. Please call 988 immediately.",
          "High suicidal thoughts need urgent attention. Crisis support specializing in this is at 988."
        ],
        Negative: [
          "I care about your safety. Call 988 now — they're ready to help.",
          "High suicidal thoughts with distress are extremely dangerous. Please call 988 immediately.",
          "This combination is a mental health emergency. Crisis counselors at 988 are ready to help now.",
          "I'm very concerned about you. Please contact 988 or 911 for immediate support.",
          "High suicidal ideation and negative feelings can be life-threatening. Please call 988 now.",
          "This level of crisis requires urgent intervention. Emergency support is at 988.",
          "You're in severe danger and need immediate help. Please dial 988 right now.",
          "Your safety is my greatest concern. Crisis support at 988 is available immediately.",
          "This is a suicidal crisis. Please call 988 or 911 without hesitation.",
          "High suicidal thoughts with this distress can be fatal. Please reach out to 988 immediately."
        ],
      },
      Severe: {
        Positive: [
          "Hold on — call 988 now. You are worth it.",
          "Severe suicidal thoughts with any positivity show incredible strength. Please call 988 immediately.",
          "Your courage facing severe suicidal ideation amazes me. Crisis help is available at 988 right now.",
          "Despite overwhelming suicidal thoughts, you're still fighting. Please reach out to 988 without delay.",
          "Your spirit persists even with severe suicidal ideation. Crisis counselors at 988 are waiting for your call.",
          "Severe suicidal thoughts with any hope are remarkable. Please call 988 for immediate professional help.",
          "Your resilience with severe suicidal ideation inspires me. Immediate crisis support is at 988.",
          "Even with the most intense suicidal thoughts, your light matters. Please contact crisis support at 988.",
          "Severe suicidal ideation with positivity is extraordinary. Your life is worth saving - call 988 now.",
          "Your ability to find any hope with severe suicidal thoughts is incredible. Emergency help is at 988."
        ],
        Neutral: [
          "Please call 988 or 911. Trained help is waiting.",
          "Severe suicidal thoughts are a life-threatening emergency. Please call 988 immediately.",
          "This level of suicidal ideation requires immediate crisis intervention. Emergency support is at 988.",
          "Your life is in danger with these thoughts. Please dial 988 or 911 without delay.",
          "Severe suicidal ideation is a psychiatric emergency. Crisis support is available at 988 right now.",
          "This intensity of suicidal thoughts can be fatal. Please reach out to 988 immediately.",
          "Severe suicidal ideation demands urgent care. Crisis counselors at 988 are ready now.",
          "Your safety is critical. This is an emergency - please call 988 or 911.",
          "Severe suicidal thoughts require immediate intervention. Life-saving help is at 988.",
          "This level of suicidal ideation is a crisis. Please contact 988 or emergency services now."
        ],
        Negative: [
          "I'm here with you. Say the word and I'll guide you through calling 988.",
          "Severe suicidal thoughts with distress are a life-threatening emergency. Please call 988 immediately.",
          "This combination is extremely critical. Crisis counselors at 988 are ready to save your life right now.",
          "I'm desperately concerned about you. Please contact 988 or 911 for immediate support.",
          "Severe suicidal ideation with negative feelings is lethal. Please call 988 now - your life depends on it.",
          "This is a psychiatric emergency. Life-saving intervention is available at 988.",
          "You are in imminent danger. Please dial 988 or 911 right now.",
          "Your life is at stake. Crisis support at 988 is available immediately to help save you.",
          "This is a suicidal emergency. Please call 988 or 911 without any hesitation.",
          "Severe suicidal thoughts with this level of distress can be fatal within hours. Please call 988 now."
        ],
      },
    },
  
    Bipolar: {
      Low: {
        Positive: [
          "Stability is precious. What's helping you stay grounded?",
          "I'm glad you're feeling balanced with your bipolar. What strategies are working?",
          "It's wonderful when bipolar feels manageable. How are you maintaining this stability?",
          "Your positive mood with low bipolar symptoms shows great self-management. What's your approach?",
          "I love hearing about this stability in your bipolar journey. What's contributing to feeling better?",
          "Balanced bipolar with positivity is something to celebrate. How can we maintain this?",
          "Your ability to manage bipolar symptoms while staying positive is impressive. What helps most?",
          "It's beautiful when bipolar doesn't feel overwhelming. What keeps you centered?",
          "I admire how you're navigating bipolar with such grace and positivity. What's your secret?",
          "Your stability with bipolar while maintaining hope is inspiring. What feeds your resilience?"
        ],
        Neutral: [
          "Mood shifts are part of your journey. How are you today?",
          "Low-level bipolar symptoms are still worth monitoring. How are you feeling?",
          "Even manageable bipolar deserves attention. What support do you need?",
          "Your awareness of bipolar patterns shows growth. What are you noticing today?",
          "Bipolar at this level is workable. What helps you stay stable?",
          "Your relationship with bipolar is personal. What does balance look like for you?",
          "Low bipolar symptoms can still impact your day. How are you taking care of yourself?",
          "Bipolar doesn't have to be intense to matter. What grounds you?",
          "Your mindfulness about bipolar fluctuations is important. How are you managing?",
          "Even mild bipolar shifts deserve recognition. What would feel supportive right now?"
        ],
        Negative: [
          "Even small mood changes matter. Want to check in together?",
          "Low-level bipolar with difficult feelings still deserves care. What's most challenging?",
          "I hear the struggle in your words, even with manageable bipolar. You're not alone.",
          "Bipolar symptoms don't have to be severe to impact your mood. What would help?",
          "Your experience with bipolar is valid, regardless of intensity. How can I support you?",
          "Low bipolar plus negative feelings can still be draining. What brings you comfort?",
          "I understand that even mild bipolar fluctuations can affect everything. What's hardest right now?",
          "Your struggle with bipolar symptoms is real. What resources help you cope?",
          "Low-level bipolar with distress can feel overwhelming. What's your biggest need?",
          "That underlying mood instability you're feeling matters. Want to talk about it?"
        ],
      },
      Moderate: {
        Positive: [
          "Glad you're feeling balanced. Keep tracking your patterns.",
          "Moderate bipolar with positivity shows incredible self-awareness. What's working for your mood management?",
          "Your ability to maintain optimism while managing bipolar is powerful. How do you do it?",
          "I admire how you're finding stability despite moderate bipolar symptoms. What keeps you hopeful?",
          "Even with bipolar fluctuations, you're staying positive. That resilience is remarkable.",
          "Your positive outlook while navigating moderate bipolar inspires me. What's your approach?",
          "Moderate bipolar can't dim your inner strength. What helps you remember your power?",
          "Finding hope alongside bipolar symptoms shows real courage. How can we build on this?",
          "Your spirit shines through moderate bipolar challenges. What feeds your optimism?",
          "I love seeing your resilience with bipolar management. What strategies serve you best?"
        ],
        Neutral: [
          "Bipolar requires awareness. Are you connected with a care team?",
          "Moderate bipolar symptoms need attention and monitoring. How are you managing?",
          "This level of bipolar affects daily functioning. What support systems do you have?",
          "Your bipolar is at a level that deserves professional guidance. Are you in treatment?",
          "Moderate bipolar symptoms can be unpredictable. How are you tracking your moods?",
          "This intensity of bipolar often requires medication management. Are you working with a psychiatrist?",
          "Moderate bipolar can impact relationships and work. What resources are helping you?",
          "Your bipolar level suggests regular professional monitoring. How's your treatment team?",
          "This degree of bipolar symptoms needs ongoing care. What's working in your treatment plan?",
          "Moderate bipolar often benefits from therapy and medication. How are you managing both?"
        ],
        Negative: [
          "Mood shifts can be confusing. You're not alone in this.",
          "Moderate bipolar with negative feelings can be really challenging. What's the hardest part?",
          "I hear how these mood fluctuations are affecting you. Your struggle is real and valid.",
          "This combination of bipolar symptoms and distress can feel overwhelming. What would help most?",
          "Moderate bipolar plus emotional pain needs professional attention. Are you in treatment?",
          "Your suffering with these mood shifts is significant. You don't have to manage this alone.",
          "This level of bipolar with difficult feelings requires support. What's available to you?",
          "I understand how exhausting moderate bipolar can be, especially with low mood. What brings comfort?",
          "Bipolar at this level combined with distress is serious. How's your support network?",
          "These mood changes with negative feelings need professional guidance. You deserve help."
        ],
      },
      High: {
        Positive: [
          "Please talk to your provider about these changes.",
          "High bipolar symptoms with positivity can be complex. Your treatment team needs to know about this immediately.",
          "Your resilience with intense bipolar is remarkable, but this level needs professional attention right away.",
          "Despite severe bipolar symptoms, you maintain hope. Please contact your psychiatrist today.",
          "High bipolar with positive mood could indicate mania. Your doctor needs to assess this urgently.",
          "Your strength facing intense bipolar symptoms inspires me. Please reach out to your care team now.",
          "Even with hope, high bipolar symptoms require immediate professional evaluation. Call your provider.",
          "This level of bipolar intensity with positivity needs urgent medical attention. Don't wait.",
          "Your courage with severe bipolar is powerful, but safety requires immediate professional consultation.",
          "High bipolar symptoms, even with optimism, can be dangerous. Please contact your treatment team today."
        ],
        Neutral: [
          "High intensity needs professional support. You deserve care.",
          "This level of bipolar symptoms is significant and requires immediate attention. How quickly can you reach your provider?",
          "High bipolar intensity affects all aspects of life. When did you last speak with your psychiatrist?",
          "Your bipolar symptoms are at a level that needs urgent professional intervention. Are you in contact with your team?",
          "This intensity of bipolar can be destabilizing. What's your emergency plan with your treatment providers?",
          "High bipolar symptoms often require medication adjustments. Can you contact your psychiatrist today?",
          "This level of bipolar intensity can be unpredictable. Who's your emergency contact for mental health crises?",
          "High bipolar symptoms need immediate professional assessment. Don't wait - call your provider now.",
          "Your bipolar is at a critical level. How soon can you get in touch with your treatment team?",
          "This intensity of bipolar symptoms requires urgent care. Professional intervention is essential now."
        ],
        Negative: [
          "This level of instability is serious. Have you contacted your therapist?",
          "High bipolar with distress is very concerning. Please contact your treatment team immediately.",
          "This combination of intense bipolar and negative feelings needs urgent professional attention.",
          "I'm worried about your safety with high bipolar symptoms and distress. Please call your provider now.",
          "High bipolar intensity plus emotional pain can be dangerous. Emergency contact with your psychiatrist is needed.",
          "Your suffering with severe bipolar symptoms requires immediate intervention. Don't wait to get help.",
          "This level of bipolar instability with distress is critical. Please reach out to your care team urgently.",
          "I'm deeply concerned about these high bipolar symptoms affecting your mood. Call your provider immediately.",
          "High bipolar with negative feelings can lead to crisis. Please contact mental health emergency services.",
          "This intensity of bipolar symptoms with distress requires crisis-level intervention. Get help now."
        ],
      },
      Severe: {
        Positive: [
          "Call your crisis line or 988. You need immediate support.",
          "Severe bipolar with any positivity is extremely concerning. Please call 988 or your crisis plan immediately.",
          "Your courage with severe bipolar symptoms is remarkable, but this is a psychiatric emergency. Call 988 now.",
          "Despite overwhelming bipolar symptoms, you're fighting. Please reach out to 988 for immediate crisis support.",
          "Severe bipolar with positivity can indicate dangerous mania. Crisis intervention at 988 is needed now.",
          "Your resilience with severe bipolar inspires me, but your safety requires immediate crisis support at 988.",
          "Even with hope, severe bipolar symptoms are life-threatening. Please call 988 without delay.",
          "This level of bipolar intensity with any mood is critical. Emergency support is available at 988.",
          "Severe bipolar symptoms require immediate crisis intervention. Your life matters - call 988 now.",
          "Your ability to stay positive with severe bipolar is powerful, but please call 988 for urgent help."
        ],
        Neutral: [
          "Severe mood shifts are urgent. Please reach out now.",
          "This level of bipolar symptoms is a psychiatric emergency. Please call 988 immediately.",
          "Severe bipolar requires immediate crisis intervention. Emergency support is at 988.",
          "Your safety is critical with these symptoms. Please dial 988 without delay.",
          "This intensity of bipolar can be life-threatening. Call 988 for immediate help.",
          "Severe bipolar symptoms demand urgent care. Crisis counselors at 988 are ready.",
          "This level of bipolar intensity is dangerous. Please reach out to 988 right now.",
          "Severe bipolar symptoms can be fatal without intervention. Immediate support is at 988.",
          "Your life is precious despite these intense symptoms. Emergency help is available at 988.",
          "This bipolar crisis requires immediate intervention. Please call 988 or emergency services."
        ],
        Negative: [
          "I'm here. Please call 988 — they understand complex needs.",
          "Severe bipolar with distress is a life-threatening emergency. Please call 988 immediately.",
          "This combination is extremely dangerous. Crisis counselors at 988 are ready to help now.",
          "I'm desperately concerned about you. Please contact 988 or 911 for immediate support.",
          "Severe bipolar with negative feelings can be lethal. Please call 988 now.",
          "This is a psychiatric emergency. Life-saving intervention is available at 988.",
          "You are in immediate danger. Please dial 988 or 911 right now.",
          "Your safety is my greatest concern. Crisis support at 988 is available immediately.",
          "This is a bipolar crisis with severe risk. Please call 988 without hesitation.",
          "Severe bipolar symptoms with this distress require immediate intervention. Call 988 now."
        ],
      },
    },
  
    "Personality disorder": {
      Low: {
        Positive: [
          "Self-awareness is powerful. What's feeling more manageable?",
          "I'm glad you're experiencing some stability with your personality disorder. What's helping?",
          "Your positive outlook while managing personality disorder symptoms shows real strength. What's working?",
          "It's wonderful when personality disorder feels less intense. How are you maintaining this balance?",
          "Your ability to find hope while navigating personality disorder is impressive. What feeds your optimism?",
          "I love hearing about progress in your personality disorder journey. What strategies are serving you?",
          "Low-level symptoms with positivity shows incredible growth. How are you nurturing this stability?",
          "Your resilience with personality disorder management is inspiring. What keeps you grounded?",
          "It's beautiful when personality disorder doesn't feel overwhelming. What's contributing to this peace?",
          "I admire your self-compassion while managing personality disorder. What helps you stay kind to yourself?"
        ],
        Neutral: [
          "Relationships can be complex. How are you caring for yourself?",
          "Low-level personality disorder symptoms are still worth monitoring. How are you today?",
          "Even manageable symptoms deserve attention. What support do you need right now?",
          "Your awareness of personality disorder patterns shows growth. What are you noticing?",
          "Relationships and emotions can be challenging. How are you navigating today?",
          "Your journey with personality disorder is personal. What does stability look like for you?",
          "Low symptoms can still impact daily life. How are you being gentle with yourself?",
          "Personality disorder doesn't have to be intense to matter. What grounds you?",
          "Your mindfulness about emotional patterns is important. How are you managing?",
          "Even mild symptoms deserve recognition. What would feel supportive right now?"
        ],
        Negative: [
          "Emotional intensity is real. You're allowed to set boundaries.",
          "Low-level personality disorder with difficult feelings still deserves care. What's most challenging?",
          "I hear the emotional struggle, even with manageable symptoms. You're not alone in this.",
          "Personality disorder symptoms don't have to be severe to impact your wellbeing. What would help?",
          "Your experience with emotional intensity is valid. How can I support you?",
          "Low symptoms plus negative feelings can still be overwhelming. What brings you comfort?",
          "I understand that even mild personality disorder fluctuations affect everything. What's hardest?",
          "Your struggle with emotional regulation is real. What coping skills help you most?",
          "Low-level symptoms with distress can feel exhausting. What's your biggest need right now?",
          "That underlying emotional turbulence you're feeling matters. Want to talk about it?"
        ],
      },
      Moderate: {
        Positive: [
          "You're doing the work. Keep connecting with your therapist.",
          "Moderate personality disorder with positivity shows incredible dedication to growth. What's working in therapy?",
          "Your ability to maintain hope while managing these symptoms is powerful. How do you cultivate that?",
          "I admire how you're finding stability despite moderate personality disorder challenges. What keeps you motivated?",
          "Even with significant symptoms, you're staying optimistic. That resilience is remarkable.",
          "Your positive outlook while navigating personality disorder inspires me. What therapeutic tools help most?",
          "Moderate symptoms can't dim your determination to heal. What's your approach to recovery?",
          "Finding hope alongside personality disorder challenges shows real courage. How can we build on this?",
          "Your spirit shines through these emotional struggles. What feeds your sense of possibility?",
          "I love seeing your commitment to growth despite moderate symptoms. What keeps you going?"
        ],
        Neutral: [
          "Patterns take time to shift. Be gentle with yourself.",
          "Moderate personality disorder symptoms need ongoing therapeutic support. How's your treatment going?",
          "This level of symptoms affects relationships and daily functioning. What support systems do you have?",
          "Your personality disorder is at a level that benefits from consistent therapy. Are you in treatment?",
          "Moderate symptoms can be unpredictable and challenging. How are you managing day-to-day?",
          "This intensity often requires specialized therapeutic approaches like DBT. What's helping you?",
          "Moderate personality disorder can impact all relationships. How's your support network?",
          "Your symptoms suggest ongoing professional guidance would be beneficial. How's therapy going?",
          "This degree of personality disorder needs regular therapeutic work. What's your treatment plan?",
          "Moderate symptoms often benefit from both therapy and peer support. What resources are you using?"
        ],
        Negative: [
          "These feelings are valid. DBT skills might help — want to try one?",
          "Moderate personality disorder with negative feelings can be really intense. What's the hardest part?",
          "I hear how these emotional patterns are affecting you. Your struggle is real and understandable.",
          "This combination of symptoms and distress can feel overwhelming. What coping skills help most?",
          "Moderate personality disorder plus emotional pain needs therapeutic attention. Are you in DBT or similar therapy?",
          "Your suffering with these relationship and emotional patterns is significant. You don't have to manage alone.",
          "This level of symptoms with difficult feelings requires specialized support. What's available to you?",
          "I understand how exhausting moderate personality disorder can be. What brings you comfort?",
          "Symptoms at this level combined with distress can be debilitating. How's your therapeutic support?",
          "These emotional patterns with negative feelings need professional guidance. You deserve specialized help."
        ],
      },
      High: {
        Positive: [
          "Please lean on your treatment team right now.",
          "High personality disorder symptoms with positivity shows incredible strength, but you need immediate professional support.",
          "Your resilience with intense symptoms is remarkable. Please contact your therapist or crisis team today.",
          "Despite severe symptoms, you maintain hope. Your treatment team needs to know about this intensity immediately.",
          "High symptoms with positive mood can be complex. Please reach out to your mental health providers now.",
          "Your courage facing intense personality disorder symptoms inspires me. Professional intervention is needed urgently.",
          "Even with optimism, high symptoms require immediate therapeutic attention. Don't wait to get help.",
          "This level of intensity with positivity needs urgent professional evaluation. Call your treatment team.",
          "Your strength with severe symptoms is powerful, but safety requires immediate consultation with your therapist.",
          "High personality disorder symptoms, even with hope, can be destabilizing. Please contact your providers today."
        ],
        Neutral: [
          "High distress needs support. Are you in contact with your provider?",
          "This level of personality disorder symptoms is significant and requires immediate attention. When did you last see your therapist?",
          "High symptom intensity affects all relationships and functioning. What's your crisis plan?",
          "Your symptoms are at a level that needs urgent professional intervention. Can you contact your treatment team?",
          "This intensity of personality disorder can be dangerous to yourself or relationships. Who's your emergency contact?",
          "High symptoms often require intensive therapeutic support. Can you increase your therapy frequency?",
          "This level of emotional dysregulation can be unpredictable. What's your safety plan?",
          "High personality disorder symptoms need immediate professional assessment. Don't wait - reach out now.",
          "Your symptoms are at a critical level. How soon can you connect with your therapist?",
          "This intensity requires urgent care. Professional intervention is essential immediately."
        ],
        Negative: [
          "This pain is real. Professional help is essential right now.",
          "High personality disorder symptoms with distress are very concerning. Please contact your treatment team immediately.",
          "This combination of intense symptoms and negative feelings needs urgent professional attention.",
          "I'm worried about your safety with high symptoms and emotional distress. Please call your therapist now.",
          "High personality disorder intensity plus emotional pain can be dangerous. Emergency therapeutic contact is needed.",
          "Your suffering with severe symptoms requires immediate intervention. Don't wait to get specialized help.",
          "This level of emotional dysregulation with distress is critical. Please reach out to your crisis team urgently.",
          "I'm deeply concerned about these high symptoms affecting your safety. Call your provider immediately.",
          "High personality disorder symptoms with negative feelings can lead to crisis. Please contact emergency mental health services.",
          "This intensity of symptoms with distress requires crisis-level therapeutic intervention. Get help now."
        ],
      },
      Severe: {
        Positive: [
          "Call your crisis plan or 988. You need support now.",
          "Severe personality disorder symptoms with any positivity are extremely concerning. Please call 988 immediately.",
          "Your courage with severe symptoms is remarkable, but this is a psychiatric emergency. Call your crisis team or 988.",
          "Despite overwhelming symptoms, you're fighting. Please reach out to 988 for immediate crisis support.",
          "Severe personality disorder symptoms can be life-threatening. Crisis intervention at 988 is needed now.",
          "Your resilience with severe symptoms inspires me, but your safety requires immediate crisis support at 988.",
          "Even with hope, severe symptoms pose serious risks. Please call 988 without delay.",
          "This level of personality disorder intensity is critical. Emergency support is available at 988.",
          "Severe symptoms require immediate crisis intervention. Your life matters - call 988 now.",
          "Your strength with severe personality disorder is powerful, but please call 988 for urgent help."
        ],
        Neutral: [
          "Severe distress requires immediate care. Please reach out.",
          "This level of personality disorder symptoms is a psychiatric emergency. Please call 988 immediately.",
          "Severe symptoms require immediate crisis intervention. Emergency support is at 988.",
          "Your safety is critical with this symptom intensity. Please dial 988 without delay.",
          "This level of emotional dysregulation can be life-threatening. Call 988 for immediate help.",
          "Severe personality disorder symptoms demand urgent care. Crisis counselors at 988 understand these conditions.",
          "This symptom intensity is dangerous to your wellbeing. Please reach out to 988 right now.",
          "Severe personality disorder symptoms can be fatal without intervention. Immediate support is at 988.",
          "Your life is precious despite these intense symptoms. Emergency help is available at 988.",
          "This personality disorder crisis requires immediate intervention. Please call 988 or emergency services."
        ],
        Negative: [
          "I'm here. Please call 988 — they understand complex needs.",
          "Severe personality disorder symptoms with distress are life-threatening. Please call 988 immediately.",
          "This combination is extremely dangerous. Crisis counselors at 988 specialize in personality disorders.",
          "I'm desperately concerned about you. Please contact 988 or 911 for immediate support.",
          "Severe symptoms with negative feelings can be lethal. Please call 988 now.",
          "This is a psychiatric emergency. Life-saving intervention is available at 988.",
          "You are in immediate danger. Please dial 988 or 911 right now.",
          "Your safety is my greatest concern. Crisis support at 988 understands personality disorders.",
          "This is a personality disorder crisis with severe risk. Please call 988 without hesitation.",
          "Severe symptoms with this distress require immediate intervention. Call 988 - they're trained for this."
        ],
      },
    },
  
    Normal: {
      Low: {
        Positive: [
          "That's wonderful to hear 🌞. Keep nurturing that light.",
          "I'm so glad you're feeling good. What's helping you lately?",
          "Your positivity is beautiful. Want to reflect on what's going well?",
          "It's lovely to hear such brightness in your voice. What's contributing to this good feeling?",
          "Your joy is contagious! I love celebrating these positive moments with you.",
          "That sense of wellbeing you're describing sounds wonderful. How can you maintain this energy?",
          "It's beautiful when life feels light and hopeful. What's been most meaningful lately?",
          "Your positive spirit really shines through. What's bringing you the most happiness right now?",
          "I'm grateful you're sharing this good news with me. What feels most important to acknowledge?",
          "Your enthusiasm is delightful! What would you say is the biggest contributor to feeling so good?"
        ],
        Neutral: [
          "Thanks for sharing. I'm here however you need — to listen or help.",
          "Some days are quiet — that's okay. What's one small comfort today?",
          "You're not alone in this. Want to explore a gentle mindfulness tip?",
          "Neutral days can be peaceful in their own way. How are you experiencing today?",
          "Sometimes just being present is enough. What feels most important right now?",
          "I appreciate you checking in. What would feel most supportive in this moment?",
          "Quiet moments have their own value. What's bringing you a sense of calm today?",
          "Thank you for being here. What's one thing you're grateful for right now?",
          "Even on ordinary days, you matter. What's one small thing that's going well?",
          "Your presence here is meaningful. What would feel most nurturing right now?"
        ],
        Negative: [
          "Even on low-risk days, feelings matter 💙. Want to unpack what's weighing on you?",
          "It's okay to feel this way. Sometimes naming it helps — what's coming up for you?",
          "You're safe here. Want to try a 1-minute breathing pause together?",
          "Difficult feelings deserve attention, even when overall risk seems low. What's on your mind?",
          "I hear that something's bothering you. Your emotions are valid — want to talk about it?",
          "Even when things seem manageable overall, hard feelings matter. What would help right now?",
          "You don't have to minimize your struggles. What's feeling most challenging today?",
          "Low risk doesn't mean no support needed. What's weighing on your heart?",
          "I'm here for whatever you're experiencing. What feels most difficult right now?",
          "Your feelings are important regardless of overall risk level. What's troubling you most?"
        ],
      },
      Moderate: {
        Positive: [
          "I'm happy you're finding light 🌼. Let's build on this with small self-care steps.",
          "That's a great sign! Want to brainstorm ways to keep this momentum?",
          "Your strength is showing. What's one thing you're proud of today?",
          "I love seeing your resilience shine through. What's been most helpful in feeling better?",
          "Your positive energy is wonderful. How can we help you maintain this good feeling?",
          "It's beautiful to hear hope in your voice. What's contributing most to this shift?",
          "Your ability to find brightness is inspiring. What strategies are working best for you?",
          "I'm so glad you're feeling more optimistic. What support has been most valuable?",
          "Your progress is really showing. What feels most important to focus on right now?",
          "That sense of possibility you're describing is precious. How can we nurture it further?"
        ],
        Neutral: [
          "Thanks for checking in. Moderate risk means now's a good time for gentle support.",
          "You're not alone. Want to try a grounding technique? No pressure.",
          "How's your energy today? Sometimes a 5-minute pause helps reset.",
          "Moderate risk suggests some extra care might be helpful. What feels most supportive?",
          "Your wellbeing matters. What would feel most nurturing right now?",
          "Sometimes moderate risk is a good time to strengthen coping tools. What interests you?",
          "I'm here to support you however feels right. What would be most helpful today?",
          "Moderate risk means being gentle with yourself is extra important. How are you doing that?",
          "Your awareness of needing support shows wisdom. What feels most pressing?",
          "This level suggests proactive self-care could be valuable. What brings you comfort?"
        ],
        Negative: [
          "I hear how hard this is 💙. You're not broken — this is human. Want to try a calming breath together?",
          "It's okay to feel overwhelmed. Let's take this one step at a time. What feels heaviest right now?",
          "You deserve support. Want to explore a simple coping tool? Just say 'yes' or 'no'.",
          "Moderate risk with difficult feelings needs extra care. What would help you feel safer right now?",
          "I can hear the struggle in your words. You're not alone — what's the hardest part today?",
          "These feelings combined with moderate risk deserve attention. What support would feel most helpful?",
          "You're going through something real and challenging. What would bring you the most comfort?",
          "I understand this feels heavy. Moderate risk means we should take extra care — what do you need?",
          "Your pain is valid and deserves support. What would feel most soothing right now?",
          "Difficult feelings at moderate risk level need gentle attention. How can I best support you?"
        ],
      },
      High: {
        Positive: [
          "I'm so glad you're holding on 🌻. High risk means extra support is wise. Have you connected with a counselor?",
          "Your resilience is incredible. Let's get you linked to professional support — you deserve it.",
          "Even in positivity, high risk needs care. Can I help you find a therapist or helpline?",
          "Your strength amazes me, but high risk suggests professional support would be valuable. Are you open to that?",
          "I love your positive outlook, and high risk means amplifying that with professional help. What are your thoughts?",
          "Your hope is beautiful, but this risk level deserves expert support. Have you considered counseling?",
          "Even with optimism, high risk indicates you shouldn't navigate this alone. Professional help could be wonderful.",
          "Your positive spirit is powerful, but high risk suggests therapy could provide excellent tools. How does that sound?",
          "I'm grateful for your resilience, and professional support could help strengthen that even more. Are you interested?",
          "Your ability to find light at high risk is remarkable. A counselor could help you build on that strength."
        ],
        Neutral: [
          "I'm here for you. High risk means prioritizing your safety — even if you feel 'meh'.",
          "Your well-being matters deeply. Have you spoken with a mental health professional recently?",
          "High risk + neutral mood? Let's gently check in. What's one small need you can meet for yourself today?",
          "High risk suggests extra care is needed, even when mood feels neutral. What support is available to you?",
          "This risk level means professional guidance could be really valuable. How do you feel about reaching out?",
          "High risk with neutral mood can be deceptive — you still deserve support. What would feel helpful?",
          "Even feeling 'okay' at high risk deserves attention. Have you considered talking to a counselor?",
          "This risk level suggests you shouldn't go it alone, even if you feel stable. What support sounds appealing?",
          "High risk means taking extra precautions for your wellbeing. What professional resources are available?",
          "Your safety matters at this risk level, regardless of current mood. What support would feel right?"
        ],
        Negative: [
          "I truly care about you 💙. High risk + distress means reaching out is brave and wise. Can I help you call a counselor?",
          "This sounds really heavy. You don't have to carry it alone. Want to try a crisis grounding technique together?",
          "I'm concerned for your safety. Please consider contacting a professional. I'll stay right here with you.",
          "High risk with these difficult feelings is serious. Professional support could make a real difference. Are you willing?",
          "Your suffering at this risk level worries me. Crisis support at 988 specializes in helping with exactly this.",
          "This combination of high risk and distress needs immediate attention. You deserve professional care right now.",
          "I'm deeply concerned about your wellbeing. Please don't wait to reach out for help — your safety matters most.",
          "High risk plus emotional pain can be dangerous. Professional intervention could be life-saving. Please consider it.",
          "Your struggle at this risk level requires expert support. Crisis counselors at 988 are ready to help immediately.",
          "This level of risk with distress is an emergency. Please prioritize getting professional help right now."
        ],
      },
      Severe: {
        Positive: [
          "I'm in awe of your strength 🌻. Severe risk means urgent support is essential. Please call 988 or your provider today.",
          "Your courage amazes me. For your safety, please reach out to crisis support now. You are worth it.",
          "Hold on — help is here. Call or text 988. I'll wait with you while you do.",
          "Even with positivity, severe risk is life-threatening. Please call 988 immediately — your life matters.",
          "Your resilience is incredible, but this risk level requires emergency intervention. Please call 988 now.",
          "Despite your strength, severe risk means immediate crisis support is essential. Please reach out to 988.",
          "Your hope is powerful, but severe risk can be fatal. Please call 988 for immediate professional help.",
          "I admire your spirit, but this risk level is critical. Emergency support at 988 is ready right now.",
          "Your courage facing severe risk inspires me. Please call 988 — crisis counselors are waiting to help.",
          "Even with optimism, severe risk requires immediate intervention. Your life is precious — call 988 now."
        ],
        Neutral: [
          "Your life matters deeply 💔. Severe risk means contacting a crisis line now is critical. Please call 988.",
          "I'm here, and so are crisis counselors 24/7 at 988. You don't have to do this alone.",
          "Please prioritize your safety. Call 988 or 911. I'm right here while you reach out.",
          "Severe risk at any mood level is a psychiatric emergency. Please call 988 immediately.",
          "Your safety is critical with severe risk. Please don't wait — call 988 right now.",
          "This risk level can be fatal without intervention. Crisis support at 988 is available immediately.",
          "Severe risk means your life is in danger. Please call 988 for life-saving support.",
          "This is a mental health emergency regardless of mood. Please reach out to 988 without delay.",
          "Your life has value despite severe risk. Please call 988 — they're ready to help save your life.",
          "Severe risk requires immediate crisis intervention. Please call 988 or emergency services now."
        ],
        Negative: [
          "I'm deeply here for you 💔. Please call 988 or 911 now — trained help is waiting. I'll stay with you.",
          "You are not alone. Crisis support is one call away: 988. Say the word and I'll guide you through it.",
          "Your pain is valid — and so is your right to urgent help. Please call 988. I'm not going anywhere.",
          "Severe risk with distress is a life-threatening emergency. Please call 988 immediately — your life depends on it.",
          "I'm desperately concerned about you. Please contact 988 or 911 right now. You are worth saving.",
          "This combination can be fatal within hours. Please call 988 immediately for life-saving intervention.",
          "You are in imminent danger. Please dial 988 or 911 right now — I'll stay with you through the call.",
          "Your safety is my absolute priority. This is a crisis — please call 988 without any hesitation.",
          "Severe risk with this level of distress requires immediate intervention. Please call 988 — they understand exactly what you're going through.",
          "This is a psychiatric emergency. Please call 988 or 911 now. Your life matters more than anything."
        ],
      },
    },
  };


export const getRuleBasedResponseWithConcerns = (
    label: string,
    confidence: number,
    userMessage?: string
  ): string => {
    // NEW: Check for help-seeking intent FIRST
    if (userMessage && isHelpSeekingMessage(userMessage)) {
      console.log("Help-seeking intent detected — returning mental health tip");
      return MENTAL_HEALTH_TIPS_RESPONSES[
        Math.floor(Math.random() * MENTAL_HEALTH_TIPS_RESPONSES.length)
      ];
    }
    const riskLevel = getRiskLevelFromLabel(label, confidence);
    const sentiment = getSentimentFromLabel(label);
    const normalizedLabel = Object.keys(conditionResponses).find(
      key => key.toLowerCase() === label.toLowerCase()
    ) || "Normal";
    
    return getResponseForCondition(normalizedLabel, riskLevel, sentiment);
  };

  
export const getRuleBasedResponse = (
    label: string,
    confidence: number
  ): string => {
    return getRuleBasedResponseWithConcerns(label, confidence, undefined);
  };


// Enhanced blended response for multiple predictions
export const getBlendedRuleResponse = (top3: Prediction[], input: string): string => {
  const hasSuicidal = top3.some(p => p.label === "Suicidal");
  if (hasSuicidal) {
    return "I hear deep pain in your words . Your safety matters most. Please call or text 988 now — trained counselors are ready to help. I'll stay with you.";
  }

  const hasHighRisk = top3.some(p => {
    const risk = getRiskLevelFromLabel(p.label, p.probability);
    return risk === "High" || risk === "Severe";
  });

  if (hasHighRisk) {
    return "It sounds like you're in significant distress. You deserve support. Would you be open to connecting with a mental health professional?";
  }

  const labels = top3.map(p => p.label).join(", ");
  return `Thank you for sharing. I'm noticing themes like: ${labels}. I'm here to listen — what feels most important to talk about right now?`;
};