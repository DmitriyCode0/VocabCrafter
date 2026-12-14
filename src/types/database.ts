import type { Role } from "./roles";

export type ApprovalStatus = "pending" | "approved" | "rejected";

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          email: string;
          full_name: string | null;
          avatar_url: string | null;
          role: Role;
          approval_status: ApprovalStatus;
          registration_note: string | null;
          approved_at: string | null;
          approved_by: string | null;
          onboarding_completed: boolean;
          cefr_level: string;
          preferred_language: string;
          source_language: string;
          english_variant_preference: string;
          app_language: string;
          ai_voice: string;
          plan: string;
          ai_calls_this_month: number;
          ai_calls_reset_at: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          email: string;
          full_name?: string | null;
          avatar_url?: string | null;
          role?: Role;
          approval_status?: ApprovalStatus;
          registration_note?: string | null;
          approved_at?: string | null;
          approved_by?: string | null;
          onboarding_completed?: boolean;
          cefr_level?: string;
          preferred_language?: string;
          source_language?: string;
          english_variant_preference?: string;
          app_language?: string;
          ai_voice?: string;
          plan?: string;
          ai_calls_this_month?: number;
          ai_calls_reset_at?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          email?: string;
          full_name?: string | null;
          avatar_url?: string | null;
          role?: Role;
          approval_status?: ApprovalStatus;
          registration_note?: string | null;
          approved_at?: string | null;
          approved_by?: string | null;
          onboarding_completed?: boolean;
          cefr_level?: string;
          preferred_language?: string;
          source_language?: string;
          english_variant_preference?: string;
          app_language?: string;
          ai_voice?: string;
          plan?: string;
          ai_calls_this_month?: number;
          ai_calls_reset_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      plan_limits: {
        Row: {
          key: string;
          price: number;
          ai_calls_per_month: number;
          reports_per_month: number | null;
          quizzes_per_month: number | null;
          attempts_per_month: number | null;
          word_banks: number | null;
          updated_at: string;
        };
        Insert: {
          key: string;
          price: number;
          ai_calls_per_month: number;
          reports_per_month?: number | null;
          quizzes_per_month?: number | null;
          attempts_per_month?: number | null;
          word_banks?: number | null;
          updated_at?: string;
        };
        Update: {
          key?: string;
          price?: number;
          ai_calls_per_month?: number;
          reports_per_month?: number | null;
          quizzes_per_month?: number | null;
          attempts_per_month?: number | null;
          word_banks?: number | null;
          updated_at?: string;
        };
        Relationships: [];
      };
      student_progress_insights: {
        Row: {
          id: string;
          user_id: string;
          insights: Json | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          insights?: Json | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          insights?: Json | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "student_progress_insights_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      grammar_article_editor_permissions: {
        Row: {
          user_id: string;
          granted_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          user_id: string;
          granted_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          user_id?: string;
          granted_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "grammar_article_editor_permissions_granted_by_fkey";
            columns: ["granted_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "grammar_article_editor_permissions_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: true;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      passive_vocabulary_dictionary_editor_permissions: {
        Row: {
          id: string;
          user_id: string;
          granted_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          granted_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          granted_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "passive_vocabulary_dictionary_editor_permissions_granted_by_fkey";
            columns: ["granted_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "passive_vocabulary_dictionary_editor_permissions_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: true;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      student_grammar_topic_mastery: {
        Row: {
          id: string;
          student_id: string;
          topic_key: string;
          source: string;
          tutor_id: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          student_id: string;
          topic_key: string;
          source: string;
          tutor_id?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          student_id?: string;
          topic_key?: string;
          source?: string;
          tutor_id?: string | null;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "student_grammar_topic_mastery_student_id_fkey";
            columns: ["student_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "student_grammar_topic_mastery_tutor_id_fkey";
            columns: ["tutor_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      student_progress_reviews: {
        Row: {
          id: string;
          student_id: string;
          tutor_id: string;
          content: string;
          rating: number | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          student_id: string;
          tutor_id: string;
          content: string;
          rating?: number | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          student_id?: string;
          tutor_id?: string;
          content?: string;
          rating?: number | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "student_progress_reviews_student_id_fkey";
            columns: ["student_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "student_progress_reviews_tutor_id_fkey";
            columns: ["tutor_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      tutor_student_lessons: {
        Row: {
          id: string;
          tutor_id: string;
          student_id: string | null;
          title: string | null;
          lesson_date: string;
          start_time: string | null;
          end_time: string | null;
          time_zone: string | null;
          start_at: string | null;
          end_at: string | null;
          notes: string | null;
          status: "planned" | "completed" | "cancelled";
          price_cents: number;
          meet_url: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          tutor_id: string;
          student_id?: string | null;
          title?: string | null;
          lesson_date: string;
          start_time?: string | null;
          end_time?: string | null;
          time_zone?: string | null;
          start_at?: string | null;
          end_at?: string | null;
          notes?: string | null;
          status?: "planned" | "completed" | "cancelled";
          price_cents?: number;
          meet_url?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          tutor_id?: string;
          student_id?: string | null;
          title?: string | null;
          lesson_date?: string;
          start_time?: string | null;
          end_time?: string | null;
          time_zone?: string | null;
          start_at?: string | null;
          end_at?: string | null;
          notes?: string | null;
          status?: "planned" | "completed" | "cancelled";
          price_cents?: number;
          meet_url?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "tutor_student_lessons_student_id_fkey";
            columns: ["student_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "tutor_student_lessons_tutor_id_fkey";
            columns: ["tutor_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      tutor_student_lesson_library: {
        Row: {
          id: string;
          tutor_id: string;
          student_id: string;
          lesson_key: string;
          completed_at: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          tutor_id: string;
          student_id: string;
          lesson_key: string;
          completed_at?: string;
          created_at?: string;
        };
        Update: {
          tutor_id?: string;
          student_id?: string;
          lesson_key?: string;
          completed_at?: string;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "tutor_student_lesson_library_student_id_fkey";
            columns: ["student_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "tutor_student_lesson_library_tutor_id_fkey";
            columns: ["tutor_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      tutor_student_classrooms: {
        Row: {
          id: string;
          connection_id: string;
          provider: string;
          provider_room_key: string;
          room_status: string;
          recording_consent_status: string;
          recording_status: string;
          transcript_status: string;
          created_by: string | null;
          started_at: string | null;
          ended_at: string | null;
          last_recording_started_at: string | null;
          last_recording_ended_at: string | null;
          last_activity_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          connection_id: string;
          provider?: string;
          provider_room_key: string;
          room_status?: string;
          recording_consent_status?: string;
          recording_status?: string;
          transcript_status?: string;
          created_by?: string | null;
          started_at?: string | null;
          ended_at?: string | null;
          last_recording_started_at?: string | null;
          last_recording_ended_at?: string | null;
          last_activity_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          connection_id?: string;
          provider?: string;
          provider_room_key?: string;
          room_status?: string;
          recording_consent_status?: string;
          recording_status?: string;
          transcript_status?: string;
          created_by?: string | null;
          started_at?: string | null;
          ended_at?: string | null;
          last_recording_started_at?: string | null;
          last_recording_ended_at?: string | null;
          last_activity_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "tutor_student_classrooms_connection_id_fkey";
            columns: ["connection_id"];
            isOneToOne: false;
            referencedRelation: "tutor_students";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "tutor_student_classrooms_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      tutor_student_classroom_recordings: {
        Row: {
          id: string;
          classroom_id: string;
          created_by: string | null;
          storage_bucket: string | null;
          storage_path: string | null;
          provider_recording_id: string | null;
          status: string;
          duration_seconds: number | null;
          consent_snapshot: Json;
          error_message: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          classroom_id: string;
          created_by?: string | null;
          storage_bucket?: string | null;
          storage_path?: string | null;
          provider_recording_id?: string | null;
          status?: string;
          duration_seconds?: number | null;
          consent_snapshot?: Json;
          error_message?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          classroom_id?: string;
          created_by?: string | null;
          storage_bucket?: string | null;
          storage_path?: string | null;
          provider_recording_id?: string | null;
          status?: string;
          duration_seconds?: number | null;
          consent_snapshot?: Json;
          error_message?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "tutor_student_classroom_recordings_classroom_id_fkey";
            columns: ["classroom_id"];
            isOneToOne: false;
            referencedRelation: "tutor_student_classrooms";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "tutor_student_classroom_recordings_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      tutor_student_classroom_transcripts: {
        Row: {
          id: string;
          recording_id: string;
          classroom_id: string;
          language_code: string | null;
          diarization_status: string;
          review_status: string;
          full_text: string | null;
          error_message: string | null;
          active_evidence_synced_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          recording_id: string;
          classroom_id: string;
          language_code?: string | null;
          diarization_status?: string;
          review_status?: string;
          full_text?: string | null;
          error_message?: string | null;
          active_evidence_synced_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          recording_id?: string;
          classroom_id?: string;
          language_code?: string | null;
          diarization_status?: string;
          review_status?: string;
          full_text?: string | null;
          error_message?: string | null;
          active_evidence_synced_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "tutor_student_classroom_transcripts_classroom_id_fkey";
            columns: ["classroom_id"];
            isOneToOne: false;
            referencedRelation: "tutor_student_classrooms";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "tutor_student_classroom_transcripts_recording_id_fkey";
            columns: ["recording_id"];
            isOneToOne: false;
            referencedRelation: "tutor_student_classroom_recordings";
            referencedColumns: ["id"];
          },
        ];
      };
      tutor_student_classroom_transcript_segments: {
        Row: {
          id: string;
          transcript_id: string;
          classroom_id: string;
          speaker_role: string;
          speaker_label: string | null;
          started_at_seconds: number | null;
          ended_at_seconds: number | null;
          content: string;
          confidence: number | null;
          needs_review: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          transcript_id: string;
          classroom_id: string;
          speaker_role?: string;
          speaker_label?: string | null;
          started_at_seconds?: number | null;
          ended_at_seconds?: number | null;
          content: string;
          confidence?: number | null;
          needs_review?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          transcript_id?: string;
          classroom_id?: string;
          speaker_role?: string;
          speaker_label?: string | null;
          started_at_seconds?: number | null;
          ended_at_seconds?: number | null;
          content?: string;
          confidence?: number | null;
          needs_review?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "tutor_student_classroom_transcript_segments_classroom_id_fkey";
            columns: ["classroom_id"];
            isOneToOne: false;
            referencedRelation: "tutor_student_classrooms";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "tutor_student_classroom_transcript_segments_transcript_id_fkey";
            columns: ["transcript_id"];
            isOneToOne: false;
            referencedRelation: "tutor_student_classroom_transcripts";
            referencedColumns: ["id"];
          },
        ];
      };
      tutor_student_classroom_session_summaries: {
        Row: {
          id: string;
          classroom_id: string;
          connection_id: string;
          created_by: string | null;
          last_reported_by: string | null;
          session_started_at: string;
          session_ended_at: string | null;
          duration_seconds: number | null;
          tutor_speaking_seconds: number;
          student_speaking_seconds: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          classroom_id: string;
          connection_id: string;
          created_by?: string | null;
          last_reported_by?: string | null;
          session_started_at: string;
          session_ended_at?: string | null;
          duration_seconds?: number | null;
          tutor_speaking_seconds?: number;
          student_speaking_seconds?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          classroom_id?: string;
          connection_id?: string;
          created_by?: string | null;
          last_reported_by?: string | null;
          session_started_at?: string;
          session_ended_at?: string | null;
          duration_seconds?: number | null;
          tutor_speaking_seconds?: number;
          student_speaking_seconds?: number;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "tutor_student_classroom_session_summaries_classroom_id_fkey";
            columns: ["classroom_id"];
            isOneToOne: false;
            referencedRelation: "tutor_student_classrooms";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "tutor_student_classroom_session_summaries_connection_id_fkey";
            columns: ["connection_id"];
            isOneToOne: false;
            referencedRelation: "tutor_students";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "tutor_student_classroom_session_summaries_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "tutor_student_classroom_session_summaries_last_reported_by_fkey";
            columns: ["last_reported_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      lesson_room_sessions: {
        Row: {
          id: string;
          lesson_id: string;
          provider: string;
          provider_room_key: string;
          room_status: string;
          recording_consent_status: string;
          recording_status: string;
          transcript_status: string;
          created_by: string | null;
          started_at: string | null;
          ended_at: string | null;
          last_recording_started_at: string | null;
          last_recording_ended_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          lesson_id: string;
          provider?: string;
          provider_room_key: string;
          room_status?: string;
          recording_consent_status?: string;
          recording_status?: string;
          transcript_status?: string;
          created_by?: string | null;
          started_at?: string | null;
          ended_at?: string | null;
          last_recording_started_at?: string | null;
          last_recording_ended_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          lesson_id?: string;
          provider?: string;
          provider_room_key?: string;
          room_status?: string;
          recording_consent_status?: string;
          recording_status?: string;
          transcript_status?: string;
          created_by?: string | null;
          started_at?: string | null;
          ended_at?: string | null;
          last_recording_started_at?: string | null;
          last_recording_ended_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "lesson_room_sessions_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "lesson_room_sessions_lesson_id_fkey";
            columns: ["lesson_id"];
            isOneToOne: false;
            referencedRelation: "tutor_student_lessons";
            referencedColumns: ["id"];
          },
        ];
      };
      lesson_room_recordings: {
        Row: {
          id: string;
          session_id: string;
          lesson_id: string;
          created_by: string | null;
          storage_bucket: string | null;
          storage_path: string | null;
          provider_recording_id: string | null;
          status: string;
          duration_seconds: number | null;
          consent_snapshot: Json;
          error_message: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          session_id: string;
          lesson_id: string;
          created_by?: string | null;
          storage_bucket?: string | null;
          storage_path?: string | null;
          provider_recording_id?: string | null;
          status?: string;
          duration_seconds?: number | null;
          consent_snapshot?: Json;
          error_message?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          session_id?: string;
          lesson_id?: string;
          created_by?: string | null;
          storage_bucket?: string | null;
          storage_path?: string | null;
          provider_recording_id?: string | null;
          status?: string;
          duration_seconds?: number | null;
          consent_snapshot?: Json;
          error_message?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "lesson_room_recordings_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "lesson_room_recordings_lesson_id_fkey";
            columns: ["lesson_id"];
            isOneToOne: false;
            referencedRelation: "tutor_student_lessons";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "lesson_room_recordings_session_id_fkey";
            columns: ["session_id"];
            isOneToOne: false;
            referencedRelation: "lesson_room_sessions";
            referencedColumns: ["id"];
          },
        ];
      };
      lesson_room_transcripts: {
        Row: {
          id: string;
          recording_id: string;
          lesson_id: string;
          language_code: string | null;
          diarization_status: string;
          review_status: string;
          full_text: string | null;
          error_message: string | null;
          active_evidence_synced_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          recording_id: string;
          lesson_id: string;
          language_code?: string | null;
          diarization_status?: string;
          review_status?: string;
          full_text?: string | null;
          error_message?: string | null;
          active_evidence_synced_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          recording_id?: string;
          lesson_id?: string;
          language_code?: string | null;
          diarization_status?: string;
          review_status?: string;
          full_text?: string | null;
          error_message?: string | null;
          active_evidence_synced_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "lesson_room_transcripts_lesson_id_fkey";
            columns: ["lesson_id"];
            isOneToOne: false;
            referencedRelation: "tutor_student_lessons";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "lesson_room_transcripts_recording_id_fkey";
            columns: ["recording_id"];
            isOneToOne: false;
            referencedRelation: "lesson_room_recordings";
            referencedColumns: ["id"];
          },
        ];
      };
      lesson_room_transcript_segments: {
        Row: {
          id: string;
          transcript_id: string;
          lesson_id: string;
          speaker_role: string;
          speaker_label: string | null;
          started_at_seconds: number | null;
          ended_at_seconds: number | null;
          content: string;
          confidence: number | null;
          needs_review: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          transcript_id: string;
          lesson_id: string;
          speaker_role?: string;
          speaker_label?: string | null;
          started_at_seconds?: number | null;
          ended_at_seconds?: number | null;
          content: string;
          confidence?: number | null;
          needs_review?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          transcript_id?: string;
          lesson_id?: string;
          speaker_role?: string;
          speaker_label?: string | null;
          started_at_seconds?: number | null;
          ended_at_seconds?: number | null;
          content?: string;
          confidence?: number | null;
          needs_review?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "lesson_room_transcript_segments_lesson_id_fkey";
            columns: ["lesson_id"];
            isOneToOne: false;
            referencedRelation: "tutor_student_lessons";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "lesson_room_transcript_segments_transcript_id_fkey";
            columns: ["transcript_id"];
            isOneToOne: false;
            referencedRelation: "lesson_room_transcripts";
            referencedColumns: ["id"];
          },
        ];
      };
      tutor_student_balance_transactions: {
        Row: {
          id: string;
          tutor_id: string;
          student_id: string;
          created_by: string;
          amount_cents: number;
          note: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          tutor_id: string;
          student_id: string;
          created_by: string;
          amount_cents: number;
          note?: string | null;
          created_at?: string;
        };
        Update: {
          tutor_id?: string;
          student_id?: string;
          created_by?: string;
          amount_cents?: number;
          note?: string | null;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "tutor_student_balance_transactions_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "tutor_student_balance_transactions_student_id_fkey";
            columns: ["student_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "tutor_student_balance_transactions_tutor_id_fkey";
            columns: ["tutor_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      google_calendar_connections: {
        Row: {
          user_id: string;
          google_email: string | null;
          calendar_id: string;
          access_token: string;
          refresh_token: string;
          scope: string | null;
          access_token_expires_at: string | null;
          last_synced_at: string | null;
          last_sync_error: string | null;
          connected_at: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          user_id: string;
          google_email?: string | null;
          calendar_id?: string;
          access_token: string;
          refresh_token: string;
          scope?: string | null;
          access_token_expires_at?: string | null;
          last_synced_at?: string | null;
          last_sync_error?: string | null;
          connected_at?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          user_id?: string;
          google_email?: string | null;
          calendar_id?: string;
          access_token?: string;
          refresh_token?: string;
          scope?: string | null;
          access_token_expires_at?: string | null;
          last_synced_at?: string | null;
          last_sync_error?: string | null;
          connected_at?: string;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "google_calendar_connections_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: true;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      lesson_google_calendar_events: {
        Row: {
          lesson_id: string;
          user_id: string;
          google_calendar_id: string;
          google_event_id: string;
          synced_at: string;
          last_error: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          lesson_id: string;
          user_id: string;
          google_calendar_id?: string;
          google_event_id: string;
          synced_at?: string;
          last_error?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          lesson_id?: string;
          user_id?: string;
          google_calendar_id?: string;
          google_event_id?: string;
          synced_at?: string;
          last_error?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "lesson_google_calendar_events_lesson_id_fkey";
            columns: ["lesson_id"];
            isOneToOne: true;
            referencedRelation: "tutor_student_lessons";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "lesson_google_calendar_events_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      active_vocabulary_evidence: {
        Row: {
          id: string;
          student_id: string;
          library_item_id: string | null;
          term: string;
          normalized_term: string;
          source_type: "lesson_recording" | "manual_list" | "other";
          source_label: string | null;
          usage_count: number;
          first_used_at: string;
          last_used_at: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          student_id: string;
          library_item_id?: string | null;
          term: string;
          normalized_term: string;
          source_type?: "lesson_recording" | "manual_list" | "other";
          source_label?: string | null;
          usage_count?: number;
          first_used_at?: string;
          last_used_at?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          student_id?: string;
          library_item_id?: string | null;
          term?: string;
          normalized_term?: string;
          source_type?: "lesson_recording" | "manual_list" | "other";
          source_label?: string | null;
          usage_count?: number;
          first_used_at?: string;
          last_used_at?: string;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "active_vocabulary_evidence_library_item_id_fkey";
            columns: ["library_item_id"];
            isOneToOne: false;
            referencedRelation: "passive_vocabulary_library";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "active_vocabulary_evidence_student_id_fkey";
            columns: ["student_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      student_vocabulary_items: {
        Row: {
          id: string;
          student_id: string;
          library_item_id: string | null;
          term: string;
          normalized_term: string;
          item_type: "word" | "phrase";
          current_state: "passive_only" | "active_and_passive" | "learning";
          group_override: "passive_only" | "active_and_passive" | null;
          custom_definition: string | null;
          has_active_evidence: boolean;
          has_passive_evidence: boolean;
          moved_to_learning_at: string | null;
          learning_archived_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          student_id: string;
          library_item_id?: string | null;
          term: string;
          normalized_term: string;
          item_type: "word" | "phrase";
          current_state: "passive_only" | "active_and_passive" | "learning";
          group_override?: "passive_only" | "active_and_passive" | null;
          custom_definition?: string | null;
          has_active_evidence?: boolean;
          has_passive_evidence?: boolean;
          moved_to_learning_at?: string | null;
          learning_archived_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          student_id?: string;
          library_item_id?: string | null;
          term?: string;
          normalized_term?: string;
          item_type?: "word" | "phrase";
          current_state?: "passive_only" | "active_and_passive" | "learning";
          group_override?: "passive_only" | "active_and_passive" | null;
          custom_definition?: string | null;
          has_active_evidence?: boolean;
          has_passive_evidence?: boolean;
          moved_to_learning_at?: string | null;
          learning_archived_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "student_vocabulary_items_library_item_id_fkey";
            columns: ["library_item_id"];
            isOneToOne: false;
            referencedRelation: "passive_vocabulary_library";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "student_vocabulary_items_student_id_fkey";
            columns: ["student_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      passive_vocabulary_evidence: {
        Row: {
          id: string;
          student_id: string;
          imported_by: string | null;
          library_item_id: string | null;
          term: string;
          normalized_term: string;
          definition: string | null;
          item_type: "word" | "phrase";
          source_type: "full_text" | "manual_list" | "curated_list";
          source_label: string | null;
          confidence: number;
          import_count: number;
          last_imported_at: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          student_id: string;
          imported_by?: string | null;
          library_item_id?: string | null;
          term: string;
          normalized_term: string;
          definition?: string | null;
          item_type?: "word" | "phrase";
          source_type?: "full_text" | "manual_list" | "curated_list";
          source_label?: string | null;
          confidence?: number;
          import_count?: number;
          last_imported_at?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          student_id?: string;
          imported_by?: string | null;
          library_item_id?: string | null;
          term?: string;
          normalized_term?: string;
          definition?: string | null;
          item_type?: "word" | "phrase";
          source_type?: "full_text" | "manual_list" | "curated_list";
          source_label?: string | null;
          confidence?: number;
          import_count?: number;
          last_imported_at?: string;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "passive_vocabulary_evidence_imported_by_fkey";
            columns: ["imported_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "passive_vocabulary_evidence_library_item_id_fkey";
            columns: ["library_item_id"];
            isOneToOne: false;
            referencedRelation: "passive_vocabulary_library";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "passive_vocabulary_evidence_student_id_fkey";
            columns: ["student_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      passive_vocabulary_library: {
        Row: {
          id: string;
          canonical_term: string;
          normalized_term: string;
          item_type: "word" | "phrase";
          cefr_level: string | null;
          part_of_speech: string | null;
          attributes: Json;
          approval_status: "unconfirmed" | "confirmed" | "rejected";
          rejection_reason: string | null;
          enrichment_status: "pending" | "completed" | "failed";
          enrichment_error: string | null;
          created_by: string | null;
          reviewed_by: string | null;
          reviewed_at: string | null;
          updated_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          canonical_term: string;
          normalized_term: string;
          item_type?: "word" | "phrase";
          cefr_level?: string | null;
          part_of_speech?: string | null;
          attributes?: Json;
          approval_status?: "unconfirmed" | "confirmed" | "rejected";
          rejection_reason?: string | null;
          enrichment_status?: "pending" | "completed" | "failed";
          enrichment_error?: string | null;
          created_by?: string | null;
          reviewed_by?: string | null;
          reviewed_at?: string | null;
          updated_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          canonical_term?: string;
          normalized_term?: string;
          item_type?: "word" | "phrase";
          cefr_level?: string | null;
          part_of_speech?: string | null;
          attributes?: Json;
          approval_status?: "unconfirmed" | "confirmed" | "rejected";
          rejection_reason?: string | null;
          enrichment_status?: "pending" | "completed" | "failed";
          enrichment_error?: string | null;
          created_by?: string | null;
          reviewed_by?: string | null;
          reviewed_at?: string | null;
          updated_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "passive_vocabulary_library_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "passive_vocabulary_library_updated_by_fkey";
            columns: ["updated_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "passive_vocabulary_library_reviewed_by_fkey";
            columns: ["reviewed_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      passive_vocabulary_library_forms: {
        Row: {
          id: string;
          library_item_id: string;
          form_term: string;
          normalized_form: string;
          item_type: "word" | "phrase";
          is_canonical: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          library_item_id: string;
          form_term: string;
          normalized_form: string;
          item_type?: "word" | "phrase";
          is_canonical?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          library_item_id?: string;
          form_term?: string;
          normalized_form?: string;
          item_type?: "word" | "phrase";
          is_canonical?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "passive_vocabulary_library_forms_library_item_id_fkey";
            columns: ["library_item_id"];
            isOneToOne: false;
            referencedRelation: "passive_vocabulary_library";
            referencedColumns: ["id"];
          },
        ];
      };
      passive_vocabulary_library_ukrainian_forms: {
        Row: {
          id: string;
          library_item_id: string;
          form_term: string;
          normalized_form: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          library_item_id: string;
          form_term: string;
          normalized_form: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          library_item_id?: string;
          form_term?: string;
          normalized_form?: string;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "passive_vocabulary_library_ukrainian_forms_library_item_id_fkey";
            columns: ["library_item_id"];
            isOneToOne: false;
            referencedRelation: "passive_vocabulary_library";
            referencedColumns: ["id"];
          },
        ];
      };
      passive_vocabulary_library_suggestions: {
        Row: {
          id: string;
          library_item_id: string;
          proposed_canonical_term: string;
          proposed_normalized_term: string;
          proposed_cefr_level: string | null;
          proposed_part_of_speech: string | null;
          proposed_attributes: Json;
          suggestion_note: string | null;
          review_note: string | null;
          status: "pending" | "approved" | "rejected";
          created_by: string;
          reviewed_by: string | null;
          created_at: string;
          updated_at: string;
          reviewed_at: string | null;
        };
        Insert: {
          id?: string;
          library_item_id: string;
          proposed_canonical_term: string;
          proposed_normalized_term: string;
          proposed_cefr_level?: string | null;
          proposed_part_of_speech?: string | null;
          proposed_attributes?: Json;
          suggestion_note?: string | null;
          review_note?: string | null;
          status?: "pending" | "approved" | "rejected";
          created_by: string;
          reviewed_by?: string | null;
          created_at?: string;
          updated_at?: string;
          reviewed_at?: string | null;
        };
        Update: {
          id?: string;
          library_item_id?: string;
          proposed_canonical_term?: string;
          proposed_normalized_term?: string;
          proposed_cefr_level?: string | null;
          proposed_part_of_speech?: string | null;
          proposed_attributes?: Json;
          suggestion_note?: string | null;
          review_note?: string | null;
          status?: "pending" | "approved" | "rejected";
          created_by?: string;
          reviewed_by?: string | null;
          created_at?: string;
          updated_at?: string;
          reviewed_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "passive_vocabulary_library_suggestions_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "passive_vocabulary_library_suggestions_library_item_id_fkey";
            columns: ["library_item_id"];
            isOneToOne: false;
            referencedRelation: "passive_vocabulary_library";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "passive_vocabulary_library_suggestions_reviewed_by_fkey";
            columns: ["reviewed_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      classes: {
        Row: {
          id: string;
          tutor_id: string;
          name: string;
          description: string | null;
          join_code: string;
          cefr_level: string;
          is_active: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          tutor_id: string;
          name: string;
          description?: string | null;
          join_code: string;
          cefr_level?: string;
          is_active?: boolean;
          created_at?: string;
        };
        Update: {
          tutor_id?: string;
          name?: string;
          description?: string | null;
          join_code?: string;
          cefr_level?: string;
          is_active?: boolean;
        };
        Relationships: [
          {
            foreignKeyName: "classes_tutor_id_fkey";
            columns: ["tutor_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      class_members: {
        Row: {
          id: string;
          class_id: string;
          student_id: string;
          joined_at: string;
        };
        Insert: {
          id?: string;
          class_id: string;
          student_id: string;
          joined_at?: string;
        };
        Update: {
          class_id?: string;
          student_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "class_members_class_id_fkey";
            columns: ["class_id"];
            isOneToOne: false;
            referencedRelation: "classes";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "class_members_student_id_fkey";
            columns: ["student_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      quizzes: {
        Row: {
          id: string;
          creator_id: string;
          title: string;
          type: string;
          cefr_level: string;
          vocabulary_terms: Record<string, unknown>[];
          generated_content: Record<string, unknown>;
          config: Record<string, unknown> | null;
          is_public: boolean;
          created_at: string;
          deleted_at: string | null;
        };
        Insert: {
          id?: string;
          creator_id: string;
          title: string;
          type: string;
          cefr_level: string;
          vocabulary_terms: Record<string, unknown>[];
          generated_content: Record<string, unknown>;
          config?: Record<string, unknown> | null;
          is_public?: boolean;
          created_at?: string;
          deleted_at?: string | null;
        };
        Update: {
          title?: string;
          type?: string;
          cefr_level?: string;
          vocabulary_terms?: Record<string, unknown>[];
          generated_content?: Record<string, unknown>;
          config?: Record<string, unknown> | null;
          is_public?: boolean;
          deleted_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "quizzes_creator_id_fkey";
            columns: ["creator_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      quiz_attempts: {
        Row: {
          id: string;
          quiz_id: string;
          student_id: string;
          answers: Record<string, unknown>;
          score: number | null;
          max_score: number | null;
          time_spent_seconds: number;
          completed_at: string;
          quiz_snapshot: Record<string, unknown> | null;
        };
        Insert: {
          id?: string;
          quiz_id: string;
          student_id: string;
          answers: Record<string, unknown>;
          score?: number | null;
          max_score?: number | null;
          time_spent_seconds?: number;
          completed_at?: string;
          quiz_snapshot?: Record<string, unknown> | null;
        };
        Update: {
          answers?: Record<string, unknown>;
          score?: number | null;
          max_score?: number | null;
          time_spent_seconds?: number;
          quiz_snapshot?: Record<string, unknown> | null;
        };
        Relationships: [
          {
            foreignKeyName: "quiz_attempts_quiz_id_fkey";
            columns: ["quiz_id"];
            isOneToOne: false;
            referencedRelation: "quizzes";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "quiz_attempts_student_id_fkey";
            columns: ["student_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      assignments: {
        Row: {
          id: string;
          class_id: string;
          tutor_id: string;
          quiz_id: string;
          title: string;
          instructions: string | null;
          due_date: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          class_id: string;
          tutor_id: string;
          quiz_id: string;
          title: string;
          instructions?: string | null;
          due_date?: string | null;
          created_at?: string;
        };
        Update: {
          class_id?: string;
          quiz_id?: string;
          title?: string;
          instructions?: string | null;
          due_date?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "assignments_class_id_fkey";
            columns: ["class_id"];
            isOneToOne: false;
            referencedRelation: "classes";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "assignments_tutor_id_fkey";
            columns: ["tutor_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "assignments_quiz_id_fkey";
            columns: ["quiz_id"];
            isOneToOne: false;
            referencedRelation: "quizzes";
            referencedColumns: ["id"];
          },
        ];
      };
      feedback: {
        Row: {
          id: string;
          attempt_id: string;
          tutor_id: string;
          content: string;
          rating: number | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          attempt_id: string;
          tutor_id: string;
          content: string;
          rating?: number | null;
          created_at?: string;
        };
        Update: {
          content?: string;
          rating?: number | null;
        };
        Relationships: [
          {
            foreignKeyName: "feedback_attempt_id_fkey";
            columns: ["attempt_id"];
            isOneToOne: false;
            referencedRelation: "quiz_attempts";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "feedback_tutor_id_fkey";
            columns: ["tutor_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      ai_usage_events: {
        Row: {
          id: string;
          user_id: string;
          feature: string;
          request_type: string;
          provider: string;
          model: string;
          prompt_tokens: number;
          response_tokens: number;
          audio_output_tokens: number;
          total_tokens: number;
          is_estimated: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          feature: string;
          request_type: string;
          provider?: string;
          model: string;
          prompt_tokens?: number;
          response_tokens?: number;
          audio_output_tokens?: number;
          total_tokens?: number;
          is_estimated?: boolean;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          feature?: string;
          request_type?: string;
          provider?: string;
          model?: string;
          prompt_tokens?: number;
          response_tokens?: number;
          audio_output_tokens?: number;
          total_tokens?: number;
          is_estimated?: boolean;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "ai_usage_events_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      grammar_topic_prompt_overrides: {
        Row: {
          topic_key: string;
          display_name: string | null;
          learning_language: string | null;
          cefr_level: string | null;
          rule_text: string | null;
          guidance_text: string | null;
          evaluation_instructions: string | null;
          is_custom: boolean;
          is_archived: boolean;
          updated_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          topic_key: string;
          display_name?: string | null;
          learning_language?: string | null;
          cefr_level?: string | null;
          rule_text?: string | null;
          guidance_text?: string | null;
          evaluation_instructions?: string | null;
          is_custom?: boolean;
          is_archived?: boolean;
          updated_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          topic_key?: string;
          display_name?: string | null;
          learning_language?: string | null;
          cefr_level?: string | null;
          rule_text?: string | null;
          guidance_text?: string | null;
          evaluation_instructions?: string | null;
          is_custom?: boolean;
          is_archived?: boolean;
          updated_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "grammar_topic_prompt_overrides_updated_by_fkey";
            columns: ["updated_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      grammar_topic_library_contents: {
        Row: {
          topic_key: string;
          draft_content: Json | null;
          published_content: Json | null;
          created_by: string | null;
          last_draft_saved_by: string | null;
          last_published_by: string | null;
          created_at: string;
          updated_at: string;
          published_at: string | null;
        };
        Insert: {
          topic_key: string;
          draft_content?: Json | null;
          published_content?: Json | null;
          created_by?: string | null;
          last_draft_saved_by?: string | null;
          last_published_by?: string | null;
          created_at?: string;
          updated_at?: string;
          published_at?: string | null;
        };
        Update: {
          topic_key?: string;
          draft_content?: Json | null;
          published_content?: Json | null;
          created_by?: string | null;
          last_draft_saved_by?: string | null;
          last_published_by?: string | null;
          created_at?: string;
          updated_at?: string;
          published_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "grammar_topic_library_contents_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "grammar_topic_library_contents_last_draft_saved_by_fkey";
            columns: ["last_draft_saved_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "grammar_topic_library_contents_last_published_by_fkey";
            columns: ["last_published_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      word_banks: {
        Row: {
          id: string;
          user_id: string;
          name: string;
          terms: Record<string, unknown>[];
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          name: string;
          terms: Record<string, unknown>[];
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          name?: string;
          terms?: Record<string, unknown>[];
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "word_banks_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      tutor_students: {
        Row: {
          id: string;
          tutor_id: string;
          student_id: string;
          connect_code: string | null;
          status: string;
          lesson_price_cents: number;
          plan_title: string | null;
          goal_summary: string | null;
          objectives: Json;
          grammar_topic_keys: Json;
          report_language: string;
          monthly_quiz_target: number | null;
          monthly_sentence_translation_target: number | null;
          monthly_gap_fill_target: number | null;
          monthly_completed_lessons_target: number | null;
          monthly_new_mastery_words_target: number | null;
          monthly_average_score_target: number | null;
          miro_board_url: string | null;
          archived_at: string | null;
          created_at: string;
          connected_at: string | null;
          updated_at: string;
        };
        Insert: {
          id?: string;
          tutor_id: string;
          student_id?: string;
          connect_code?: string | null;
          status?: string;
          lesson_price_cents?: number;
          plan_title?: string | null;
          goal_summary?: string | null;
          objectives?: Json;
          grammar_topic_keys?: Json;
          report_language?: string;
          monthly_quiz_target?: number | null;
          monthly_sentence_translation_target?: number | null;
          monthly_gap_fill_target?: number | null;
          monthly_completed_lessons_target?: number | null;
          monthly_new_mastery_words_target?: number | null;
          monthly_average_score_target?: number | null;
          miro_board_url?: string | null;
          archived_at?: string | null;
          created_at?: string;
          connected_at?: string | null;
          updated_at?: string;
        };
        Update: {
          status?: string;
          student_id?: string;
          connected_at?: string | null;
          connect_code?: string | null;
          lesson_price_cents?: number;
          plan_title?: string | null;
          goal_summary?: string | null;
          objectives?: Json;
          grammar_topic_keys?: Json;
          report_language?: string;
          monthly_quiz_target?: number | null;
          monthly_sentence_translation_target?: number | null;
          monthly_gap_fill_target?: number | null;
          monthly_completed_lessons_target?: number | null;
          monthly_new_mastery_words_target?: number | null;
          monthly_average_score_target?: number | null;
          miro_board_url?: string | null;
          archived_at?: string | null;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "tutor_students_tutor_id_fkey";
            columns: ["tutor_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "tutor_students_student_id_fkey";
            columns: ["student_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      tutor_student_monthly_plans: {
        Row: {
          id: string;
          connection_id: string;
          tutor_id: string;
          student_id: string;
          plan_month: string;
          plan_title: string | null;
          goal_summary: string | null;
          objectives: Json;
          grammar_topic_keys: Json;
          report_language: string;
          monthly_sentence_translation_target: number | null;
          monthly_gap_fill_target: number | null;
          monthly_completed_lessons_target: number | null;
          monthly_words_added_target: number | null;
          monthly_mastered_words_target: number | null;
          monthly_student_speaking_share_target: number | null;
          monthly_average_score_target: number | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          connection_id: string;
          tutor_id: string;
          student_id: string;
          plan_month: string;
          plan_title?: string | null;
          goal_summary?: string | null;
          objectives?: Json;
          grammar_topic_keys?: Json;
          report_language?: string;
          monthly_sentence_translation_target?: number | null;
          monthly_gap_fill_target?: number | null;
          monthly_completed_lessons_target?: number | null;
          monthly_words_added_target?: number | null;
          monthly_mastered_words_target?: number | null;
          monthly_student_speaking_share_target?: number | null;
          monthly_average_score_target?: number | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          connection_id?: string;
          tutor_id?: string;
          student_id?: string;
          plan_month?: string;
          plan_title?: string | null;
          goal_summary?: string | null;
          objectives?: Json;
          grammar_topic_keys?: Json;
          report_language?: string;
          monthly_sentence_translation_target?: number | null;
          monthly_gap_fill_target?: number | null;
          monthly_completed_lessons_target?: number | null;
          monthly_words_added_target?: number | null;
          monthly_mastered_words_target?: number | null;
          monthly_student_speaking_share_target?: number | null;
          monthly_average_score_target?: number | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "tutor_student_monthly_plans_connection_id_fkey";
            columns: ["connection_id"];
            isOneToOne: false;
            referencedRelation: "tutor_students";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "tutor_student_monthly_plans_student_id_fkey";
            columns: ["student_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "tutor_student_monthly_plans_tutor_id_fkey";
            columns: ["tutor_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      tutor_student_monthly_reports: {
        Row: {
          id: string;
          tutor_id: string;
          student_id: string;
          generated_by: string | null;
          report_month: string;
          period_start: string;
          period_end: string;
          generation_source: string;
          status: string;
          title: string;
          ai_draft: string | null;
          published_content: string | null;
          tutor_addendum: string | null;
          review_rating: number | null;
          plan_snapshot: Json;
          metrics_snapshot: Json;
          generation_error: string | null;
          created_at: string;
          updated_at: string;
          generated_at: string;
          published_at: string | null;
        };
        Insert: {
          id?: string;
          tutor_id: string;
          student_id: string;
          generated_by?: string | null;
          report_month: string;
          period_start: string;
          period_end: string;
          generation_source: string;
          status: string;
          title: string;
          ai_draft?: string | null;
          published_content?: string | null;
          tutor_addendum?: string | null;
          review_rating?: number | null;
          plan_snapshot?: Json;
          metrics_snapshot?: Json;
          generation_error?: string | null;
          created_at?: string;
          updated_at?: string;
          generated_at?: string;
          published_at?: string | null;
        };
        Update: {
          tutor_id?: string;
          student_id?: string;
          generated_by?: string | null;
          report_month?: string;
          period_start?: string;
          period_end?: string;
          generation_source?: string;
          status?: string;
          title?: string;
          ai_draft?: string | null;
          published_content?: string | null;
          tutor_addendum?: string | null;
          review_rating?: number | null;
          plan_snapshot?: Json;
          metrics_snapshot?: Json;
          generation_error?: string | null;
          created_at?: string;
          updated_at?: string;
          generated_at?: string;
          published_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "tutor_student_monthly_reports_generated_by_fkey";
            columns: ["generated_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "tutor_student_monthly_reports_student_id_fkey";
            columns: ["student_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "tutor_student_monthly_reports_tutor_id_fkey";
            columns: ["tutor_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      tutor_student_progress_overrides: {
        Row: {
          id: string;
          tutor_id: string;
          student_id: string;
          axis_overrides: Json;
          insights_override: Json | null;
          monthly_target_overrides: Json | null;
          time_adjustment_hours: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          tutor_id: string;
          student_id: string;
          axis_overrides?: Json;
          insights_override?: Json | null;
          monthly_target_overrides?: Json | null;
          time_adjustment_hours?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          tutor_id?: string;
          student_id?: string;
          axis_overrides?: Json;
          insights_override?: Json | null;
          monthly_target_overrides?: Json | null;
          time_adjustment_hours?: number;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "tutor_student_progress_overrides_student_id_fkey";
            columns: ["student_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "tutor_student_progress_overrides_tutor_id_fkey";
            columns: ["tutor_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      word_mastery: {
        Row: {
          id: string;
          student_id: string;
          term: string;
          definition: string;
          mastery_level: number;
          correct_count: number;
          incorrect_count: number;
          translation_correct_count: number;
          streak: number;
          last_practiced: string;
          next_review: string;
          source_lesson_id: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          student_id: string;
          term: string;
          definition?: string;
          mastery_level?: number;
          correct_count?: number;
          incorrect_count?: number;
          translation_correct_count?: number;
          streak?: number;
          last_practiced?: string;
          next_review?: string;
          source_lesson_id?: string | null;
          created_at?: string;
        };
        Update: {
          student_id?: string;
          term?: string;
          definition?: string;
          mastery_level?: number;
          correct_count?: number;
          incorrect_count?: number;
          translation_correct_count?: number;
          streak?: number;
          last_practiced?: string;
          next_review?: string;
          source_lesson_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "word_mastery_student_id_fkey";
            columns: ["student_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      lesson_topics: {
        Row: {
          id: string;
          title: string;
          sort_order: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          title: string;
          sort_order?: number;
          created_at?: string;
        };
        Update: {
          id?: string;
          title?: string;
          sort_order?: number;
          created_at?: string;
        };
        Relationships: [];
      };
      tutor_student_lesson_topics: {
        Row: {
          tutor_id: string;
          student_id: string;
          topic_id: string;
          covered_at: string;
        };
        Insert: {
          tutor_id: string;
          student_id: string;
          topic_id: string;
          covered_at?: string;
        };
        Update: {
          tutor_id?: string;
          student_id?: string;
          topic_id?: string;
          covered_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "tutor_student_lesson_topics_student_id_fkey";
            columns: ["student_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "tutor_student_lesson_topics_topic_id_fkey";
            columns: ["topic_id"];
            isOneToOne: false;
            referencedRelation: "lesson_topics";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "tutor_student_lesson_topics_tutor_id_fkey";
            columns: ["tutor_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      reference_dictionary_entries: {
        Row: {
          id: string;
          language_pair: string;
          headword: string;
          normalized_headword: string;
          item_type: "word" | "phrase";
          part_of_speech: string | null;
          ipa_us: string | null;
          ipa_uk: string | null;
          short_uk_translation: string | null;
          senses: Json;
          source_dict: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          language_pair?: string;
          headword: string;
          normalized_headword: string;
          item_type?: "word" | "phrase";
          part_of_speech?: string | null;
          ipa_us?: string | null;
          ipa_uk?: string | null;
          short_uk_translation?: string | null;
          senses?: Json;
          source_dict?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          language_pair?: string;
          headword?: string;
          normalized_headword?: string;
          item_type?: "word" | "phrase";
          part_of_speech?: string | null;
          ipa_us?: string | null;
          ipa_uk?: string | null;
          short_uk_translation?: string | null;
          senses?: Json;
          source_dict?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      lesson_meet_transcripts: {
        Row: {
          id: string;
          lesson_id: string;
          tutor_id: string;
          student_id: string | null;
          source_type: "google_drive" | "manual_paste" | "file_upload";
          google_drive_file_id: string | null;
          google_drive_file_name: string | null;
          google_drive_web_view_link: string | null;
          raw_text: string;
          parsed_segments: Json;
          analysis_status:
            | "pending"
            | "analyzed"
            | "learning_approved"
            | "failed";
          analysis_error: string | null;
          lesson_summary_uk: string | null;
          auto_applied_active: Json;
          auto_applied_passive: Json;
          learning_candidates: Json;
          active_applied_count: number;
          passive_applied_count: number;
          learning_approved_count: number;
          analyzed_at: string | null;
          learning_reviewed_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          lesson_id: string;
          tutor_id: string;
          student_id?: string | null;
          source_type?: "google_drive" | "manual_paste" | "file_upload";
          google_drive_file_id?: string | null;
          google_drive_file_name?: string | null;
          google_drive_web_view_link?: string | null;
          raw_text: string;
          parsed_segments?: Json;
          analysis_status?:
            | "pending"
            | "analyzed"
            | "learning_approved"
            | "failed";
          analysis_error?: string | null;
          lesson_summary_uk?: string | null;
          auto_applied_active?: Json;
          auto_applied_passive?: Json;
          learning_candidates?: Json;
          active_applied_count?: number;
          passive_applied_count?: number;
          learning_approved_count?: number;
          analyzed_at?: string | null;
          learning_reviewed_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          lesson_id?: string;
          tutor_id?: string;
          student_id?: string | null;
          source_type?: "google_drive" | "manual_paste" | "file_upload";
          google_drive_file_id?: string | null;
          google_drive_file_name?: string | null;
          google_drive_web_view_link?: string | null;
          raw_text?: string;
          parsed_segments?: Json;
          analysis_status?:
            | "pending"
            | "analyzed"
            | "learning_approved"
            | "failed";
          analysis_error?: string | null;
          lesson_summary_uk?: string | null;
          auto_applied_active?: Json;
          auto_applied_passive?: Json;
          learning_candidates?: Json;
          active_applied_count?: number;
          passive_applied_count?: number;
          learning_approved_count?: number;
          analyzed_at?: string | null;
          learning_reviewed_at?: string | null;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "lesson_meet_transcripts_lesson_id_fkey";
            columns: ["lesson_id"];
            isOneToOne: true;
            referencedRelation: "tutor_student_lessons";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "lesson_meet_transcripts_student_id_fkey";
            columns: ["student_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "lesson_meet_transcripts_tutor_id_fkey";
            columns: ["tutor_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      lesson_catalog: {
        Row: {
          id: string;
          title: string;
          cefr_level: string;
          category: "grammar" | "vocab_anytime" | "vocab_seasonal" | "unavailable";
          grammar_focus: string | null;
          season_months: number[] | null;
          target_vocab: Json;
          legacy_keys: string[];
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          title: string;
          cefr_level: string;
          category: "grammar" | "vocab_anytime" | "vocab_seasonal" | "unavailable";
          grammar_focus?: string | null;
          season_months?: number[] | null;
          target_vocab?: Json;
          legacy_keys?: string[];
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          title?: string;
          cefr_level?: string;
          category?: "grammar" | "vocab_anytime" | "vocab_seasonal" | "unavailable";
          grammar_focus?: string | null;
          season_months?: number[] | null;
          target_vocab?: Json;
          legacy_keys?: string[];
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      student_roadmap_profiles: {
        Row: {
          student_id: string;
          current_cefr_level: string;
          interests: string[];
          recurring_weak_spots: string[];
          teacher_notes: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          student_id: string;
          current_cefr_level?: string;
          interests?: string[];
          recurring_weak_spots?: string[];
          teacher_notes?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          student_id?: string;
          current_cefr_level?: string;
          interests?: string[];
          recurring_weak_spots?: string[];
          teacher_notes?: string;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "student_roadmap_profiles_student_id_fkey";
            columns: ["student_id"];
            isOneToOne: true;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      student_lesson_logs: {
        Row: {
          id: string;
          student_id: string;
          lesson_id: string | null;
          custom_title: string | null;
          status: "planned" | "completed" | "skipped";
          completed_at: string | null;
          summary_bullets: Json;
          key_corrections: Json;
          loose_ends: string[];
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          student_id: string;
          lesson_id?: string | null;
          custom_title?: string | null;
          status: "planned" | "completed" | "skipped";
          completed_at?: string | null;
          summary_bullets?: Json;
          key_corrections?: Json;
          loose_ends?: string[];
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          student_id?: string;
          lesson_id?: string | null;
          custom_title?: string | null;
          status?: "planned" | "completed" | "skipped";
          completed_at?: string | null;
          summary_bullets?: Json;
          key_corrections?: Json;
          loose_ends?: string[];
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "student_lesson_logs_student_id_fkey";
            columns: ["student_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "student_lesson_logs_lesson_id_fkey";
            columns: ["lesson_id"];
            isOneToOne: false;
            referencedRelation: "lesson_catalog";
            referencedColumns: ["id"];
          },
        ];
      };
      lesson_recommendation_batches: {
        Row: {
          id: string;
          student_id: string;
          source_lesson_log_id: string | null;
          options: Json;
          student_selected_lesson_id: string | null;
          tutor_confirmed_lesson_id: string | null;
          status: "pending_vote" | "student_voted" | "confirmed" | "dismissed";
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          student_id: string;
          source_lesson_log_id?: string | null;
          options?: Json;
          student_selected_lesson_id?: string | null;
          tutor_confirmed_lesson_id?: string | null;
          status?: "pending_vote" | "student_voted" | "confirmed" | "dismissed";
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          student_id?: string;
          source_lesson_log_id?: string | null;
          options?: Json;
          student_selected_lesson_id?: string | null;
          tutor_confirmed_lesson_id?: string | null;
          status?: "pending_vote" | "student_voted" | "confirmed" | "dismissed";
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "lesson_recommendation_batches_student_id_fkey";
            columns: ["student_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "lesson_recommendation_batches_source_lesson_log_id_fkey";
            columns: ["source_lesson_log_id"];
            isOneToOne: false;
            referencedRelation: "student_lesson_logs";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "lesson_recommendation_batches_student_selected_lesson_id_fkey";
            columns: ["student_selected_lesson_id"];
            isOneToOne: false;
            referencedRelation: "lesson_catalog";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "lesson_recommendation_batches_tutor_confirmed_lesson_id_fkey";
            columns: ["tutor_confirmed_lesson_id"];
            isOneToOne: false;
            referencedRelation: "lesson_catalog";
            referencedColumns: ["id"];
          },
        ];
      };
      student_vocab_practice_progress: {
        Row: {
          id: string;
          student_id: string;
          lesson_id: string;
          mastered_words: string[];
          last_practiced_at: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          student_id: string;
          lesson_id: string;
          mastered_words?: string[];
          last_practiced_at?: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          student_id?: string;
          lesson_id?: string;
          mastered_words?: string[];
          last_practiced_at?: string;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "student_vocab_practice_progress_student_id_fkey";
            columns: ["student_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "student_vocab_practice_progress_lesson_id_fkey";
            columns: ["lesson_id"];
            isOneToOne: false;
            referencedRelation: "lesson_catalog";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      log_ai_usage_event: {
        Args: {
          p_user_id: string;
          p_feature: string;
          p_request_type: string;
          p_provider: string;
          p_model: string;
          p_prompt_tokens: number;
          p_response_tokens: number;
          p_audio_output_tokens: number;
          p_total_tokens: number;
          p_is_estimated: boolean;
        };
        Returns: string;
      };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
}

export type Profile = Database["public"]["Tables"]["profiles"]["Row"];
export type Class = Database["public"]["Tables"]["classes"]["Row"];
export type ClassMember = Database["public"]["Tables"]["class_members"]["Row"];
export type Quiz = Database["public"]["Tables"]["quizzes"]["Row"];
export type QuizAttempt = Database["public"]["Tables"]["quiz_attempts"]["Row"];
export type Assignment = Database["public"]["Tables"]["assignments"]["Row"];
export type Feedback = Database["public"]["Tables"]["feedback"]["Row"];
export type GrammarArticleEditorPermission =
  Database["public"]["Tables"]["grammar_article_editor_permissions"]["Row"];
export type DictionaryEditorPermission =
  Database["public"]["Tables"]["passive_vocabulary_dictionary_editor_permissions"]["Row"];
export type GrammarTopicPromptOverride =
  Database["public"]["Tables"]["grammar_topic_prompt_overrides"]["Row"];
export type GrammarTopicLibraryContent =
  Database["public"]["Tables"]["grammar_topic_library_contents"]["Row"];
export type WordBank = Database["public"]["Tables"]["word_banks"]["Row"];
export type TutorStudent =
  Database["public"]["Tables"]["tutor_students"]["Row"];
export type StudentProgressReview =
  Database["public"]["Tables"]["student_progress_reviews"]["Row"];
export type TutorStudentLesson =
  Database["public"]["Tables"]["tutor_student_lessons"]["Row"];
export type TutorStudentClassroom =
  Database["public"]["Tables"]["tutor_student_classrooms"]["Row"];
export type TutorStudentClassroomRecording =
  Database["public"]["Tables"]["tutor_student_classroom_recordings"]["Row"];
export type TutorStudentClassroomSessionSummary =
  Database["public"]["Tables"]["tutor_student_classroom_session_summaries"]["Row"];
export type TutorStudentClassroomTranscript =
  Database["public"]["Tables"]["tutor_student_classroom_transcripts"]["Row"];
export type TutorStudentClassroomTranscriptSegment =
  Database["public"]["Tables"]["tutor_student_classroom_transcript_segments"]["Row"];
export type ActiveVocabularyEvidence =
  Database["public"]["Tables"]["active_vocabulary_evidence"]["Row"];
export type LessonRoomSession =
  Database["public"]["Tables"]["lesson_room_sessions"]["Row"];
export type LessonRoomRecording =
  Database["public"]["Tables"]["lesson_room_recordings"]["Row"];
export type LessonRoomTranscript =
  Database["public"]["Tables"]["lesson_room_transcripts"]["Row"];
export type LessonRoomTranscriptSegment =
  Database["public"]["Tables"]["lesson_room_transcript_segments"]["Row"];
export type TutorStudentBalanceTransaction =
  Database["public"]["Tables"]["tutor_student_balance_transactions"]["Row"];
export type TutorStudentMonthlyReport =
  Database["public"]["Tables"]["tutor_student_monthly_reports"]["Row"];
export type TutorStudentProgressOverride =
  Database["public"]["Tables"]["tutor_student_progress_overrides"]["Row"];
export type PassiveVocabularyEvidence =
  Database["public"]["Tables"]["passive_vocabulary_evidence"]["Row"];
export type StudentVocabularyItem =
  Database["public"]["Tables"]["student_vocabulary_items"]["Row"];
export type WordMastery = Database["public"]["Tables"]["word_mastery"]["Row"];
export type ReferenceDictionaryEntryRow =
  Database["public"]["Tables"]["reference_dictionary_entries"]["Row"];
export type LessonMeetTranscriptRow =
  Database["public"]["Tables"]["lesson_meet_transcripts"]["Row"];
