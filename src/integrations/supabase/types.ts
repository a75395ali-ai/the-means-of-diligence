export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      curriculum_pages: {
        Row: {
          book_id: string
          content: string
          created_at: string
          extraction_method: string
          grade_id: string
          id: string
          page_number: number
          search: unknown
          subject_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          book_id: string
          content: string
          created_at?: string
          extraction_method?: string
          grade_id: string
          id?: string
          page_number: number
          search?: never
          subject_id: string
          updated_at?: string
        }
        Update: {
          book_id?: string
          content?: string
          created_at?: string
          extraction_method?: string
          grade_id?: string
          id?: string
          page_number?: number
          search?: never
          subject_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "curriculum_pages_book_id_fkey"
            columns: ["book_id"]
            isOneToOne: false
            referencedRelation: "educational_pdfs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "curriculum_pages_grade_id_fkey"
            columns: ["grade_id"]
            isOneToOne: false
            referencedRelation: "grades"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "curriculum_pages_subject_id_fkey"
            columns: ["subject_id"]
            isOneToOne: false
            referencedRelation: "subjects"
            referencedColumns: ["id"]
          },
        ]
      }
      educational_pdfs: {
        Row: {
          cover_url: string | null
          created_at: string
          file_size_bytes: number | null
          grade_id: string | null
          id: string
          lesson_id: string | null
          page_count: number | null
          source_url: string | null
          storage_bucket: string
          storage_path: string
          subject_id: string | null
          text_searchable: boolean
          title_ar: string
          unit_id: string | null
          updated_at: string
          version: number
        }
        ComputedFields: never
        Insert: {
          cover_url?: string | null
          created_at?: string
          file_size_bytes?: number | null
          grade_id?: string | null
          id?: string
          lesson_id?: string | null
          page_count?: number | null
          source_url?: string | null
          storage_bucket?: string
          storage_path: string
          subject_id?: string | null
          text_searchable?: boolean
          title_ar: string
          unit_id?: string | null
          updated_at?: string
          version?: number
        }
        Update: {
          cover_url?: string | null
          created_at?: string
          file_size_bytes?: number | null
          grade_id?: string | null
          id?: string
          lesson_id?: string | null
          page_count?: number | null
          source_url?: string | null
          storage_bucket?: string
          storage_path?: string
          subject_id?: string | null
          text_searchable?: boolean
          title_ar?: string
          unit_id?: string | null
          updated_at?: string
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "educational_pdfs_grade_id_fkey"
            columns: ["grade_id"]
            isOneToOne: false
            referencedRelation: "grades"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "educational_pdfs_lesson_id_fkey"
            columns: ["lesson_id"]
            isOneToOne: false
            referencedRelation: "lessons"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "educational_pdfs_subject_id_fkey"
            columns: ["subject_id"]
            isOneToOne: false
            referencedRelation: "subjects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "educational_pdfs_unit_id_fkey"
            columns: ["unit_id"]
            isOneToOne: false
            referencedRelation: "units"
            referencedColumns: ["id"]
          },
        ]
      }
      exam_attempt_answers: {
        Row: {
          answered_at: string
          attempt_id: string
          created_at: string
          earned_points: number
          id: string
          is_correct: boolean | null
          question_id: string
          user_answer: string | null
        }
        ComputedFields: never
        Insert: {
          answered_at?: string
          attempt_id: string
          created_at?: string
          earned_points?: number
          id?: string
          is_correct?: boolean | null
          question_id: string
          user_answer?: string | null
        }
        Update: {
          answered_at?: string
          attempt_id?: string
          created_at?: string
          earned_points?: number
          id?: string
          is_correct?: boolean | null
          question_id?: string
          user_answer?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "exam_attempt_answers_attempt_id_fkey"
            columns: ["attempt_id"]
            isOneToOne: false
            referencedRelation: "exam_attempts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "exam_attempt_answers_question_id_fkey"
            columns: ["question_id"]
            isOneToOne: false
            referencedRelation: "exam_questions"
            referencedColumns: ["id"]
          },
        ]
      }
      exam_attempts: {
        Row: {
          answered_count: number
          client_updated_at: string | null
          created_at: string
          exam_id: string
          id: string
          local_id: string | null
          max_score: number
          score: number
          submitted_at: string | null
          sync_status: string
          total_questions: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          answered_count?: number
          client_updated_at?: string | null
          created_at?: string
          exam_id: string
          id?: string
          local_id?: string | null
          max_score?: number
          score?: number
          submitted_at?: string | null
          sync_status?: string
          total_questions?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          answered_count?: number
          client_updated_at?: string | null
          created_at?: string
          exam_id?: string
          id?: string
          local_id?: string | null
          max_score?: number
          score?: number
          submitted_at?: string | null
          sync_status?: string
          total_questions?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "exam_attempts_exam_id_fkey"
            columns: ["exam_id"]
            isOneToOne: false
            referencedRelation: "exams"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "exam_attempts_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      exam_questions: {
        Row: {
          correct_answer: string
          created_at: string
          exam_id: string
          explanation: string | null
          id: string
          model_solution: string | null
          options: Json | null
          points: number
          question_order: number
          question_text: string
          question_type: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          correct_answer: string
          created_at?: string
          exam_id: string
          explanation?: string | null
          id?: string
          model_solution?: string | null
          options?: Json | null
          points?: number
          question_order?: number
          question_text: string
          question_type?: string
          updated_at?: string
        }
        Update: {
          correct_answer?: string
          created_at?: string
          exam_id?: string
          explanation?: string | null
          id?: string
          model_solution?: string | null
          options?: Json | null
          points?: number
          question_order?: number
          question_text?: string
          question_type?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "exam_questions_exam_id_fkey"
            columns: ["exam_id"]
            isOneToOne: false
            referencedRelation: "exams"
            referencedColumns: ["id"]
          },
        ]
      }
      exams: {
        Row: {
          created_at: string
          duration_minutes: number | null
          exam_year: number
          grade_id: string
          id: string
          is_published: boolean
          pdf_storage_path: string | null
          subject_id: string
          title_ar: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          duration_minutes?: number | null
          exam_year: number
          grade_id: string
          id?: string
          is_published?: boolean
          pdf_storage_path?: string | null
          subject_id: string
          title_ar: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          duration_minutes?: number | null
          exam_year?: number
          grade_id?: string
          id?: string
          is_published?: boolean
          pdf_storage_path?: string | null
          subject_id?: string
          title_ar?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "exams_grade_id_fkey"
            columns: ["grade_id"]
            isOneToOne: false
            referencedRelation: "grades"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "exams_subject_id_fkey"
            columns: ["subject_id"]
            isOneToOne: false
            referencedRelation: "subjects"
            referencedColumns: ["id"]
          },
        ]
      }
      grades: {
        Row: {
          code: string
          created_at: string
          id: string
          name_ar: string
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string
          id?: string
          name_ar: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          code?: string
          created_at?: string
          id?: string
          name_ar?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      lesson_progress: {
        Row: {
          client_updated_at: string | null
          completed_at: string | null
          completion_percentage: number
          created_at: string
          id: string
          is_completed: boolean
          lesson_id: string
          local_id: string | null
          sync_status: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          client_updated_at?: string | null
          completed_at?: string | null
          completion_percentage?: number
          created_at?: string
          id?: string
          is_completed?: boolean
          lesson_id: string
          local_id?: string | null
          sync_status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          client_updated_at?: string | null
          completed_at?: string | null
          completion_percentage?: number
          created_at?: string
          id?: string
          is_completed?: boolean
          lesson_id?: string
          local_id?: string | null
          sync_status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "lesson_progress_lesson_id_fkey"
            columns: ["lesson_id"]
            isOneToOne: false
            referencedRelation: "lessons"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lesson_progress_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      lessons: {
        Row: {
          created_at: string
          estimated_minutes: number
          id: string
          is_published: boolean
          lesson_order: number
          summary_ar: string | null
          title_ar: string
          unit_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          estimated_minutes?: number
          id?: string
          is_published?: boolean
          lesson_order?: number
          summary_ar?: string | null
          title_ar: string
          unit_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          estimated_minutes?: number
          id?: string
          is_published?: boolean
          lesson_order?: number
          summary_ar?: string | null
          title_ar?: string
          unit_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "lessons_unit_id_fkey"
            columns: ["unit_id"]
            isOneToOne: false
            referencedRelation: "units"
            referencedColumns: ["id"]
          },
        ]
      }
      planner_settings: {
        Row: {
          revision: number
          settings: NonNullable<Json>
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          revision?: number
          settings?: NonNullable<Json>
          updated_at?: string
          user_id: string
        }
        Update: {
          revision?: number
          settings?: NonNullable<Json>
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "planner_settings_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          email: string | null
          full_name: string
          governorate: string | null
          grade_id: string | null
          id: string
          phone: string | null
          preferences: NonNullable<Json>
          school_name: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email?: string | null
          full_name: string
          governorate?: string | null
          grade_id?: string | null
          id: string
          phone?: string | null
          preferences?: NonNullable<Json>
          school_name?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          email?: string | null
          full_name?: string
          governorate?: string | null
          grade_id?: string | null
          id?: string
          phone?: string | null
          preferences?: NonNullable<Json>
          school_name?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "profiles_grade_id_fkey"
            columns: ["grade_id"]
            isOneToOne: false
            referencedRelation: "grades"
            referencedColumns: ["id"]
          },
        ]
      }
      quiz_results: {
        Row: {
          created_at: string
          id: string
          kind: string
          review_topics: string[]
          score: number
          subject_id: string | null
          subject_title: string
          topic: string
          total: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          kind?: string
          review_topics?: string[]
          score: number
          subject_id?: string | null
          subject_title?: string
          topic?: string
          total: number
          user_id?: string
        }
        Update: {
          created_at?: string
          id?: string
          kind?: string
          review_topics?: string[]
          score?: number
          subject_id?: string | null
          subject_title?: string
          topic?: string
          total?: number
          user_id?: string
        }
        Relationships: []
      }
      schedule_adjustments: {
        Row: {
          adjusted_at: string
          created_at: string
          id: string
          new_date: string
          previous_date: string
          reason: string | null
          source: string
          task_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          adjusted_at?: string
          created_at?: string
          id?: string
          new_date: string
          previous_date: string
          reason?: string | null
          source?: string
          task_id: string
          user_id: string
        }
        Update: {
          adjusted_at?: string
          created_at?: string
          id?: string
          new_date?: string
          previous_date?: string
          reason?: string | null
          source?: string
          task_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "schedule_adjustments_task_id_fkey"
            columns: ["task_id"]
            isOneToOne: false
            referencedRelation: "study_tasks"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "schedule_adjustments_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      study_logs: {
        Row: {
          client_updated_at: string | null
          created_at: string
          duration_minutes: number
          id: string
          lesson_id: string | null
          local_id: string | null
          notes: string | null
          study_date: string
          sync_status: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          client_updated_at?: string | null
          created_at?: string
          duration_minutes: number
          id?: string
          lesson_id?: string | null
          local_id?: string | null
          notes?: string | null
          study_date?: string
          sync_status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          client_updated_at?: string | null
          created_at?: string
          duration_minutes?: number
          id?: string
          lesson_id?: string | null
          local_id?: string | null
          notes?: string | null
          study_date?: string
          sync_status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "study_logs_lesson_id_fkey"
            columns: ["lesson_id"]
            isOneToOne: false
            referencedRelation: "lessons"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "study_logs_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      study_memory: {
        Row: {
          created_at: string
          id: string
          last_point: string
          mastered: string[]
          sessions: number
          struggles: string[]
          subject_id: string
          subject_title: string
          topic: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          last_point?: string
          mastered?: string[]
          sessions?: number
          struggles?: string[]
          subject_id: string
          subject_title?: string
          topic: string
          updated_at?: string
          user_id?: string
        }
        Update: {
          created_at?: string
          id?: string
          last_point?: string
          mastered?: string[]
          sessions?: number
          struggles?: string[]
          subject_id?: string
          subject_title?: string
          topic?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      study_plans: {
        Row: {
          client_updated_at: string | null
          created_at: string
          end_date: string
          id: string
          local_id: string | null
          start_date: string
          status: string
          sync_status: string
          title_ar: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          client_updated_at?: string | null
          created_at?: string
          end_date: string
          id?: string
          local_id?: string | null
          start_date: string
          status?: string
          sync_status?: string
          title_ar: string
          updated_at?: string
          user_id: string
        }
        Update: {
          client_updated_at?: string | null
          created_at?: string
          end_date?: string
          id?: string
          local_id?: string | null
          start_date?: string
          status?: string
          sync_status?: string
          title_ar?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "study_plans_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      study_tasks: {
        Row: {
          client_updated_at: string | null
          completed_at: string | null
          created_at: string
          estimated_minutes: number
          id: string
          is_completed: boolean
          lesson_id: string | null
          local_id: string | null
          plan_id: string
          planner_mode: string
          scheduled_date: string
          scheduled_time: string
          subject_id: string | null
          sync_status: string
          title_ar: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          client_updated_at?: string | null
          completed_at?: string | null
          created_at?: string
          estimated_minutes?: number
          id?: string
          is_completed?: boolean
          lesson_id?: string | null
          local_id?: string | null
          plan_id: string
          planner_mode?: string
          scheduled_date: string
          scheduled_time?: string
          subject_id?: string | null
          sync_status?: string
          title_ar: string
          updated_at?: string
          user_id: string
        }
        Update: {
          client_updated_at?: string | null
          completed_at?: string | null
          created_at?: string
          estimated_minutes?: number
          id?: string
          is_completed?: boolean
          lesson_id?: string | null
          local_id?: string | null
          plan_id?: string
          planner_mode?: string
          scheduled_date?: string
          scheduled_time?: string
          subject_id?: string | null
          sync_status?: string
          title_ar?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "study_tasks_lesson_id_fkey"
            columns: ["lesson_id"]
            isOneToOne: false
            referencedRelation: "lessons"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "study_tasks_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "study_plans"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "study_tasks_subject_id_fkey"
            columns: ["subject_id"]
            isOneToOne: false
            referencedRelation: "subjects"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "study_tasks_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      subjects: {
        Row: {
          created_at: string
          grade_id: string
          id: string
          slug: string | null
          sort_order: number
          title_ar: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          grade_id: string
          id?: string
          slug?: string | null
          sort_order?: number
          title_ar: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          grade_id?: string
          id?: string
          slug?: string | null
          sort_order?: number
          title_ar?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "subjects_grade_id_fkey"
            columns: ["grade_id"]
            isOneToOne: false
            referencedRelation: "grades"
            referencedColumns: ["id"]
          },
        ]
      }
      textbook_progress: {
        Row: {
          completed_at: string | null
          id: string
          is_completed: boolean
          opened_at: string
          pdf_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          completed_at?: string | null
          id?: string
          is_completed?: boolean
          opened_at?: string
          pdf_id: string
          user_id: string
        }
        Update: {
          completed_at?: string | null
          id?: string
          is_completed?: boolean
          opened_at?: string
          pdf_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "textbook_progress_pdf_id_fkey"
            columns: ["pdf_id"]
            isOneToOne: false
            referencedRelation: "educational_pdfs"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "textbook_progress_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      units: {
        Row: {
          created_at: string
          id: string
          subject_id: string
          title_ar: string
          unit_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          subject_id: string
          title_ar: string
          unit_order?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          subject_id?: string
          title_ar?: string
          unit_order?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "units_subject_id_fkey"
            columns: ["subject_id"]
            isOneToOne: false
            referencedRelation: "subjects"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      apply_planner_schedule: {
        Args: { _revision: number; _rows: Json }
        Returns: undefined
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
      normalize_ar: { Args: { _t: string }; Returns: string }
      search_curriculum_pages: {
        Args: {
          _book_id: string
          _grade_id: string
          _limit?: number
          _subject_id: string
          _terms: string[]
        }
        Returns: {
          book_id: string
          book_title: string
          content: string
          page_number: number
          rank: number
        }[]
      }
    }
    Enums: {
      app_role: "admin" | "student"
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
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
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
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
      app_role: ["admin", "student"],
    },
  },
} as const
