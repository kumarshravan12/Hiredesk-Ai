export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  __InternalSupabase: {
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          email: string | null
          full_name: string | null
          id: string
          updated_at: string
          onboarding_completed: boolean | null
          phone: string | null
          location: string | null
          headline: string | null
          linkedin_url: string | null
          github_url: string | null
          website: string | null
        }
        Insert: {
          avatar_url?: string | null
          created_at?: string
          email?: string | null
          full_name?: string | null
          id: string
          updated_at?: string
          onboarding_completed?: boolean | null
          phone?: string | null
          location?: string | null
          headline?: string | null
          linkedin_url?: string | null
          github_url?: string | null
          website?: string | null
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          email?: string | null
          full_name?: string | null
          id?: string
          updated_at?: string
          onboarding_completed?: boolean | null
          phone?: string | null
          location?: string | null
          headline?: string | null
          linkedin_url?: string | null
          github_url?: string | null
          website?: string | null
        }
        Relationships: []
      }
      resumes: {
        Row: {
          id: string
          user_id: string
          file_path: string
          file_name: string
          file_size: number | null
          professional_summary: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id: string
          file_path: string
          file_name: string
          file_size?: number | null
          professional_summary?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          file_path?: string
          file_name?: string
          file_size?: number | null
          professional_summary?: string | null
          created_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "resumes_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          }
        ]
      }
      work_experience: {
        Row: {
          id: string
          user_id: string
          resume_id: string
          company_name: string
          job_title: string
          start_date: string | null
          end_date: string | null
          duration: string | null
          responsibilities: string[] | null
          created_at: string
        }
        Insert: {
          id?: string
          user_id: string
          resume_id: string
          company_name: string
          job_title: string
          start_date?: string | null
          end_date?: string | null
          duration?: string | null
          responsibilities?: string[] | null
          created_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          resume_id?: string
          company_name?: string
          job_title?: string
          start_date?: string | null
          end_date?: string | null
          duration?: string | null
          responsibilities?: string[] | null
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "work_experience_resume_id_fkey"
            columns: ["resume_id"]
            isOneToOne: false
            referencedRelation: "resumes"
            referencedColumns: ["id"]
          }
        ]
      }
      education: {
        Row: {
          id: string
          user_id: string
          resume_id: string
          institution: string
          degree: string
          start_date: string | null
          end_date: string | null
          created_at: string
        }
        Insert: {
          id?: string
          user_id: string
          resume_id: string
          institution: string
          degree: string
          start_date?: string | null
          end_date?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          resume_id?: string
          institution?: string
          degree?: string
          start_date?: string | null
          end_date?: string | null
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "education_resume_id_fkey"
            columns: ["resume_id"]
            isOneToOne: false
            referencedRelation: "resumes"
            referencedColumns: ["id"]
          }
        ]
      }
      skills: {
        Row: {
          id: string
          user_id: string
          resume_id: string
          skill_name: string
          created_at: string
        }
        Insert: {
          id?: string
          user_id: string
          resume_id: string
          skill_name: string
          created_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          resume_id?: string
          skill_name?: string
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "skills_resume_id_fkey"
            columns: ["resume_id"]
            isOneToOne: false
            referencedRelation: "resumes"
            referencedColumns: ["id"]
          }
        ]
      }
      projects: {
        Row: {
          id: string
          user_id: string
          resume_id: string
          project_name: string
          description: string | null
          link: string | null
          created_at: string
        }
        Insert: {
          id?: string
          user_id: string
          resume_id: string
          project_name: string
          description?: string | null
          link?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          resume_id?: string
          project_name?: string
          description?: string | null
          link?: string | null
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "projects_resume_id_fkey"
            columns: ["resume_id"]
            isOneToOne: false
            referencedRelation: "resumes"
            referencedColumns: ["id"]
          }
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

export type Tables<

  PublicTableNameOrOptions extends
    | keyof Database["public"]["Tables"]
    | { schema: keyof Database },
  TableName extends PublicTableNameOrOptions extends { schema: keyof Database }
    ? keyof Database["public"]["Tables"]
    : never = never,
> = PublicTableNameOrOptions extends { schema: keyof Database }
  ? Database["public"]["Tables"][TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : PublicTableNameOrOptions extends keyof Database["public"]["Tables"]
    ? Database["public"]["Tables"][PublicTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never


