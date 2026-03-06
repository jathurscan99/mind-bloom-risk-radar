/* eslint-disable @typescript-eslint/no-explicit-any */
import * as tf from '@tensorflow/tfjs';
import { useState, useEffect, useCallback, useRef } from 'react';

class DebugLogger {
  private static instance: DebugLogger;
  private isDebugMode: boolean = true;
  private logs: Array<{ timestamp: string; level: string; message: string; data?: any }> = [];
  private maxLogs: number = 1000;

  static getInstance(): DebugLogger {
    if (!DebugLogger.instance) {
      DebugLogger.instance = new DebugLogger();
    }
    return DebugLogger.instance;
  }

  setDebugMode(enabled: boolean) {
    this.isDebugMode = enabled;
    this.log('info', `Debug mode ${enabled ? 'enabled' : 'disabled'}`);
  }

  private log(level: 'debug' | 'info' | 'warn' | 'error', message: string, data?: any) {
    const timestamp = new Date().toISOString();
    const logEntry = { timestamp, level, message, data };
    
    this.logs.push(logEntry);
    if (this.logs.length > this.maxLogs) {
      this.logs.shift();
    }

    if (this.isDebugMode) {
      const consoleMethod = console[level] || console.log;
      if (data !== undefined) {
        consoleMethod(`[FederatedModel:${level.toUpperCase()}] ${timestamp} - ${message}`, data);
      } else {
        consoleMethod(`[FederatedModel:${level.toUpperCase()}] ${timestamp} - ${message}`);
      }
    }
  }

  debug(message: string, data?: any) { this.log('debug', message, data); }
  info(message: string, data?: any) { this.log('info', message, data); }
  warn(message: string, data?: any) { this.log('warn', message, data); }
  error(message: string, data?: any) { this.log('error', message, data); }

  getLogs(level?: string): typeof this.logs {
    if (level) {
      return this.logs.filter(log => log.level === level);
    }
    return [...this.logs];
  }

  clearLogs() {
    this.logs = [];
    this.info('Debug logs cleared');
  }

  exportLogs(): string {
    return JSON.stringify(this.logs, null, 2);
  }
}

const debugLogger = DebugLogger.getInstance();

export type AssessmentType = 'daily' | 'weekly' | 'full';
export type RiskCategory = 'Minimal Risk' | 'Low Risk' | 'Moderate Risk' | 'High Risk';

export interface ModelPaths {
  final_model: string;
  final_preprocessor: string;
  stage_models: Record<AssessmentType, string>;
  stage_preprocessors: Record<AssessmentType, string>;
}

export interface ModelLoadStatus {
  daily: boolean;
  weekly: boolean;
  full: boolean;
  isInitialized: boolean;
}

export interface PreprocessorConfig {
  assessment_type: string;
  feature_names: string[];
  categorical_cols?: string[];
  feature_encodings: Record<string, Record<string, number>>;
  label_encoder_classes: string[];
  num_classes: number;
  needs_padding: boolean;
  target_padding_size: number;
  padding_value: number;
  
  pipeline_info: {
    pipeline_type: string;
    steps: Array<{
      name: string;
      type: string;
      transformers?: {
        numeric?: {
          type: string;
          steps: {
            imputer: {
              type: string;
            };
            scaler: {
              type: string;
              scale: number[];
              mean: number[];
              var: number[];
            };
          };
        };
        categorical?: {
          type: string;
          steps: {
            imputer: {
              type: string;
            };
            onehot: {
              type: string;
              categories: string[][];
              drop_idx: number[];
            };
          };
        };
      };
      
      scores?: number[];
      selected_features_mask?: boolean[];
      selected_features_count?: number;
      k?: number;
    }>;
    transformers: Record<string, any>;
    feature_flow: Record<string, any>;
    step_names: string[];
  };
  scaler_config: {
    numeric: {
      type: string;
      scale: number[];
      mean: number[];
      var: number[];
    };
  };
  bypass_feature_selection?: boolean;
}

export interface AssessmentData {
  [key: string]: string | number | undefined | null;
}

export interface ProcessedRow extends AssessmentData {
  // Risk indicators
  Growing_Stress_Level?: number;
  Work_Interest_Binary?: number;
  Social_Weakness_Level?: number;
  Changes_Habits_Level?: number;
  Mental_Health_History_Level?: number;
  Mental_Health_Interview_Level?: number;
  
  // Composite features
  behavioral_change_score?: number;
  social_isolation_score?: number;
  emotional_instability_score?: number;
  mental_health_awareness_score?: number;
  support_system_score?: number;
  stress_isolation_interaction?: number;
  crisis_risk_score?: number;
  resilience_score?: number;
}

export interface PredictionResult {
  risk_score: number;
  risk_category: RiskCategory;
  confidence: number;
  assessment_type: AssessmentType;
  model_used: AssessmentType;
  class_probabilities?: Record<string, number>;
  debug_info?: {
    input_features_count: number;
    processed_features_count: number;
    model_output_shape: number[];
    preprocessing_metadata: any;
  };
}

export interface ModelInfo {
  assessment_type: string;
  num_classes: number;
  feature_count: number;
  available_classes: string[];
  required_features: string[];
}

export interface UseFederatedModelStatus extends ModelLoadStatus {
  isLoading: boolean;
  error: string | null;
  retryCount: number;
}

export interface UseFederatedModelReturn extends UseFederatedModelStatus {
  calculateRiskScore: (data: AssessmentData, type?: AssessmentType) => Promise<PredictionResult>;
  getRiskCategory: (score: number) => RiskCategory;
  validateData: (data: AssessmentData, type: AssessmentType) => boolean;
  getModelInfo: (type: AssessmentType) => ModelInfo | null;
  getRequiredFeatures: (type: AssessmentType) => string[];
  isModelLoaded: (type: AssessmentType) => boolean;
  retryLoading: () => Promise<void>;
  // Debug methods
  getDebugLogs: (level?: string) => any[];
  clearDebugLogs: () => void;
  setDebugMode: (enabled: boolean) => void;
  exportDebugInfo: () => string;
  getTensorFlowMemory: () => any;
}

const getRiskThresholds = (assessmentType: AssessmentType) => {
  switch (assessmentType) {
    case 'daily':
      return {
        high: 0.60,
        moderate: 0.35,
        low: 0.15,
      };
    case 'weekly':
      return {
        high: 0.65,
        moderate: 0.40,
        low: 0.20,
      };
    case 'full':
    default:
      return {
        high: 0.70,
        moderate: 0.45,
        low: 0.25,
      };
  }
};
const CLASS_TO_SCORE: Record<RiskCategory, number> = {
  'Minimal Risk': 3,
  'Low Risk': 7,
  'Moderate Risk': 12,
  'High Risk': 18,
};

const REQUIRED_FEATURES: Record<AssessmentType, string[]> = {
  daily: [
    'Mood_Swings', 'growing_stress', 
    'coping_struggles', 'work_interest', 'social_weakness'
  ],
  weekly: [
    'days_indoors', 'growing_stress', 
    'coping_struggles', 'work_interest', 'social_weakness', 
    'changes_habits', 'mood_swings'
  ],
  full: [
    'days_indoors', 'self_employed', 
    'growing_stress', 'mood_swings', 'coping_struggles', 
    'mental_health_history', 'family_history', 'mental_health_interview', 
    'work_interest', 'social_weakness', 'changes_habits', 
    'care_options', 'treatment'
  ],
};

export class FeatureEngineering {
  private static readonly BINARY_FIELDS = [
    'family_history', 'self_employed', 'treatment', 'coping_struggles'
  ];

  private static readonly MOOD_MAP: Record<string, number> = {
    low: 0, medium: 1, high: 2
  };

  private static readonly RISK_MAPPINGS = [
    { field: 'growing_stress', target: 'Growing_Stress_Level', mapping: { no: 0, maybe: 1, yes: 2 } },
    { field: 'work_interest', target: 'Work_Interest_Binary', mapping: { yes: 0, maybe: 1, no: 2 } },
    { field: 'social_weakness', target: 'Social_Weakness_Level', mapping: { no: 0, maybe: 1, yes: 2 } },
    { field: 'changes_habits', target: 'Changes_Habits_Level', mapping: { no: 0, maybe: 1, yes: 2 } },
    { field: 'mental_health_history', target: 'Mental_Health_History_Level', mapping: { no: 0, maybe: 1, yes: 2 } },
    { field: 'mental_health_interview', target: 'Mental_Health_Interview_Level', mapping: { no: 0, maybe: 1, yes: 2 } }
  ];

  // Field name mappings to handle different naming conventions
  private static readonly FIELD_MAPPINGS: Record<string, string[]> = {
    'Gender': ['gender'],
    'Occupation': ['occupation'],
    'Days_Indoors': ['days_indoors'],
    'Growing_Stress': ['growing_stress', 'Growing_Stress_Level'],
    'Work_Interest': ['work_interest', 'Work_Interest_Binary'],
    'Social_Weakness': ['social_weakness', 'Social_Weakness_Level'],
    'Changes_Habits': ['changes_habits', 'Changes_Habits_Level'],
    'Mental_Health_History': ['mental_health_history', 'Mental_Health_History_Level'],
    'mental_health_interview': ['Mental_Health_Interview_Level']
  };

  static process(
    row: AssessmentData, 
    assessmentType: string, 
    preprocessorConfig?: PreprocessorConfig
  ): ProcessedRow {
    console.debug(`Starting feature engineering for ${assessmentType} assessment`, {
      inputKeys: Object.keys(row),
      hasPreprocessorConfig: !!preprocessorConfig
    });
    let processed = { ...row };
    const startTime = performance.now();
    
    if (preprocessorConfig) {
      processed = this.applyOneHotEncoding(processed, preprocessorConfig);
      debugLogger.debug('One-hot encoding applied');
    }

    processed = this.createBaseFeatures(processed);
    debugLogger.debug('Base features created', { processedKeys: Object.keys(processed) });
    
    processed = this.createRiskIndicators(processed);
    debugLogger.debug('Risk indicators created', { riskFields: this.RISK_MAPPINGS.map(m => m.target) });
    
    processed = this.createCompositeFeatures(processed, assessmentType);
    debugLogger.debug('Composite features created');

    const endTime = performance.now();
    debugLogger.debug(`Feature engineering completed in ${(endTime - startTime).toFixed(2)}ms`, {
      originalFeatureCount: Object.keys(row).length,
      processedFeatureCount: Object.keys(processed).length,
      assessmentType
    });

    return processed;
  }

  private static createBaseFeatures(row: AssessmentData): ProcessedRow {
    const processed: ProcessedRow = { ...row };
    
    // Convert binary fields
    this.BINARY_FIELDS.forEach(field => {
      if (processed[field] !== undefined) {
        const value = String(processed[field]).trim().toLowerCase();
        processed[field] = value === 'yes' ? 1 : 0;
      }
    });

    // Convert mood swings
    if (processed.Mood_Swings !== undefined || processed.mood_swings !== undefined) {
      const moodField = processed.Mood_Swings !== undefined ? 'Mood_Swings' : 'mood_swings';
      const value = String(processed[moodField]).trim().toLowerCase();
      const convertedValue = this.MOOD_MAP[value] ?? 0;
      processed.Mood_Swings = convertedValue;
      processed.mood_swings = convertedValue;
      
      debugLogger.debug(`Mood swings conversion`, {
        field: moodField,
        converted: convertedValue,
        mapping: this.MOOD_MAP
      });
    }

    return processed;
  }

  private static createRiskIndicators(row: ProcessedRow): ProcessedRow {
    const processed: ProcessedRow = { ...row };
    
    this.RISK_MAPPINGS.forEach(({ field, target, mapping }) => {
      if (processed[field] !== undefined) {
        const originalValue = processed[field];
        const value = String(processed[field]).trim().toLowerCase();
        const convertedValue = mapping[value] ?? 0;
        processed[target] = convertedValue;
        
        debugLogger.debug(`Risk indicator conversion: ${field} -> ${target}`, {
          original: originalValue,
          converted: convertedValue,
          mapping
        });
      }
    });

    return processed;
  }

  private static applyOneHotEncoding(
    row: ProcessedRow, 
    config: PreprocessorConfig
  ): ProcessedRow {
    debugLogger.debug('Starting one-hot encoding', {
      categoricalCols: config.categorical_cols,
      inputKeys: Object.keys(row)
    });

    const processed: ProcessedRow = { ...row };
    
    const columnTransformerStep = config.pipeline_info?.steps?.find(
      step => step.name === 'columntransformer'
    );
    
    if (!columnTransformerStep?.transformers?.categorical?.steps?.onehot || !config.categorical_cols) {
      debugLogger.warn('No one-hot encoder configuration found');
      return processed;
    }

    const oneHotConfig = columnTransformerStep.transformers.categorical.steps.onehot;

    // Apply one-hot encoding for each categorical column
    config.categorical_cols.forEach((colName, colIndex) => {
      if (colIndex >= oneHotConfig.categories.length) return;

      const categories = oneHotConfig.categories[colIndex];
      const dropIdx = oneHotConfig.drop_idx[colIndex];
      
      // Get the original categorical value (before any numeric conversion)
      const originalValue = this.getOriginalCategoricalValue(processed, colName);
      
      if (originalValue !== null) {
        // Create one-hot encoded features
        categories.forEach((category, categoryIdx) => {
          // Skip the dropped category
          if (categoryIdx === dropIdx) {
            debugLogger.debug(`Skipping dropped category: ${category} for ${colName}`);
            return;
          }
          
          const normalizedCategory = this.normalizeValue(category);
          const featureName = `${colName}_${category}`;
          const isMatch = this.normalizeValue(originalValue) === this.normalizeValue(category);
          processed[featureName] = isMatch ? 1 : 0;
          debugLogger.debug(`One-hot feature created: ${featureName}`, {
            originalValue,
           
            category,
           
            normalizedCategory,
            isMatch,
            value: processed[featureName]
          });
        });
      } else {
        // Handle missing values
        categories.forEach((category, categoryIdx) => {
          if (categoryIdx !== dropIdx) {
            processed[`${colName}_${category}`] = 0;
          }
        });
      }
    });

    return processed;
  }

  private static getOriginalCategoricalValue(row: ProcessedRow, colName: string): string | null {
    // Check direct field name first
    if (row[colName] !== undefined && row[colName] !== null) {
      return String(row[colName]);
    }
    
    // Check alternative field names
    const alternatives = this.FIELD_MAPPINGS[colName] || [];
    for (const altName of alternatives) {
      if (row[altName] !== undefined && row[altName] !== null) {
        return String(row[altName]);
      }
    }
    
    return null;
  }

  private static normalizeValue(value: string): string {
    return value.trim().toLowerCase().replace(/\s+/g, ' ').replace(/_/g, ' ');
  }

  private static createCompositeFeatures(row: ProcessedRow, assessmentType: string): ProcessedRow {
    const processed: ProcessedRow = { ...row };
    
    // Emotional instability score (all assessments)
    processed.emotional_instability_score = this.calculateEmotionalInstabilityScore(processed);

    // Weekly and full assessment features
    if (['weekly', 'full'].includes(assessmentType.toLowerCase())) {
      processed.behavioral_change_score = this.calculateBehavioralChangeScore(processed);
      processed.social_isolation_score = this.calculateSocialIsolationScore(processed);
    }

    // Full assessment specific features
    if (assessmentType.toLowerCase() === 'full') {
      processed.mental_health_awareness_score = this.calculateMentalHealthAwarenessScore(processed);
      processed.support_system_score = this.calculateSupportSystemScore(processed);
    }

    // Interaction features
    this.createInteractionFeatures(processed);

    debugLogger.debug(`Composite features created for ${assessmentType}`, {
      emotional_instability_score: processed.emotional_instability_score,
      behavioral_change_score: processed.behavioral_change_score,
      social_isolation_score: processed.social_isolation_score
    });

    return processed;
  }

  private static calculateBehavioralChangeScore(row: ProcessedRow): number {
    const values: number[] = [];
    if (row.Changes_Habits_Level !== undefined) values.push(row.Changes_Habits_Level / 2);
    if (row.Work_Interest_Binary !== undefined) values.push(row.Work_Interest_Binary / 2);
    return values.length > 0 ? values.reduce((a, b) => a + b, 0) / values.length : 0;
  }

  private static calculateSocialIsolationScore(row: ProcessedRow): number {
    const values: number[] = [];
    if (row.Social_Weakness_Level !== undefined) values.push(row.Social_Weakness_Level / 2);
    
    // Handle Days_Indoors mapping
    const daysIndoorsValue = row.Days_Indoors || row.days_indoors;
    if (daysIndoorsValue !== undefined) {
      const daysMap: Record<string, number> = {
        'go out every day': 0,
        '1-14 days': 7,
        '15-30 days': 22.5,
        '31-60 days': 45.5,
        'more than 2 months': 70,
      };
      const normalizedKey = String(daysIndoorsValue).trim().toLowerCase();
      const days = daysMap[normalizedKey] ?? 14;
      values.push(days / 70);
    }
    
    return values.length > 0 ? values.reduce((a, b) => a + b, 0) / values.length : 0;
  }

  private static calculateEmotionalInstabilityScore(row: ProcessedRow): number {
    const values: number[] = [];
    
    const moodValue = row.Mood_Swings ?? row.mood_swings;
    if (moodValue !== undefined) values.push((moodValue as number) / 2);
    
    if (row.Growing_Stress_Level !== undefined) values.push(row.Growing_Stress_Level / 2);
    
    const copingValue = row.Coping_Struggles ?? row.coping_struggles;
    if (copingValue !== undefined) values.push(copingValue as number);
    
    return values.length > 0 ? values.reduce((a, b) => a + b, 0) / values.length : 0;
  }

  private static calculateMentalHealthAwarenessScore(row: ProcessedRow): number {
    const values: number[] = [];
    if (row.Mental_Health_History_Level !== undefined) values.push(row.Mental_Health_History_Level / 2);
    if (row.Mental_Health_Interview_Level !== undefined) values.push(row.Mental_Health_Interview_Level / 2);
    return values.length > 0 ? values.reduce((a, b) => a + b, 0) / values.length : 0;
  }

  private static calculateSupportSystemScore(row: ProcessedRow): number {
    const careValue = row.care_options;
    if (careValue !== undefined) {
      const careMap: Record<string, number> = {
        'not sure': 0.5,
        no: 0,
        yes: 1
      };
      const normalizedValue = String(careValue).trim().toLowerCase();
      return careMap[normalizedValue] ?? 0.5;
    }
    return 0;
  }

  private static createInteractionFeatures(row: ProcessedRow): void {
    if (row.Growing_Stress_Level !== undefined && row.social_isolation_score !== undefined) {
      row.stress_isolation_interaction = (row.Growing_Stress_Level / 2) * row.social_isolation_score;
    }

    if (row.emotional_instability_score !== undefined && row.behavioral_change_score !== undefined) {
      row.crisis_risk_score = row.emotional_instability_score * row.behavioral_change_score;
    }

    const copingValue = row.Coping_Struggles ?? row.coping_struggles;
    if (row.support_system_score !== undefined && copingValue !== undefined) {
      row.resilience_score = row.support_system_score * (1 - (copingValue as number));
    }
  }
}

export class MentalHealthPreprocessor {
  private config: PreprocessorConfig;

  constructor(config: PreprocessorConfig) {
    this.config = config;
    this.validateConfig();
    console.info('Preprocessor initialized', {
      assessmentType: config.assessment_type,
      featureCount: config.feature_names?.length,
      needsPadding: config.needs_padding,
      targetSize: config.target_padding_size
    });
  }

  private validateConfig(): void {
    const required: (keyof PreprocessorConfig)[] = [
      'feature_names', 'feature_encodings', 'needs_padding', 'target_padding_size'
    ];
    
    const missing = required.filter(field => !this.config[field]);
    if (missing.length > 0) {
      const error = `Missing required config fields: ${missing.join(', ')}`;
      console.error('Preprocessor config validation failed', { missing, config: this.config });
      throw new Error(error);
    }

    console.debug('Preprocessor config validated successfully');
  }

  preprocess(rawData: AssessmentData): { features: number[]; metadata: any } {
    console.debug('Starting preprocessing', {
      inputKeys: Object.keys(rawData),
      assessmentType: this.config.assessment_type
    });

    const startTime = performance.now();

    const encodedFeatures = this.encodeFeatures(rawData);
    const scaledFeatures = this.applyScaling(encodedFeatures);
    const selectedFeatures = this.applyFeatureSelection(scaledFeatures);
    const paddedFeatures = this.applyPadding(selectedFeatures);

    const endTime = performance.now();
    const metadata = {
      original_length: encodedFeatures.length,
      after_scaling: scaledFeatures.length,
      after_selection: selectedFeatures.length,
      final_length: paddedFeatures.length,
      processing_time_ms: endTime - startTime,
      feature_names: this.config.feature_names,
      assessment_type: this.config.assessment_type
    };

    console.info(`Preprocessing completed in ${(endTime - startTime).toFixed(2)}ms`, metadata);

    return {
      features: paddedFeatures,
      metadata
    };
  }

  private encodeFeatures(rawData: AssessmentData): number[] {
    const encoded = this.config.feature_names.map((featureName, index) => {
      const value = rawData[featureName];
      
      if (value === null || value === undefined) {
        console.debug(`Missing feature: ${featureName} at index ${index}`);
        return 0;
      }
      
      const encodings = this.config.feature_encodings[featureName];
      if (encodings && encodings[String(value)] !== undefined) {
        return encodings[String(value)];
      }
      
      if (typeof value === 'number') {
        return value;
      }
      
      console.warn(`Unknown value for feature: ${featureName}`, {
        value,
        type: typeof value,
        availableEncodings: encodings ? Object.keys(encodings) : 'none'
      });
      return 0;
    });

    console.debug('Feature encoding summary', {
      totalFeatures: encoded.length,
      nonZeroFeatures: encoded.filter(f => f !== 0).length,
      featureRange: [Math.min(...encoded), Math.max(...encoded)]
    });

    return encoded;
  }

  private applyScaling(features: number[]): number[] {
    if (!this.config.scaler_config?.numeric) {
      console.debug('No scaling configuration found, skipping scaling');
      return features;
    }
    
    const { mean, scale } = this.config.scaler_config.numeric;
    const scaled = features.map((feature, i) => {
      if (i < mean.length && scale[i] !== 0) {
        return (feature - mean[i]) / scale[i];
      }
      return feature;
    });

    console.debug('Scaling applied', {
      meanLength: mean.length,
      scaleLength: scale.length,
      featuresLength: features.length,
      scaledRange: [Math.min(...scaled), Math.max(...scaled)]
    });

    return scaled;
  }

  private applyFeatureSelection(features: number[]): number[] {
    if (this.config.bypass_feature_selection) {
      console.debug('Feature selection bypassed via configuration');
      return features;
    }
    
    const featureSelectionStep = this.config.pipeline_info?.steps.find(
      step => step.name === 'feature_selection'
    );
    
    if (featureSelectionStep?.selected_features_mask) {
      const mask = featureSelectionStep.selected_features_mask;
      const selected = features.filter((_, index) => mask[index]);
      
      console.debug('Feature selection applied', {
        originalCount: features.length,
        selectedCount: selected.length,
        maskLength: mask.length
      });
      
      return selected;
    }
    
    console.debug('No feature selection applied');
    return features;
  }

  private applyPadding(features: number[]): number[] {
    if (!this.config.needs_padding) {
      console.debug('No padding needed');
      return features;
    }
    
    const targetSize = this.config.target_padding_size;
    const paddingValue = this.config.padding_value || 0;
    
    if (features.length >= targetSize) {
      const truncated = features.slice(0, targetSize);
      console.debug('Features truncated', {
        originalLength: features.length,
        targetSize,
        truncatedLength: truncated.length
      });
      return truncated;
    }
    
    const paddingNeeded = targetSize - features.length;
    const padded = [...features, ...new Array(paddingNeeded).fill(paddingValue)];
    
    console.debug('Features padded', {
      originalLength: features.length,
      paddingNeeded,
      paddingValue,
      finalLength: padded.length
    });
    
    return padded;
  }

  getPredictionClasses(): string[] {
    return this.config.label_encoder_classes || ['Minimal Risk', 'Low Risk', 'Moderate Risk', 'High Risk'];
  }

  validateInputData(data: AssessmentData): { isValid: boolean; missingFeatures: string[] } {
    const missingFeatures = this.config.feature_names.filter(
      name => data[name] === undefined || data[name] === null
    );
    
    const result = {
      isValid: missingFeatures.length === 0,
      missingFeatures
    };

    console.debug('Input data validation', {
      requiredFeatures: this.config.feature_names,
      providedFeatures: Object.keys(data),
      missingFeatures,
      isValid: result.isValid
    });
    
    return result;
  }

  getRequiredFeatures(): string[] {
    return [...this.config.feature_names];
  }

  getConfig(): PreprocessorConfig {
    return { ...this.config };
  }
}

class L2Regularizer {
  private l2: number;

  constructor(config: { l2: number } = { l2: 0.01 }) {
    this.l2 = config.l2;
  }

  apply(x: tf.Tensor): tf.Scalar {
    return tf.tidy(() => tf.mul(tf.scalar(this.l2), tf.sum(tf.square(x))) as tf.Scalar);
  }

  getConfig() {
    return { l2: this.l2, className: 'L2' };
  }

  static get className() {
    return 'L2';
  }

  static fromConfig(cls: any, config: any) {
    return new cls(config);
  }
}

class FederatedModelService {
  private models: Record<AssessmentType, tf.LayersModel | null> = {
    daily: null, weekly: null, full: null,
  };

  private preprocessors: Record<AssessmentType, MentalHealthPreprocessor | null> = {
    daily: null, weekly: null, full: null,
  };

  private status: ModelLoadStatus = {
    daily: false, weekly: false, full: false, isInitialized: false,
  };

  private modelPaths: ModelPaths | null = null;
  private loadingPromises = new Map<string, Promise<boolean>>();
  private initializationInProgress = false;
  private regularizersRegistered = false;

  // Public API
  async initializeModels(modelMapping?: ModelPaths | null, baseUrl = ''): Promise<boolean> {
    debugLogger.info('Model initialization requested', {
      hasMapping: !!modelMapping,
      baseUrl,
      currentStatus: this.status,
      inProgress: this.initializationInProgress
    });

    if (this.initializationInProgress) {
      debugLogger.warn('Initialization already in progress, waiting...');
      return this.status.isInitialized;
    }
    
    if (this.status.isInitialized && modelMapping === this.modelPaths) {
      debugLogger.info('Models already initialized with same configuration');
      return true;
    }

    this.initializationInProgress = true;

    try {
      debugLogger.info('Starting model initialization process...');
      this.registerCustomComponents();
      await this.configureTensorFlowBackend();

      this.modelPaths = modelMapping || this.createDefaultPaths(baseUrl);
      debugLogger.debug('Model paths configured', { paths: this.modelPaths });

      const availability = await this.checkModelAvailability();
      debugLogger.info('Model availability checked', availability);
      
      if (!availability.hasAnyModel) {
        throw new Error('No model files are accessible');
      }

      const success = await this.loadModelsWithPriority(availability);
      this.status.isInitialized = success;
      
      debugLogger.info(`Model initialization ${success ? 'successful' : 'failed'}`, {
        finalStatus: this.status,
        memoryInfo: this.getMemoryInfo()
      });
      
      return success;
    } catch (error) {
      debugLogger.error('Error during model initialization', error);
      this.status.isInitialized = false;
      return false;
    } finally {
      this.initializationInProgress = false;
    }
  }

  async calculateRiskScore(assessmentData: AssessmentData, assessmentType: AssessmentType = 'full'): Promise<PredictionResult> {
    debugLogger.info(`Risk score calculation requested`, {
      assessmentType,
      dataKeys: Object.keys(assessmentData),
      modelStatus: this.status
    });

    const model = this.models[assessmentType] || this.models.full;
    const isModelLoaded = this.status[assessmentType] || this.status.full;
    const preprocessor = this.preprocessors[assessmentType] || this.preprocessors.full;
    
    debugLogger.debug('Model selection for prediction', {
      requestedType: assessmentType,
      modelFound: !!model,
      isLoaded: isModelLoaded,
      preprocessorFound: !!preprocessor,
      fallbackToFull: !this.models[assessmentType] && !!this.models.full
    });
    
    if (!isModelLoaded || !model || !preprocessor) {
      const error = `${assessmentType} model is not loaded`;
      debugLogger.error(error, {
        modelLoaded: isModelLoaded,
        modelExists: !!model,
        preprocessorExists: !!preprocessor
      });
      throw new Error(error);
    }

    try {
      const startTime = performance.now();

      debugLogger.debug('Starting feature engineering...');
      const preprocessorConfig = preprocessor.getConfig();
      const engineeredData = FeatureEngineering.process(assessmentData, assessmentType, preprocessorConfig);
      
      debugLogger.debug('Starting preprocessing...');
      const preprocessingResult = preprocessor.preprocess(engineeredData);
      
      debugLogger.debug('Creating input tensor...', {
        featuresLength: preprocessingResult.features.length,
        featuresRange: [
          Math.min(...preprocessingResult.features),
          Math.max(...preprocessingResult.features)
        ]
      });

      const inputTensor = tf.tensor2d([preprocessingResult.features]);
      debugLogger.debug('Input tensor created', {
        shape: inputTensor.shape,
        dtype: inputTensor.dtype
      });

      debugLogger.debug('Running model prediction...');
      const memoryBefore = tf.memory();
      const prediction = model.predict(inputTensor) as tf.Tensor;
      const memoryAfter = tf.memory();
      
      debugLogger.debug('Model prediction completed', {
        outputShape: prediction.shape,
        memoryUsage: {
          before: memoryBefore.numTensors,
          after: memoryAfter.numTensors,
          diff: memoryAfter.numTensors - memoryBefore.numTensors
        }
      });

      const predictionData = await prediction.data();
      debugLogger.debug('Prediction data extracted', {
        length: predictionData.length,
        values: Array.from(predictionData)
      });
      
      inputTensor.dispose();
      prediction.dispose();
      
      const endTime = performance.now();
      debugLogger.info(`Risk score calculation completed in ${(endTime - startTime).toFixed(2)}ms`);

      const result = this.processPrediction(predictionData, preprocessor, assessmentType);
      result.debug_info = {
        input_features_count: Object.keys(assessmentData).length,
        processed_features_count: preprocessingResult.features.length,
        model_output_shape: Array.from(prediction.shape),
        preprocessing_metadata: preprocessingResult.metadata
      };

      debugLogger.info('Prediction result processed', {
        riskScore: result.risk_score,
        riskCategory: result.risk_category,
        confidence: result.confidence,
        debugInfo: result.debug_info
      });

      return result;
    } catch (error) {
      debugLogger.error('Model prediction failed', {
        error: error instanceof Error ? error.message : 'Unknown error',
        stack: error instanceof Error ? error.stack : undefined,
        assessmentType,
        dataKeys: Object.keys(assessmentData)
      });
      throw new Error(`Model prediction failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  getRiskCategoryFromScore(score: number, assessmentType: AssessmentType = 'full'): RiskCategory {
    // Clamp score to [0, 1] for safety
    const clampedScore = Math.max(0, Math.min(1, score));
  
    let thresholds: { high: number; moderate: number; low: number };
    switch (assessmentType) {
      case 'daily':
        thresholds = { high: 0.60, moderate: 0.35, low: 0.15 };
        break;
      case 'weekly':
        thresholds = { high: 0.65, moderate: 0.40, low: 0.20 };
        break;
      case 'full':
      default:
        thresholds = { high: 0.70, moderate: 0.45, low: 0.25 };
        break;
    }
  
    if (clampedScore >= thresholds.high) return 'High Risk';
    if (clampedScore >= thresholds.moderate) return 'Moderate Risk';
    if (clampedScore >= thresholds.low) return 'Low Risk';
    return 'Minimal Risk';
  }

  getRequiredFeatures(assessmentType: AssessmentType): string[] {
    const preprocessor = this.preprocessors[assessmentType] || this.preprocessors.full;
    const features = preprocessor?.getRequiredFeatures() || REQUIRED_FEATURES[assessmentType] || REQUIRED_FEATURES.full;
    
    debugLogger.debug(`Required features for ${assessmentType}`, {
      count: features.length,
      features,
      source: preprocessor ? 'preprocessor' : 'defaults'
    });
    
    return features;
  }

  isModelLoaded(assessmentType: AssessmentType): boolean {
    const loaded = this.status[assessmentType] || this.status.full;
    debugLogger.debug(`Model load status check: ${assessmentType}`, {
      directLoad: this.status[assessmentType],
      fallbackLoad: this.status.full,
      result: loaded
    });
    return loaded;
  }

  getModelStatus(): ModelLoadStatus {
    debugLogger.debug('Model status requested', this.status);
    return { ...this.status };
  }

  validateAssessmentData(assessmentData: AssessmentData, assessmentType: AssessmentType): boolean {
    debugLogger.debug(`Validating assessment data for ${assessmentType}`, {
      dataKeys: Object.keys(assessmentData),
      assessmentType
    });

    const preprocessor = this.preprocessors[assessmentType] || this.preprocessors.full;
    
    if (preprocessor) {
      const validation = preprocessor.validateInputData(assessmentData);
      debugLogger.debug('Preprocessor validation result', validation);
      
      if (!validation.isValid) {
        const error = `Missing required features: ${validation.missingFeatures.join(', ')}`;
        debugLogger.error('Data validation failed', { error, validation });
        throw new Error(error);
      }
      return true;
    }

    const requiredFeatures = this.getRequiredFeatures(assessmentType);
    const missingFeatures = requiredFeatures.filter(
      feature => assessmentData[feature] === undefined || assessmentData[feature] === null
    );

    debugLogger.debug('Default validation result', {
      requiredFeatures,
      providedFeatures: Object.keys(assessmentData),
      missingFeatures
    });

    if (missingFeatures.length > 0) {
      const error = `Missing required features: ${missingFeatures.join(', ')}`;
      debugLogger.error('Data validation failed', { error, missingFeatures });
      throw new Error(error);
    }
    return true;
  }

  getModelInfo(assessmentType: AssessmentType): ModelInfo | null {
    const preprocessor = this.preprocessors[assessmentType];
    if (!preprocessor) {
      debugLogger.warn(`No preprocessor found for ${assessmentType}`);
      return null;
    }

    const config = preprocessor.getConfig();
    const info: ModelInfo = {
      assessment_type: config.assessment_type,
      num_classes: config.num_classes || 4,
      feature_count: config.target_padding_size || config.feature_names?.length || 0,
      available_classes: config.label_encoder_classes || ['Minimal Risk', 'Low Risk', 'Moderate Risk', 'High Risk'],
      required_features: this.getRequiredFeatures(assessmentType),
    };

    debugLogger.debug(`Model info for ${assessmentType}`, info);
    return info;
  }

  getMemoryInfo(): any {
    const memInfo = tf.memory();
    debugLogger.debug('TensorFlow memory info', memInfo);
    return memInfo;
  }

  dispose(): void {
    debugLogger.info('Starting model disposal...');
    
    this.initializationInProgress = false;
    this.loadingPromises.clear();
    
    (Object.keys(this.models) as AssessmentType[]).forEach(stage => {
      if (this.models[stage]) {
        try {
          debugLogger.debug(`Disposing ${stage} model...`);
          this.models[stage]!.dispose();
        } catch (error) {
          debugLogger.warn(`Error disposing ${stage} model`, error);
        }
        this.models[stage] = null;
        this.status[stage] = false;
      }
    });
    
    (Object.keys(this.preprocessors) as AssessmentType[]).forEach(stage => {
      this.preprocessors[stage] = null;
    });
    
    this.status.isInitialized = false;
    debugLogger.info('Model disposal completed', { finalStatus: this.status });
  }

  get isInitialized(): boolean {
    return this.status.isInitialized;
  }

  // Private methods
  private registerCustomComponents(): void {
    if (this.regularizersRegistered) {
      debugLogger.debug('Custom components already registered');
      return;
    }

    try {
      debugLogger.debug('Registering custom components...');
      
      if (tf.serialization?.registerClass) {
        tf.serialization.registerClass(L2Regularizer);
        debugLogger.debug('L2Regularizer registered with TensorFlow serialization');
      }
      
      if (typeof window !== 'undefined') {
        (window as any).TensorFlowCustomL2 = L2Regularizer;
        debugLogger.debug('L2Regularizer added to window object');
      }

      this.regularizersRegistered = true;
      debugLogger.info('Custom components registered successfully');
    } catch (error) {
      debugLogger.warn('Could not register all custom components', error);
      this.regularizersRegistered = true;
    }
  }

  private resolveUrl(path: string, baseUrl?: string): string {
    if (path.startsWith('http://') || path.startsWith('https://')) {
      debugLogger.debug('Using absolute URL', { path });
      return path;
    }
    
    if (baseUrl?.trim()) {
      const cleanBase = baseUrl.replace(/\/$/, '');
      const cleanPath = path.startsWith('/') ? path.substring(1) : path;
      const resolved = `${cleanBase}/${cleanPath}`;
      debugLogger.debug('Resolved URL with baseUrl', { path, baseUrl, resolved });
      return resolved;
    }
    
    if (path.startsWith('/') && typeof window !== 'undefined') {
      const resolved = `${window.location.origin}${path}`;
      debugLogger.debug('Resolved URL with window origin', { path, resolved });
      return resolved;
    }
    
    debugLogger.debug('Using path as-is', { path });
    return path;
  }

  private createDefaultPaths(baseUrl: string): ModelPaths {
    const paths: ModelPaths = {
      final_model: this.resolveUrl('/web_models/final_model_tfjs/model.json', baseUrl),
      final_preprocessor: this.resolveUrl('/web_models/mental_health_preprocessor.json', baseUrl),
      stage_models: {
        daily: this.resolveUrl('/web_model/daily_model_tfjs/model.json', baseUrl),
        weekly: this.resolveUrl('/web_model/weekly_model_tfjs/model.json', baseUrl),
        full: this.resolveUrl('/web_model/full_model_tfjs/model.json', baseUrl),
      },
      stage_preprocessors: {
        daily: this.resolveUrl('/web_model/daily_checkin_preprocessor.json', baseUrl),
        weekly: this.resolveUrl('/web_model/weekly_review_preprocessor.json', baseUrl),
        full: this.resolveUrl('/web_model/full_assessment_preprocessor.json', baseUrl),
      },
    };

    debugLogger.info('Default model paths created', { paths, baseUrl });
    return paths;
  }

  private async checkModelAvailability(): Promise<{ hasAnyModel: boolean; availableModels: AssessmentType[] }> {
    debugLogger.info('Checking model availability...');
    
    if (!this.modelPaths) {
      debugLogger.warn('No model paths configured');
      return { hasAnyModel: false, availableModels: [] };
    }

    const availableModels: AssessmentType[] = [];
    const checkResults: Record<string, { available: boolean; error?: string }> = {};

    for (const [stage, modelPath] of Object.entries(this.modelPaths.stage_models)) {
      try {
        debugLogger.debug(`Checking availability: ${stage} at ${modelPath}`);
        const response = await fetch(modelPath, { method: 'HEAD', cache: 'no-cache' });
        
        if (response.ok) {
          availableModels.push(stage as AssessmentType);
          checkResults[stage] = { available: true };
          debugLogger.debug(`Model ${stage} is available`);
        } else {
          checkResults[stage] = { available: false, error: `HTTP ${response.status}` };
          debugLogger.warn(`Model ${stage} not available: HTTP ${response.status}`);
        }
      } catch (error) {
        checkResults[stage] = { 
          available: false, 
          error: error instanceof Error ? error.message : 'Unknown error' 
        };
        debugLogger.warn(`Model ${stage} check failed`, error);
      }
    }

    const result = {
      hasAnyModel: availableModels.length > 0,
      availableModels,
    };

    debugLogger.info('Model availability check completed', {
      ...result,
      checkResults
    });

    return result;
  }

  private async configureTensorFlowBackend(): Promise<void> {
    debugLogger.info('Configuring TensorFlow backend...');
    
    try {
      const beforeConfig = tf.memory();
      debugLogger.debug('Memory before backend configuration', beforeConfig);

      tf.env().set('WEBGL_DELETE_TEXTURE_THRESHOLD', 0);
      tf.env().set('WEBGL_FORCE_F16_TEXTURES', true);
      
      const warmupTensor = tf.zeros([1, 1]);
      warmupTensor.dispose();

      const afterConfig = tf.memory();
      debugLogger.debug('Memory after backend configuration', afterConfig);
      debugLogger.info('TensorFlow backend configured successfully');
    } catch (error) {
      debugLogger.warn('Backend configuration warning', error);
    }
  }

  private async loadModelsWithPriority(availability: { availableModels: AssessmentType[] }): Promise<boolean> {
    if (!this.modelPaths || !availability.availableModels.length) {
      debugLogger.error('No model paths or available models');
      return false;
    }

    let successCount = 0;
    const loadOrder: AssessmentType[] = ['full', 'weekly', 'daily'];
    const loadResults: Record<string, { success: boolean; error?: string; loadTime?: number }> = {};
    
    debugLogger.info('Starting model loading with priority order', {
      loadOrder,
      availableModels: availability.availableModels
    });

    for (const stage of loadOrder) {
      if (!availability.availableModels.includes(stage)) {
        debugLogger.debug(`Skipping ${stage} - not available`);
        loadResults[stage] = { success: false, error: 'Not available' };
        continue;
      }

      try {
        if (successCount > 0) {
          debugLogger.debug(`Waiting 1 second before loading ${stage}...`);
          await this.delay(1000);
        }
        
        const loadStartTime = performance.now();
        const loaded = await this.loadModelWithRetry(
          stage,
          this.modelPaths.stage_models[stage],
          this.modelPaths.stage_preprocessors[stage]
        );
        const loadEndTime = performance.now();
        const loadTime = loadEndTime - loadStartTime;

        if (loaded) {
          successCount++;
          loadResults[stage] = { success: true, loadTime };
          debugLogger.info(`Successfully loaded ${stage} model in ${loadTime.toFixed(2)}ms`);
        } else {
          loadResults[stage] = { success: false, error: 'Load failed' };
          debugLogger.error(`Failed to load ${stage} model`);
        }
      } catch (error) {
        const errorMsg = error instanceof Error ? error.message : 'Unknown error';
        loadResults[stage] = { success: false, error: errorMsg };
        debugLogger.error(`Error loading ${stage} model`, error);
      }
    }

    debugLogger.info(`Model loading completed: ${successCount}/${availability.availableModels.length} models loaded`, {
      results: loadResults,
      memoryInfo: this.getMemoryInfo()
    });

    return successCount > 0;
  }

  private async loadModelWithRetry(
    stage: AssessmentType,
    modelPath: string,
    preprocessorPath: string,
    maxRetries = 3
  ): Promise<boolean> {
    const cacheKey = `${stage}_${modelPath}`;
    
    if (this.loadingPromises.has(cacheKey)) {
      debugLogger.debug(`Using cached loading promise for ${stage}`);
      return this.loadingPromises.get(cacheKey)!;
    }

    debugLogger.info(`Starting load with retry for ${stage}`, {
      modelPath,
      preprocessorPath,
      maxRetries
    });

    const loadPromise = this.attemptLoadWithRetry(stage, modelPath, preprocessorPath, maxRetries);
    this.loadingPromises.set(cacheKey, loadPromise);

    try {
      return await loadPromise;
    } finally {
      this.loadingPromises.delete(cacheKey);
    }
  }

  private async attemptLoadWithRetry(
    stage: AssessmentType,
    modelPath: string,
    preprocessorPath: string,
    maxRetries: number
  ): Promise<boolean> {
    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        debugLogger.info(`Loading ${stage} model (attempt ${attempt}/${maxRetries})`);
        
        if (attempt > 1) {
          debugLogger.debug(`Attempt ${attempt}: Cleaning up and waiting...`);
          tf.disposeVariables();
          await this.delay(1000 * attempt);
        }

        debugLogger.debug(`Loading preprocessor for ${stage}...`);
        this.preprocessors[stage] = await this.loadPreprocessor(preprocessorPath);
        
        debugLogger.debug(`Loading model for ${stage}...`);
        const model = await this.loadModelWithTimeout(modelPath, 30000);
        this.models[stage] = model;
        this.status[stage] = true;

        debugLogger.debug(`Warming up ${stage} model...`);
        await this.warmUpModel(stage);
        
        debugLogger.info(`Successfully loaded ${stage} model on attempt ${attempt}`);
        return true;

      } catch (error) {
        const errorMsg = error instanceof Error ? error.message : 'Unknown error';
        debugLogger.warn(`Failed to load ${stage} model (attempt ${attempt})`, {
          error: errorMsg,
          attempt,
          maxRetries
        });
        
        if (this.models[stage]) {
          this.models[stage]!.dispose();
          this.models[stage] = null;
        }
        this.status[stage] = false;

        if (error instanceof Error && (error.message.includes('404') || error.message.includes('Failed to fetch'))) {
          debugLogger.error(`${stage} model file not found, stopping retries`);
          break;
        }
      }
    }

    debugLogger.error(`Failed to load ${stage} model after ${maxRetries} attempts`);
    return false;
  }

  private async loadModelWithTimeout(modelPath: string, timeoutMs: number): Promise<tf.LayersModel> {
    debugLogger.debug(`Loading model with ${timeoutMs}ms timeout`, { modelPath });
    
    return new Promise((resolve, reject) => {
      const timeout = setTimeout(() => {
        const error = `Model loading timeout after ${timeoutMs}ms`;
        debugLogger.error(error, { modelPath });
        reject(new Error(error));
      }, timeoutMs);

      this.registerCustomComponents();

      tf.loadLayersModel(modelPath)
        .then(model => {
          clearTimeout(timeout);
          debugLogger.debug('Model loaded successfully', {
            modelPath,
            inputShape: model.inputs[0].shape,
            outputShape: model.outputs[0].shape
          });
          resolve(model);
        })
        .catch(error => {
          clearTimeout(timeout);
          debugLogger.error('Model loading failed', { modelPath, error });
          reject(error);
        });
    });
  }

  private async loadPreprocessor(preprocessorPath: string): Promise<MentalHealthPreprocessor | null> {
    debugLogger.debug('Loading preprocessor', { preprocessorPath });
    
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 10000);

      const response = await fetch(preprocessorPath, { 
        signal: controller.signal,
        cache: 'no-cache',
      });
      
      clearTimeout(timeoutId);

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const config: PreprocessorConfig = await response.json();
      debugLogger.debug('Preprocessor config loaded', {
        assessmentType: config.assessment_type,
        featureCount: config.feature_names?.length,
        needsPadding: config.needs_padding
      });
      
      return new MentalHealthPreprocessor(config);
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') {
        debugLogger.error('Preprocessor loading timeout', { preprocessorPath });
        throw new Error('Preprocessor loading timeout');
      }
      debugLogger.warn('Could not load preprocessor', { preprocessorPath, error });
      return null;
    }
  }

  private async warmUpModel(stage: AssessmentType): Promise<void> {
    if (!this.models[stage]) {
      debugLogger.warn(`Cannot warm up ${stage} model - model not loaded`);
      return;
    }
    
    try {
      const preprocessor = this.preprocessors[stage];
      const inputSize = preprocessor?.getConfig().target_padding_size || 10;
      
      debugLogger.debug(`Warming up ${stage} model with input size ${inputSize}`);
      
      const dummyInput = tf.zeros([1, inputSize]);
      const prediction = this.models[stage]!.predict(dummyInput) as tf.Tensor;
      prediction.dispose();
      dummyInput.dispose();
      
      debugLogger.debug(`${stage} model warmed up successfully`);
    } catch (error) {
      debugLogger.warn(`Failed to warm up ${stage} model`, error);
    }
  }

  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  private processPrediction(
    predictionData: Float32Array | Int32Array | Uint8Array,
    preprocessor: MentalHealthPreprocessor,
    assessmentType: AssessmentType
  ): PredictionResult {
    debugLogger.debug('Processing prediction', {
      dataLength: predictionData.length,
      dataType: predictionData.constructor.name,
      values: Array.from(predictionData)
    });

    if (predictionData.length > 1) {
      // Classification model
      const classes = preprocessor.getPredictionClasses();
      const probabilities = Array.from(predictionData);
      
      const maxProbIndex = probabilities.indexOf(Math.max(...probabilities));
      const predictedClass = classes[maxProbIndex] as RiskCategory;
      const confidence = probabilities[maxProbIndex];
      
      const baseScore = CLASS_TO_SCORE[predictedClass] || 10;
      const adjustment = (confidence - 0.25) * 3;
      const riskScore = Math.max(0, Math.min(20, Math.round(baseScore + adjustment)));
      
      const classProbabilities = probabilities.reduce((obj, prob, idx) => {
        obj[classes[idx]] = prob;
        return obj;
      }, {} as Record<string, number>);

      debugLogger.debug('Classification prediction processed', {
        classes,
        probabilities,
        maxProbIndex,
        predictedClass,
        confidence,
        baseScore,
        adjustment,
        riskScore,
        classProbabilities
      });

      return {
        risk_score: riskScore,
        risk_category: predictedClass,
        confidence,
        assessment_type: assessmentType,
        model_used: assessmentType,
        class_probabilities: classProbabilities,
      };
    } else {
      // Regression model
      const rawScore = Math.max(0, Math.min(1, predictionData[0]));
      //const riskScore = Math.max(0, Math.min(20, Math.round(rawScore * 20)));
      const riskCategory = this.getRiskCategoryFromScore(rawScore, assessmentType);
      
      debugLogger.debug('Regression prediction processed', {
        rawScore,
        //riskScore,
        riskCategory
      });
      
      return {
        risk_score: rawScore,
        risk_category: riskCategory,
        confidence: 0.8,
        assessment_type: assessmentType,
        model_used: assessmentType,
      };
    }
  }
}


export const federatedModelService = new FederatedModelService();

export const useFederatedModel = (
  modelMapping?: ModelPaths | null,
  baseUrl = ''
): UseFederatedModelReturn => {
  const [status, setStatus] = useState<UseFederatedModelStatus>({
    daily: false,
    weekly: false,
    full: false,
    isInitialized: false,
    isLoading: false,
    error: null,
    retryCount: 0,
  });

  const modelMappingRef = useRef<ModelPaths | null>(modelMapping || null);
  const baseUrlRef = useRef<string>(baseUrl);
  const initializationAttempted = useRef<boolean>(false);

  const initModels = useCallback(async (retryCount = 0): Promise<void> => {
    debugLogger.info(`Model initialization requested from hook (retry: ${retryCount})`, {
      isLoading: status.isLoading,
      isInitialized: status.isInitialized
    });

    if (status.isLoading) {
      debugLogger.warn('Hook: Model initialization already in progress');
      return;
    }

    setStatus(prev => ({ ...prev, isLoading: true, error: null, retryCount }));
    
    try {
      const success = await federatedModelService.initializeModels(
        modelMappingRef.current, 
        baseUrlRef.current
      );
      const modelStatus = federatedModelService.getModelStatus();
      
      setStatus(prev => ({
        ...modelStatus,
        isLoading: false,
        error: success ? null : 'Failed to initialize models',
        retryCount
      }));

      debugLogger.info('Hook: Model initialization completed', {
        success,
        modelStatus,
        retryCount
      });
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : 'Unknown error occurred';
      debugLogger.error('Hook: Model initialization failed', { error: errorMsg, retryCount });
      
      setStatus(prev => ({
        ...prev,
        daily: false,
        weekly: false,
        full: false,
        isInitialized: false,
        isLoading: false,
        error: errorMsg,
        retryCount
      }));
    }
  }, [status.isLoading]);

  const retryLoading = useCallback(async (): Promise<void> => {
    debugLogger.info('Hook: Retry loading requested', { currentRetryCount: status.retryCount });
    await initModels(status.retryCount + 1);
  }, [status.retryCount, initModels]);

  // Update refs when props change
  useEffect(() => {
    if (modelMapping !== modelMappingRef.current) {
      debugLogger.debug('Hook: Model mapping updated', { 
        old: modelMappingRef.current, 
        new: modelMapping 
      });
      modelMappingRef.current = modelMapping || null;
    }
  }, [modelMapping]);

  useEffect(() => {
    if (baseUrl !== baseUrlRef.current) {
      debugLogger.debug('Hook: Base URL updated', { 
        old: baseUrlRef.current, 
        new: baseUrl 
      });
      baseUrlRef.current = baseUrl;
    }
  }, [baseUrl]);

  // Initialize models
  useEffect(() => {
    const shouldInitialize = !federatedModelService.isInitialized && 
                            !initializationAttempted.current && 
                            !status.isLoading;

    debugLogger.debug('Hook: Initialization effect triggered', {
      shouldInitialize,
      serviceInitialized: federatedModelService.isInitialized,
      attemptedBefore: initializationAttempted.current,
      isLoading: status.isLoading
    });

    if (shouldInitialize) {
      debugLogger.info('Hook: Starting first-time initialization');
      initializationAttempted.current = true;
      initModels(0);
    } else if (federatedModelService.isInitialized && !status.isInitialized) {
      debugLogger.info('Hook: Syncing status with initialized service');
      const modelStatus = federatedModelService.getModelStatus();
      setStatus(prev => ({ 
        ...modelStatus, 
        isLoading: false, 
        error: null, 
        retryCount: prev.retryCount 
      }));
    }
  }, [initModels, status.isInitialized, status.isLoading]);

  // Stable callback functions with debugging
  const calculateRiskScore = useCallback(async (
    data: AssessmentData, 
    type: AssessmentType = 'full'
  ): Promise<PredictionResult> => {
    debugLogger.debug('Hook: calculateRiskScore called', {
      type,
      dataKeys: Object.keys(data),
      serviceInitialized: federatedModelService.isInitialized
    });

    if (!federatedModelService.isInitialized) {
      const error = 'Models not initialized';
      debugLogger.error('Hook: ' + error);
      throw new Error(error);
    }
    return await federatedModelService.calculateRiskScore(data, type);
  }, []);

  const validateData = useCallback((data: AssessmentData, type: AssessmentType): boolean => {
    debugLogger.debug('Hook: validateData called', {
      type,
      dataKeys: Object.keys(data),
      serviceInitialized: federatedModelService.isInitialized
    });

    if (!federatedModelService.isInitialized) {
      const error = 'Models not initialized';
      debugLogger.error('Hook: ' + error);
      throw new Error(error);
    }
    return federatedModelService.validateAssessmentData(data, type);
  }, []);

  const getModelInfo = useCallback((type: AssessmentType): ModelInfo | null => {
    debugLogger.debug('Hook: getModelInfo called', { type });
    return federatedModelService.getModelInfo(type);
  }, []);

  const getRequiredFeatures = useCallback((type: AssessmentType): string[] => {
    debugLogger.debug('Hook: getRequiredFeatures called', { type });
    return federatedModelService.getRequiredFeatures(type);
  }, []);

  const isModelLoaded = useCallback((type: AssessmentType): boolean => {
    const result = federatedModelService.isModelLoaded(type);
    debugLogger.debug('Hook: isModelLoaded called', { type, result });
    return result;
  }, []);

  const getRiskCategory = useCallback((score: number, type: AssessmentType = 'full'): RiskCategory => {
    const category = federatedModelService.getRiskCategoryFromScore(score, type);
    debugLogger.debug('Hook: getRiskCategory called', { score, type, category });
    return category;
  }, []);;

  // Debug-specific methods
  const getDebugLogs = useCallback((level?: string) => {
    debugLogger.debug('Hook: getDebugLogs called', { level });
    return debugLogger.getLogs(level);
  }, []);

  const clearDebugLogs = useCallback(() => {
    debugLogger.info('Hook: clearDebugLogs called');
    debugLogger.clearLogs();
  }, []);

  const setDebugMode = useCallback((enabled: boolean) => {
    debugLogger.info('Hook: setDebugMode called', { enabled });
    debugLogger.setDebugMode(enabled);
  }, []);

  const exportDebugInfo = useCallback(() => {
    debugLogger.info('Hook: exportDebugInfo called');
    const memoryInfo = federatedModelService.getMemoryInfo();
    const modelStatus = federatedModelService.getModelStatus();
    const logs = debugLogger.getLogs();
    
    const debugInfo = {
      timestamp: new Date().toISOString(),
      modelStatus,
      memoryInfo,
      tensorFlowBackend: tf.getBackend(),
      logs,
      hookStatus: status
    };

    return JSON.stringify(debugInfo, null, 2);
  }, [status]);

  const getTensorFlowMemory = useCallback(() => {
    const memInfo = tf.memory();
    debugLogger.debug('Hook: getTensorFlowMemory called', memInfo);
    return memInfo;
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      debugLogger.info('Hook: Component unmounting, resetting initialization flag');
      initializationAttempted.current = false;
    };
  }, []);

  // Log status changes
  useEffect(() => {
    debugLogger.debug('Hook: Status changed', status);
  }, [status]);

  return {
    ...status,
    calculateRiskScore,
    getRiskCategory,
    validateData,
    getModelInfo,
    getRequiredFeatures,
    isModelLoaded,
    retryLoading,
    // Debug methods
    getDebugLogs,
    clearDebugLogs,
    setDebugMode,
    exportDebugInfo,
    getTensorFlowMemory,
  };
};

export const DebugUtils = {
  // Enable/disable debug mode globally
  setDebugMode: (enabled: boolean) => debugLogger.setDebugMode(enabled),
  
  // Get debug logs
  getLogs: (level?: string) => debugLogger.getLogs(level),
  
  // Clear debug logs
  clearLogs: () => debugLogger.clearLogs(),
  
  // Export logs as JSON string
  exportLogs: () => debugLogger.exportLogs(),
  
  // Get TensorFlow memory info
  getTensorFlowMemory: () => tf.memory(),
  
  // Get backend info
  getTensorFlowBackend: () => tf.getBackend(),
  
  // Memory cleanup utility
  cleanupTensorFlowMemory: () => {
    debugLogger.info('Manual TensorFlow memory cleanup requested');
    const beforeCleanup = tf.memory();
    tf.disposeVariables();
    const afterCleanup = tf.memory();
    debugLogger.info('TensorFlow memory cleanup completed', {
      before: beforeCleanup,
      after: afterCleanup,
      freed: beforeCleanup.numTensors - afterCleanup.numTensors
    });
    return { before: beforeCleanup, after: afterCleanup };
  },
  
  // Service status utility
  getServiceStatus: () => {
    const status = federatedModelService.getModelStatus();
    const memInfo = federatedModelService.getMemoryInfo();
    debugLogger.debug('Service status requested', { status, memInfo });
    return { status, memInfo };
  },
};