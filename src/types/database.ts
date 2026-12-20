
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "public": {
          Tables: {
            "ai_provider_credentials": {
                  Row: {
                    "ciphertext": string,"created_at": string,"key_hint": string,"key_version": number,"nonce": string,"provider": string,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "ciphertext": string,"created_at"?: string,"key_hint": string,"key_version": number,"nonce": string,"provider": string,"updated_at"?: string,"user_id": string
                  }
                  Update: {
                    "ciphertext"?: string,"created_at"?: string,"key_hint"?: string,"key_version"?: number,"nonce"?: string,"provider"?: string,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"lessons": {
                  Row: {
                    "checks": NonNullable<Json>,"example_code": string,"example_input": string | null,"example_output": string | null,"explanation": string,"minutes": number,"mistakes": NonNullable<Json>,"objectives": (string)[],"steps": (string)[],"syntax": string,"topic_slug": string
                  }
                  ComputedFields: never
                  Insert: {
                    "checks": NonNullable<Json>,"example_code": string,"example_input"?: string | null,"example_output"?: string | null,"explanation": string,"minutes": number,"mistakes": NonNullable<Json>,"objectives": (string)[],"steps": (string)[],"syntax": string,"topic_slug": string
                  }
                  Update: {
                    "checks"?: NonNullable<Json>,"example_code"?: string,"example_input"?: string | null,"example_output"?: string | null,"explanation"?: string,"minutes"?: number,"mistakes"?: NonNullable<Json>,"objectives"?: (string)[],"steps"?: (string)[],"syntax"?: string,"topic_slug"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "lessons_topic_slug_fkey"
      columns: ["topic_slug"]
isOneToOne: true
      referencedRelation: "topics"
      referencedColumns: ["slug"]
    }
                  ]
                },"manual_sources": {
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
                },"problem_progress": {
                  Row: {
                    "attempts": number,"best_passed": number,"first_solved_at": string | null,"last_verdict": string,"problem_id": string,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "attempts"?: number,"best_passed"?: number,"first_solved_at"?: string | null,"last_verdict": string,"problem_id": string,"updated_at"?: string,"user_id": string
                  }
                  Update: {
                    "attempts"?: number,"best_passed"?: number,"first_solved_at"?: string | null,"last_verdict"?: string,"problem_id"?: string,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "problem_progress_problem_id_fkey"
      columns: ["problem_id"]
isOneToOne: false
      referencedRelation: "problems"
      referencedColumns: ["id"]
    }
                  ]
                },"problem_tests": {
                  Row: {
                    "expected_output": string,"part": number | null,"position": number,"problem_id": string,"stdin": string
                  }
                  ComputedFields: never
                  Insert: {
                    "expected_output": string,"part"?: number | null,"position": number,"problem_id": string,"stdin": string
                  }
                  Update: {
                    "expected_output"?: string,"part"?: number | null,"position"?: number,"problem_id"?: string,"stdin"?: string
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
                    "constraints": (string)[],"difficulty": string,"difficulty_reason": string,"estimated_minutes": number,"hints": (string)[],"id": string,"input_format": string,"language": string,"milestones": (string)[],"mode": string,"objective": string,"output_format": string,"position": number,"published": boolean,"related_topics": (string)[],"rubric": NonNullable<Json>,"samples": NonNullable<Json>,"slug": string,"source_refs": (string)[],"starter_code": string,"statement": string,"title": string,"topic_slug": string
                  }
                  ComputedFields: never
                  Insert: {
                    "constraints"?: (string)[],"difficulty": string,"difficulty_reason": string,"estimated_minutes": number,"hints": (string)[],"id": string,"input_format": string,"language": string,"milestones"?: (string)[],"mode": string,"objective": string,"output_format": string,"position": number,"published"?: boolean,"related_topics"?: (string)[],"rubric"?: NonNullable<Json>,"samples"?: NonNullable<Json>,"slug": string,"source_refs": (string)[],"starter_code": string,"statement": string,"title": string,"topic_slug": string
                  }
                  Update: {
                    "constraints"?: (string)[],"difficulty"?: string,"difficulty_reason"?: string,"estimated_minutes"?: number,"hints"?: (string)[],"id"?: string,"input_format"?: string,"language"?: string,"milestones"?: (string)[],"mode"?: string,"objective"?: string,"output_format"?: string,"position"?: number,"published"?: boolean,"related_topics"?: (string)[],"rubric"?: NonNullable<Json>,"samples"?: NonNullable<Json>,"slug"?: string,"source_refs"?: (string)[],"starter_code"?: string,"statement"?: string,"title"?: string,"topic_slug"?: string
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
                    "avatar_seed": string,"created_at": string,"display_name": string,"id": string,"name_hidden": boolean,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "avatar_seed"?: string,"created_at"?: string,"display_name": string,"id": string,"name_hidden"?: boolean,"updated_at"?: string
                  }
                  Update: {
                    "avatar_seed"?: string,"created_at"?: string,"display_name"?: string,"id"?: string,"name_hidden"?: boolean,"updated_at"?: string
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
                },"submissions": {
                  Row: {
                    "created_at": string,"id": number,"passed": number,"problem_id": string,"total": number,"user_id": string,"verdict": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: never,"passed": number,"problem_id": string,"total": number,"user_id": string,"verdict": string
                  }
                  Update: {
                    "created_at"?: string,"id"?: never,"passed"?: number,"problem_id"?: string,"total"?: number,"user_id"?: string,"verdict"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "submissions_problem_id_fkey"
      columns: ["problem_id"]
isOneToOne: false
      referencedRelation: "problems"
      referencedColumns: ["id"]
    }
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
                },"xp_ledger": {
                  Row: {
                    "amount": number,"awarded_at": string,"id": number,"problem_id": string,"user_id": string,"week_start": string
                  }
                  ComputedFields: never
                  Insert: {
                    "amount": number,"awarded_at"?: string,"id"?: never,"problem_id": string,"user_id": string,"week_start"?: string
                  }
                  Update: {
                    "amount"?: number,"awarded_at"?: string,"id"?: never,"problem_id"?: string,"user_id"?: string,"week_start"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "xp_ledger_problem_id_fkey"
      columns: ["problem_id"]
isOneToOne: false
      referencedRelation: "problems"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "consume_rate_limit":
{ Args: { "p_key": string,"p_limit": number,"p_window_seconds": number }; Returns: boolean
                           },
"delete_my_ai_key":
{ Args: Record<PropertyKey, never>; Returns: undefined
                           },
"leaderboard":
{ Args: { "p_limit"?: number,"p_period": string }; Returns: {
              "avatar_seed": string,"challenges": number,"display_name": string,"is_me": boolean,"place": number,"problems": number,"xp": number
            }[]
                           },
"my_achievements":
{ Args: Record<PropertyKey, never>; Returns: {
              "earned_at": string,"goal": number,"progress": number,"slug": string
            }[]
                           },
"my_ai_key":
{ Args: Record<PropertyKey, never>; Returns: {
              "key_hint": string,"provider": string,"updated_at": string
            }[]
                           },
"my_editorial":
{ Args: { "p_problem": string }; Returns: string
                           },
"my_records":
{ Args: Record<PropertyKey, never>; Returns: {
              "best_week_xp": number,"longest_run": number,"practice_days": number
            }[]
                           },
"my_standing":
{ Args: { "p_period": string }; Returns: {
              "gap": number,"next_place": number,"place": number,"students": number,"xp": number
            }[]
                           },
"my_topics":
{ Args: Record<PropertyKey, never>; Returns: {
              "common_problem": string,"solved": number,"status": string,"topic_slug": string,"total": number
            }[]
                           },
"record_submission":
{ Args: { "p_passed": number,"p_problem": string,"p_total": number,"p_user": string,"p_verdict": string }; Returns: {
              "attempts": number,"first_solve": boolean,"xp_awarded": number
            }[]
                           },
"standings":
{ Args: { "p_period": string }; Returns: {
              "challenges": number,"place": number,"problems": number,"reached_at": string,"user_id": string,"xp": number
            }[]
                           },
"week_start_of":
{ Args: { "p_at": string }; Returns: string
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
