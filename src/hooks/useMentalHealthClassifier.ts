/* eslint-disable @typescript-eslint/no-explicit-any */
import { useEffect, useRef, useState } from 'react';

declare const ort: any;

export type Prediction = {
  label: string;
  probability: number;
};

const MODEL_URL = '/web_model/mental_health_model.onnx';
const VOCAB_URL = '/web_model/vocabulary.json';
const MAX_SEQ_LEN = 256;

export const useMentalHealthClassifier = () => {
  const sessionRef = useRef<any>(null);
  const tokenizerRef = useRef<Record<string, number> | null>(null);
  const [isModelLoaded, setIsModelLoaded] = useState(false);
  const [isTokenizerLoaded, setIsTokenizerLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const init = async () => {
      try {
        console.group(" Initializing Mental Health Classifier");
        
        // Load tokenizer with better error handling
        console.log("Loading vocabulary from:", VOCAB_URL);
        const vocabRes = await fetch(VOCAB_URL);
        
        if (!vocabRes.ok) {
          const contentType = vocabRes.headers.get('content-type');
          const responseText = await vocabRes.text();
          
          console.error("Failed to load vocabulary:", {
            status: vocabRes.status,
            statusText: vocabRes.statusText,
            contentType,
            responsePreview: responseText.substring(0, 200)
          });
          
          throw new Error(`Failed to load vocabulary: ${vocabRes.status} ${vocabRes.statusText}. Response was ${contentType}: ${responseText.substring(0, 100)}...`);
        }
        
        const vocabData = await vocabRes.json();
        
        if (!vocabData.word2idx) {
          console.error("Vocabulary structure:", Object.keys(vocabData));
          throw new Error("Vocabulary JSON missing 'word2idx' field. Available fields: " + Object.keys(vocabData).join(', '));
        }
        
        tokenizerRef.current = vocabData.word2idx;
        setIsTokenizerLoaded(true);
        console.log(" Vocabulary loaded. Sample tokens:", Object.entries(tokenizerRef.current!).slice(0, 5));

        // Load ONNX model with error handling
        console.log("Loading ONNX model from:", MODEL_URL);
        
        // Check if ONNX Runtime is available
        if (typeof ort === 'undefined') {
          throw new Error("ONNX Runtime not loaded. Make sure to include the ONNX Runtime script in your HTML.");
        }
        
        const session = await ort.InferenceSession.create(MODEL_URL);
        sessionRef.current = session;
        setIsModelLoaded(true);
        console.log("ONNX model loaded successfully");
      

        console.groupEnd();
      } catch (e) {
        console.groupEnd();
        const errorMessage = e instanceof Error ? e.message : 'Unknown error';
        console.error("Failed to load model or tokenizer:", errorMessage);
        setError(errorMessage);
        setIsModelLoaded(false);
        setIsTokenizerLoaded(false);
      }
    };

    init();
  }, []);

  const CONTRACTION_FIXES: Record<string, string> = {
    'im': "i'm",
    'cant': "can't",
    'dont': "don't",
    'wont': "won't",
    'isnt': "isn't",
    'arent': "aren't",
    'wasnt': "wasn't",
    'werent': "weren't",
    'shouldnt': "shouldn't",
    'couldnt': "couldn't",
    'wouldnt': "wouldn't",
    'theres': "there's",
    'thats': "that's",
    'whats': "what's",
    'hes': "he's",
    'shes': "she's",
    'its': "it's",
    'youre': "you're",
    'theyre': "they're",
    'were': "we're"
  };

  function expandContractions(text: string): string {
    return text.split(/\s+/).map(word => {
      const cleanWord = word.toLowerCase().replace(/[^\w]/g, '');
      return CONTRACTION_FIXES[cleanWord] || word;
    }).join(' ');
  }

  const tokenize = (text: string): { inputIds: number[], attentionMask: number[] } => {
    console.group("🔤 Tokenizing Input Text");
    console.log("Input text:", text);

    const processedText = expandContractions(text);
    console.log("After contraction expansion:", processedText);

    if (!tokenizerRef.current) {
      console.warn("Tokenizer not loaded yet — using fallback");
      const words = processedText.toLowerCase().match(/\b[\w']+\b/g) || [];
      console.log("Cleaned words (fallback):", words);
      const ids = words.slice(0, MAX_SEQ_LEN).map((word, i) => (word.charCodeAt(0) % 14999) + 1);
      const paddedIds = [...ids, ...Array(MAX_SEQ_LEN - ids.length).fill(0)];
      const mask = paddedIds.map(id => id === 0 ? 0 : 1);
      console.log("Fallback tokenized:", { inputIds: paddedIds, attentionMask: mask });
      console.groupEnd();
      return { inputIds: paddedIds, attentionMask: mask }; // Return the fallback tokens
    }

    const words = processedText.toLowerCase().match(/\b[\w']+\b/g) || [];
    console.log("Cleaned words:", words);

    const ids = words.map(word => {
      const tokenId = tokenizerRef.current![word] || 1; // 1 = <UNK>
      console.log(`"${word}" → token ID: ${tokenId}`);
      return tokenId;
    });

    if (ids.length > MAX_SEQ_LEN) {
      console.warn(`Truncating from ${ids.length} to ${MAX_SEQ_LEN} tokens`);
      ids.length = MAX_SEQ_LEN;
    }

    const paddedIds = [...ids, ...Array(MAX_SEQ_LEN - ids.length).fill(0)]; // 0 = <PAD>
    const attentionMask = paddedIds.map(id => id === 0 ? 0 : 1);

    console.log("Final tokenized input:", {
      inputIds: paddedIds,
      attentionMask: attentionMask,
      nonZeroTokens: paddedIds.filter(id => id !== 0).length
    });
    console.groupEnd();

    return { inputIds: paddedIds, attentionMask };
  };

  const predict = async (text: string): Promise<Prediction[]> => {
    if (error) {
      throw new Error(`Model initialization failed: ${error}`);
    }
    
    if (!sessionRef.current || !isModelLoaded || !isTokenizerLoaded) {
      throw new Error("Model or tokenizer not loaded");
    }

    console.group("Running Model Prediction");
    console.log("Original input text:", text);

    const { inputIds, attentionMask } = tokenize(text);

    // Create tensors
    const feeds = {
      input_ids: new ort.Tensor('int64', new BigInt64Array(inputIds.map(BigInt)), [1, MAX_SEQ_LEN]),
      attention_mask: new ort.Tensor('int64', new BigInt64Array(attentionMask.map(BigInt)), [1, MAX_SEQ_LEN])
    };

    const inputTensor = feeds.input_ids;
    const maskTensor = feeds.attention_mask;
    console.log(" Input tensor data (first 10):", inputIds.slice(0, 10));
    console.log("Mask tensor data (first 10):", attentionMask.slice(0, 10));

    // Run inference
    console.log("Running inference...");
    const startTime = performance.now();
    const results = await sessionRef.current.run({
      input_ids: inputTensor,
      attention_mask: maskTensor
    });
    const endTime = performance.now();
    console.log(`Inference completed in ${(endTime - startTime).toFixed(2)}ms`);

    const logitsTensor = results.logits;
    const logitsData = logitsTensor.data as Float32Array;
    const logits = Array.from(logitsData);

    console.log("Raw logits:", logits.map(l => l.toFixed(4)));

    // Softmax
    const exps = logits.map(x => Math.exp(x));
    const sumExps = exps.reduce((a, b) => a + b, 0);
    const probs = exps.map(x => x / sumExps);

    console.log(" Probabilities after softmax:", probs.map(p => (p * 100).toFixed(2) + "%"));

    const labels = [
      "Anxiety",
      "Bipolar",
      "Depression",
      "Normal",
      "Personality disorder",
      "Stress",
      "Suicidal",
    ];

    const predictions = labels.map((label, i) => ({
      label,
      probability: probs[i]
    })).sort((a, b) => b.probability - a.probability);

    console.log("Top prediction:", predictions[0]);
    console.log("All predictions:", predictions);
    console.groupEnd();

    return predictions;
  };

  return { 
    predict, 
    isModelLoaded: isModelLoaded && isTokenizerLoaded,
    error 
  };
};