/* eslint-disable @typescript-eslint/no-explicit-any */
import { useEffect, useState } from 'react';
import { DialogueContext } from '@/utils/therapeuticFlow';

let generator: any = null;

export const useLocalChatbot = () => {
  const [isReady, setIsReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loadingStatus, setLoadingStatus] = useState<string>('');

  useEffect(() => {
    const init = async () => {
      try {
        console.log("🧠 Initializing AI chat model...");
        setLoadingStatus('Initializing...');

        // Dynamic import with better error handling
        let pipeline: any = null;
        let env: any = null;
        
        try {
          const mod: any = await import(/* @vite-ignore */ '@xenova/transformers');
          pipeline = mod?.pipeline;
          env = mod?.env;
          
          if (env) {
            // Enhanced environment configuration for better stability
            env.allowLocalModels = true;
            env.allowRemoteModels = true;
            env.remoteURL = 'https://huggingface.co/';
            
            // Configure backends with fallback options
            env.backends = {
              onnx: {
                wasm: {
                  numThreads: 1, // Reduced threads for stability
                  wasmPaths: {
                    'ort-wasm.wasm': 'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.17.1/dist/ort-wasm.wasm',
                    'ort-wasm-simd.wasm': 'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.17.1/dist/ort-wasm-simd.wasm',
                    'ort-wasm-threaded.wasm': 'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.17.1/dist/ort-wasm-threaded.wasm'
                  }
                }
              }
            };
            
            // Set execution providers in order of preference
            env.executionProviders = ['wasm', 'cpu'];
          }
        } catch (importError) {
          console.log("❌ '@xenova/transformers' import failed:", importError);
          throw new Error("Could not load transformers library");
        }

        if (pipeline) {
          // Simplified model configurations - focus on working remote models first
          const modelConfigs = [
            
            {
              name: 'Local DistilGPT-2',
              path: '/models/distilgpt2/',
              options: {
                quantized: true,
                device: 'wasm',
                local_files_only: true,
                use_cache: false // Disable cache for local models
              }
            }
          ];

          let modelLoaded = false;
          
          for (const config of modelConfigs) {
            if (modelLoaded) break;
            
            try {
              console.log(`🔄 Trying model: ${config.name}`);
              setLoadingStatus(`Loading ${config.name}...`);
              
              // Skip pre-flight check for local models
              if (!config.options.local_files_only) {
                try {
                  const modelUrl = `https://huggingface.co/${config.path}/resolve/main/config.json`;
                  const response = await fetch(modelUrl, { 
                    method: 'HEAD',
                    mode: 'cors'
                  });
                  
                  if (!response.ok) {
                    console.log(`❌ Model ${config.name} not accessible (status: ${response.status})`);
                    continue;
                  }
                } catch (checkError) {
                  console.log(`❌ Could not verify model ${config.name} availability:`, checkError);
                  continue;
                }
              } else {
                console.log(`📁 Using local model: ${config.name}`);
              }
              
              // Create pipeline with enhanced error handling and retry logic
              const createPipeline = async (config: any, attempt: number = 1) => {
                const maxAttempts = 2;
                
                try {
                  return await pipeline('text-generation', config.path, {
                    ...config.options,
                    progress_callback: (progress: any) => {
                      if (progress.status === 'downloading') {
                        const percent = Math.round((progress.progress || 0) * 100);
                        setLoadingStatus(`Downloading ${config.name}: ${percent}%`);
                        console.log(`📥 ${progress.name}: ${percent}%`);
                      } else if (progress.status === 'loading') {
                        setLoadingStatus(`Loading ${config.name}...`);
                      } else if (progress.status === 'error') {
                        console.log(`❌ Progress error for ${config.name}:`, progress);
                      }
                    }
                  });
                } catch (error: any) {
                  if (attempt < maxAttempts && error.message?.includes('backend')) {
                    console.log(`🔄 Retry attempt ${attempt + 1} for ${config.name} with different settings...`);
                    
                    // Try with simplified options on retry
                    const simplifiedOptions = {
                      device: 'wasm',
                      quantized: false, // Disable quantization on retry
                      local_files_only: config.options.local_files_only,
                      use_cache: false
                    };
                    
                    const retryConfig = { ...config, options: simplifiedOptions };
                    return createPipeline(retryConfig, attempt + 1);
                  }
                  throw error;
                }
              };
              
              const loadPromise = createPipeline(config);
              
              // Increased timeout to 120 seconds
              const timeoutPromise = new Promise((_, reject) => 
                setTimeout(() => reject(new Error(`Model loading timeout after 120s for ${config.name}`)), 120000)
              );
              
              generator = await Promise.race([loadPromise, timeoutPromise]);
              
              console.log(`✅ Successfully loaded model: ${config.name}`);
              setLoadingStatus(`${config.name} loaded successfully!`);
              modelLoaded = true;
              break;
              
            } catch (modelError: any) {
              console.log(`❌ Failed with model ${config.name}:`, modelError.message || modelError);
              
              // Skip fallback attempts for now - they're causing more issues
              // We'll rely on the simplified retry logic within createPipeline instead
            }
          }

          if (!modelLoaded) {
            console.log("⚠️ No AI models could be loaded - using rule-based fallback");
            setError("Could not load AI model - using intelligent fallback responses");
            setLoadingStatus('Using fallback mode');
          } else {
            setLoadingStatus('Ready!');
          }
          
        } else {
          console.log("📝 '@xenova/transformers' not available — using rule-based fallback");
          setError("AI model not available - using rule-based responses");
          setLoadingStatus('Fallback mode');
        }

        setIsReady(true);
        console.log("✅ Chatbot ready");
        
      } catch (error: any) {
        console.error("🔥 Initialization error:", error);
        setError(`Initialization failed: ${error.message || error}`);
        setLoadingStatus('Failed - using fallback');
        setIsReady(true); // Still set ready so fallback works
      }
    };

    init();
  }, []);

  const generateTherapeuticResponse = async (
    history: { from: "user" | "bot"; content: string }[],
    context: DialogueContext
  ) => {
    if (generator) {
      try {
        const { riskLevel, sentiment, currentState, selectedStrategy } = context;

        // Improved system prompt for therapeutic context
        const systemPrompt = `You are a compassionate, trauma-informed mental health companion. 

Core principles:
- Validate emotions with warmth and without judgment
- NEVER diagnose, prescribe, or give medical advice
- Keep responses supportive, brief (1-2 sentences), and human-like
- If risk is severe, prioritize safety and crisis resources
- Suggest gentle coping strategies only when appropriate
- Follow the user's lead - never force techniques
- Use empathetic "I" statements to show presence

Current session context:
- Risk Assessment: ${riskLevel}
- Emotional Tone: ${sentiment}
- Conversation Phase: ${currentState}
- Active Strategy: ${selectedStrategy || "none"}

Respond with empathy, validation, and appropriate support.`;

        // Build conversation context
        let prompt = systemPrompt + "\n\n";
        
        // Include recent conversation history (last 4 exchanges to manage context length)
        const recentHistory = history.slice(-8); // Last 8 messages (4 exchanges)
        
        for (const msg of recentHistory) {
          if (msg.from === "user") {
            prompt += `Human: ${msg.content}\n`;
          } else {
            prompt += `Assistant: ${msg.content}\n`;
          }
        }
        prompt += "Assistant:";

        const output = await generator(prompt, {
          max_new_tokens: 80,
          temperature: 0.8,
          repetition_penalty: 1.15,
          do_sample: true,
          top_p: 0.92,
          top_k: 40,
          pad_token_id: generator.tokenizer?.pad_token_id || 50256,
          eos_token_id: generator.tokenizer?.eos_token_id || 50256
        });

        let reply = output[0].generated_text
          .slice(prompt.length)
          .split('\n')[0] // Take only first line to avoid multi-turn responses
          .replace(/^(Assistant:|Human:)/i, '') // Remove any role prefixes
          .replace(/<\/?[^>]+(>|$)/g, "") // Remove HTML-like tags
          .replace(/\s+/g, ' ')
          .trim();

        // Ensure response isn't empty and add strategy guidance if needed
        if (!reply || reply.length < 10) {
          return generateFallbackResponse(history, context);
        }

        // Add strategy-specific guidance for coping phase
        if (currentState === "COPING_STRATEGY" && selectedStrategy && 
            !/(breathe|breath|ground|journal|write|calm|pause|relax)/i.test(reply)) {
          
          const strategyPrompts: Record<string, string> = {
            breathing: "Let's breathe together: In for 4... hold for 4... out for 6. ",
            grounding: "Let's ground ourselves: Name 3 things you see, 2 you hear, 1 you feel. ",
            journal: "Try writing: 'Right now I feel...' and 'What I need is...' ",
            distraction: "Let's pause together: Think of 5 things that make you smile. ",
            affirmation: "Repeat gently: 'I am safe. I am worthy. This will pass.' "
          };
          
          if (strategyPrompts[selectedStrategy]) {
            reply = strategyPrompts[selectedStrategy] + reply;
          }
        }

        return reply.length > 200 ? reply.substring(0, 200) + "..." : reply;
        
      } catch (aiError: any) {
        console.log("AI generation error, using fallback:", aiError.message || aiError);
        return generateFallbackResponse(history, context);
      }
    }

    return generateFallbackResponse(history, context);
  };

  const generateFallbackResponse = (
    history: { from: "user" | "bot"; content: string }[],
    context: DialogueContext
  ) => {
    const { riskLevel, sentiment, currentState, selectedStrategy } = context;
    const lastUserMessage = history.filter(m => m.from === "user").slice(-1)[0]?.content?.toLowerCase() || "";

    // Crisis intervention for high-risk situations
    if (riskLevel === "Severe" || /suicide|kill|die|hurt myself|end it all/i.test(lastUserMessage)) {
      return "I'm really concerned about you right now. Please reach out to someone who can help immediately: Call 988 (Suicide & Crisis Lifeline) or 911. You're not alone in this.";
    }

    // Strategy-specific responses
    if (currentState === "COPING_STRATEGY" && selectedStrategy) {
      const strategies: Record<string, string> = {
        breathing: "Let's breathe together: Inhale for 4 seconds... hold for 4... exhale for 6. I'm right here with you. How does that feel?",
        grounding: "Let's ground together: Can you name 3 things you see around you, 2 things you hear, and 1 thing you can touch? Take your time.",
        journal: "Sometimes writing helps. Try completing: 'What I'm feeling right now is...' and 'What I need is...' No pressure, just whatever comes to mind.",
        distraction: "Let's give your mind a gentle break. Can you think of 5 songs that make you feel better? Or maybe 5 favorite movies?",
        affirmation: "Let's try some gentle words together: 'I am safe right now. I am not alone. This feeling will pass.' How do those words feel?"
      };
      return strategies[selectedStrategy] || "I'm here with you. What feels most helpful right now?";
    }

    // Enhanced sentiment-based responses
    const isNegativeSentiment = sentiment && (
      sentiment.toString().toLowerCase().includes("negative") || 
      sentiment.toString().toLowerCase().includes("sad") ||
      sentiment.toString().toLowerCase().includes("angry") ||
      sentiment.toString().toLowerCase().includes("anxious") ||
      sentiment.toString().toLowerCase().includes("fearful") ||
      sentiment.toString().toLowerCase().includes("worried")
    );
    
    if (isNegativeSentiment || riskLevel === "Moderate") {
      const supportiveResponses = [
        "That sounds really difficult. I can hear how much you're struggling right now.",
        "Thank you for sharing that with me. It takes courage to open up about difficult feelings.",
        "I'm here with you. Those feelings sound overwhelming right now.",
        "What you're going through sounds really hard. You don't have to face this alone.",
        "I can sense the weight of what you're carrying. Your feelings are completely valid."
      ];
      return supportiveResponses[Math.floor(Math.random() * supportiveResponses.length)];
    }

    // Keyword-based contextual responses
    if (/anxious|anxiety|worry|worried|scared|panic|nervous/i.test(lastUserMessage)) {
      const anxietyResponses = [
        "Anxiety can feel so overwhelming. You're safe right now, and these feelings will pass. Would you like to try a grounding exercise together?",
        "I hear how anxious you're feeling. Sometimes when anxiety hits, it helps to remind ourselves that we're safe in this moment. What's one thing that usually helps you feel calmer?",
        "Those anxious feelings sound really intense. Remember, you've gotten through difficult moments before. What's one small thing you can do right now to show yourself kindness?"
      ];
      return anxietyResponses[Math.floor(Math.random() * anxietyResponses.length)];
    }

    if (/sad|sadness|depressed|depression|down|hopeless|empty/i.test(lastUserMessage)) {
      const depressionResponses = [
        "I hear how heavy things feel for you right now. These difficult emotions are valid, and you don't have to carry them alone. What's one small thing that might bring you a tiny bit of comfort?",
        "Depression can make everything feel so much harder. Thank you for reaching out - that takes real strength. How are you taking care of your basic needs today?",
        "Those feelings of sadness sound really overwhelming. You matter, and your pain matters. Is there someone in your life you feel safe talking to about this?"
      ];
      return depressionResponses[Math.floor(Math.random() * depressionResponses.length)];
    }

    if (/stress|stressed|overwhelm|overwhelmed|too much|can't cope/i.test(lastUserMessage)) {
      const stressResponses = [
        "That sounds like so much to handle. It makes complete sense that you'd feel overwhelmed. Sometimes breaking things down into smaller pieces can help. What feels most urgent right now?",
        "When everything feels like too much, it's okay to just focus on the next small step. You don't have to solve everything at once. What's one thing you could let go of today?",
        "Stress can make our minds race with all the things we think we should be handling. Right now, though, you're here, you're breathing, and that's enough. What would help you feel a little more grounded?"
      ];
      return stressResponses[Math.floor(Math.random() * stressResponses.length)];
    }

    if (/better|good|okay|fine|improving|grateful|positive/i.test(lastUserMessage) && !isNegativeSentiment) {
      const positiveResponses = [
        "I'm glad to hear you're feeling a bit better. Those moments of feeling okay are important, even if they're small. What's helping you feel this way?",
        "It sounds like something is going well for you today. That's wonderful. Sometimes it helps to notice and appreciate these better moments.",
        "I can hear a bit more lightness in what you're sharing. What's been different or helpful lately?"
      ];
      return positiveResponses[Math.floor(Math.random() * positiveResponses.length)];
    }

    // Default empathetic responses
    const defaultResponses = [
      "I'm here to listen. Tell me more about what's on your mind.",
      "Thank you for sharing with me. What feels most important for you to talk about right now?",
      "I'm glad you're here. How are you taking care of yourself today?",
      "Your feelings matter, and I'm here with you. What would feel most supportive right now?",
      "I can sense there's something important you want to share. Take your time - I'm here with you."
    ];

    return defaultResponses[Math.floor(Math.random() * defaultResponses.length)];
  };

  return { 
    generateTherapeuticResponse, 
    isReady, 
    error, 
    hasAiModel: !!generator,
    loadingStatus 
  };
};