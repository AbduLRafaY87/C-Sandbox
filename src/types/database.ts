
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "public": {
          Tables: {
            "manual_sources": {
                  Row: {
                    "dated_on": string | null,"id": string,"lab_number": number,"original_filename": string,"page_count": number,"sha256": string,"title": string
                  }
                  ComputedFields: never
                  Insert: {
                    "dated_on"?: string | null,"id": string,"lab_number": number,"original_filename": string,"page_count": number,"sha256": string,"title": string
                  }
                  Update: {
                    "dated_on"?: string | null,"id"?: string,"lab_number"?: number,"original_filename"?: string,"page_count"?: number,"sha256"?: string,"title"?: string
                  }
                  Relationships: [
                    
                  ]
                },"problem_keys": {
                  Row: {
                    "editorial": string,"harness": string | null,"problem_id": string,"trace_answer": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "editorial": string,"harness"?: string | null,"problem_id": string,"trace_answer"?: string | null
                  }
                  Update: {
                    "editorial"?: string,"harness"?: string | null,"problem_id"?: string,"trace_answer"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "problem_keys_problem_id_fkey"
      columns: ["problem_id"]
isOneToOne: true
      referencedRelation: "problems"
      referencedColumns: ["id"]
    }
                  ]
                },"problem_tests": {
                  Row: {
                    "expected_output": string,"position": number,"problem_id": string,"stdin": string
                  }
                  ComputedFields: never
                  Insert: {
                    "expected_output": string,"position": number,"problem_id": string,"stdin": string
                  }
                  Update: {
                    "expected_output"?: string,"position"?: number,"problem_id"?: string,"stdin"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "problem_tests_problem_id_fkey"
      columns: ["problem_id"]
isOneToOne: false
      referencedRelation: "problems"
      referencedColumns: ["id"]
    }
                  ]
                },"problems": {
                  Row: {
                    "constraints": (string)[],"difficulty": string,"difficulty_reason": string,"estimated_minutes": number,"hints": (string)[],"id": string,"input_format": string,"language": string,"mode": string,"objective": string,"output_format": string,"position": number,"published": boolean,"samples": NonNullable<Json>,"slug": string,"source_refs": (string)[],"starter_code": string,"statement": string,"title": string,"topic_slug": string
                  }
                  ComputedFields: never
                  Insert: {
                    "constraints"?: (string)[],"difficulty": string,"difficulty_reason": string,"estimated_minutes": number,"hints": (string)[],"id": string,"input_format": string,"language": string,"mode": string,"objective": string,"output_format": string,"position": number,"published"?: boolean,"samples"?: NonNullable<Json>,"slug": string,"source_refs": (string)[],"starter_code": string,"statement": string,"title": string,"topic_slug": string
                  }
                  Update: {
                    "constraints"?: (string)[],"difficulty"?: string,"difficulty_reason"?: string,"estimated_minutes"?: number,"hints"?: (string)[],"id"?: string,"input_format"?: string,"language"?: string,"mode"?: string,"objective"?: string,"output_format"?: string,"position"?: number,"published"?: boolean,"samples"?: NonNullable<Json>,"slug"?: string,"source_refs"?: (string)[],"starter_code"?: string,"statement"?: string,"title"?: string,"topic_slug"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "problems_topic_slug_fkey"
      columns: ["topic_slug"]
isOneToOne: false
      referencedRelation: "topics"
      referencedColumns: ["slug"]
    }
                  ]
                },"profiles": {
                  Row: {
                    "avatar_seed": string,"created_at": string,"display_name": string,"id": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "avatar_seed"?: string,"created_at"?: string,"display_name": string,"id": string,"updated_at"?: string
                  }
                  Update: {
                    "avatar_seed"?: string,"created_at"?: string,"display_name"?: string,"id"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"rate_limits": {
                  Row: {
                    "key": string,"used": number,"window_start": string
                  }
                  ComputedFields: never
                  Insert: {
                    "key": string,"used": number,"window_start": string
                  }
                  Update: {
                    "key"?: string,"used"?: number,"window_start"?: string
                  }
                  Relationships: [
                    
                  ]
                },"topics": {
                  Row: {
                    "language": string,"name": string,"position": number,"slug": string,"source_refs": (string)[],"summary": string
                  }
                  ComputedFields: never
                  Insert: {
                    "language": string,"name": string,"position": number,"slug": string,"source_refs": (string)[],"summary": string
                  }
                  Update: {
                    "language"?: string,"name"?: string,"position"?: number,"slug"?: string,"source_refs"?: (string)[],"summary"?: string
                  }
                  Relationships: [
                    
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "consume_rate_limit":
{ Args: { "p_key": string,"p_limit": number,"p_window_seconds": number }; Returns: boolean
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "public": {
          Enums: {
            
          }
        }
} as const
