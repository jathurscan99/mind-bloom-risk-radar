export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {

  __InternalSupabase: {
    PostgrestVersion: "12.2.3 (519615d)"
  }
  public: {
    Tables: {
      federated_sessions: {
        Row: {
          id: string
          user_id: string | null
          session_id: string
          assessment_type: string
          community: string | null
          created_at: string
          risk_category: string
          risk_score_range: string
          model_version: string
          model_used: string
          confidence_level: string
          has_baseline: boolean | null
          processing_info: Json | null
        }
        Insert: {
          id?: string
          user_id?: string | null
          session_id: string
          assessment_type: string
          community: string | null
          created_at: string
          risk_category: string
          risk_score_range: string
          model_version: string
          model_used: string
          confidence_level: string
          has_baseline?: boolean | null
          processing_info?: Json | null
        }
        Update: {
          id?: string
          user_id?: string | null
          session_id?: string
          assessment_type?: string
          community: string | null
          created_at: string
          risk_category?: string
          risk_score_range?: string
          model_version?: string
          model_used?: string
          confidence_level?: string
          has_baseline?: boolean | null
          processing_info?: Json | null
        }
        Relationships: []
      }
      community_mental_health_data: {
        Row: {
          anxiety: number | null
          bipolar: number | null
          depression: number | null
          normal: number | null
          personality_disorder: number | null
          stress: number | null
          suicidal: number | null
          id: string
          timestamp: string | null
          interaction_count: number | null
          department: string | null
          job_role: string | null
          community: string | null
        }
        Insert: {
          anxiety?: number | null
          bipolar?: number | null
          depression?: number | null
          normal?: number | null
          personality_disorder?: number | null
          stress?: number | null
          suicidal?: number | null
          interaction_count?: number | null
          department?: string | null
          job_role?: string | null
          community?: string | null
          id?: string
          timestamp?: string | null
        }
        Update: {
          anxiety?: number | null
          bipolar?: number | null
          depression?: number | null    
          normal?: number | null
          personality_disorder?: number | null
          stress?: number | null
          suicidal?: number | null
          id?: string
          timestamp?: string | null
          interaction_count?: number | null
          department?: string | null
          job_role?: string | null
          community?: string | null
        }
      }
      community_memberships: {
        Row: {
          community_name: string
          id: string
          is_leader: boolean | null
          joined_at: string
          user_id: string
        }
        Insert: {
          community_name: string
          id?: string
          is_leader?: boolean | null
          joined_at?: string
          user_id: string
        }
        Update: {
          community_name?: string
          id?: string
          is_leader?: boolean | null
          joined_at?: string
          user_id?: string
        }
        Relationships: []
      }
      department_options: {
        Row: {
          community_type: string
          created_at: string
          department_name: string
          id: string
          job_roles: string[]
        }
        Insert: {
          community_type: string
          created_at?: string
          department_name: string
          id?: string
          job_roles?: string[]
        }
        Update: {
          community_type?: string
          created_at?: string
          department_name?: string
          id?: string
          job_roles?: string[]
        }
        Relationships: []
      }
      
      profiles: {
        Row: {
          community: string | null
          community_type: string | null
          created_at: string
          department: string | null
          email: string
          full_name: string | null
          Gender: Database["public"]["Enums"]["gender_type"] | null
          id: string
          is_admin: boolean | null
          is_community_leader: boolean | null
          job_role: string | null
          Occupation: Database["public"]["Enums"]["occupation_type"] | null
          organization: string | null
          updated_at: string
        }
        Insert: {
          community?: string | null
          community_type?: string | null
          created_at?: string
          department?: string | null
          email: string
          full_name?: string | null
          Gender?: Database["public"]["Enums"]["gender_type"] | null
          id?: string
          is_admin?: boolean | null
          is_community_leader?: boolean | null
          job_role?: string | null
          Occupation?: Database["public"]["Enums"]["occupation_type"] | null
          organization?: string | null
          updated_at?: string
        }
        Update: {
          community?: string | null
          community_type?: string | null
          created_at?: string
          department?: string | null
          email?: string
          full_name?: string | null
          Gender?: Database["public"]["Enums"]["gender_type"] | null
          id?: string
          is_admin?: boolean | null
          is_community_leader?: boolean | null
          job_role?: string | null
          Occupation?: Database["public"]["Enums"]["occupation_type"] | null
          organization?: string | null
          updated_at?: string
        }
        Relationships: []
      }
    }
    Views: {
      community_analytics: {
        Row: {
          assessment_month: string | null
          community_name: string | null
          high_risk_count: number | null
          low_risk_count: number | null
          moderate_risk_count: number | null
          severe_risk_count: number | null
          total_assessments: number | null
        }
        Relationships: []
      }
      community_stats: {
        Row: {
          avg_risk_level: number | null
          high_risk_count: number | null
          low_risk_count: number | null
          moderate_risk_count: number | null
          severe_risk_count: number | null
          total_assessments: number | null
        }
        Relationships: []
      }
      user_risk_trends: {
        Row: {
          assessment_count: number | null
          avg_risk_score: number | null
          month: string | null
          risk_category: string | null
          user_id: string | null
        }
        Relationships: []
      }
    }
    Functions: {
      is_community_leader: {
        Args: { community: string; user_id: string }
        Returns: boolean
      }
    }
    Enums: {
      days_indoors_type:
        | "Go out Every day"
        | "1-14 days"
        | "15-30 days"
        | "31-60 days"
        | "More than 2 months"
      gender_type: "Male" | "Female" 
      mood_map: "Low" | "Medium" | "High"
      occupation_type:
        | "Student"
        | "Corporate"
        | "Housewife"
        | "Bussiness"
        | "Others"
      risk_category_type:
        | "Low Risk"
        | "Moderate Risk"
        | "High Risk"
        | "Severe Risk"
      yes_no_maybe_type: "Yes" | "No" | "Maybe"
      yes_no_type: "Yes" | "No"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      days_indoors_type: [
        "Go out Every day",
        "1-14 days",
        "15-30 days",
        "31-60 days",
        "More than 2 months",
      ],
      gender_type: ["Male", "Female"],
      mood_level_type: ["Low", "Medium", "High"],
      occupation_type: [
        "Student",
        "Corporate",
        "Housewife",
        "Bussiness",
        "Others",
      ],
      risk_category_type: [
        "Low Risk",
        "Moderate Risk",
        "High Risk",
        "Severe Risk",
      ],
      yes_no_maybe_type: ["Yes", "No", "Maybe"],
      yes_no_type: ["Yes", "No"],
    },
  },
} as const