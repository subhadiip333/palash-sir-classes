export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type UserRole = 'student' | 'teacher' | 'admin'
export type TestStatus = 'draft' | 'published' | 'archived'
export type SubmissionStatus = 'in_progress' | 'submitted' | 'evaluated'
export type MediaProvider = 'youtube_unlisted' | 'r2_storage' | 'external_link'

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string
          email: string
          full_name: string
          avatar_url: string | null
          role: UserRole
          is_active: boolean
          created_at: string
          updated_at: string
        }
        Insert: {
          id: string
          email: string
          full_name: string
          avatar_url?: string | null
          role?: UserRole
          is_active?: boolean
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          email?: string
          full_name?: string
          avatar_url?: string | null
          role?: UserRole
          is_active?: boolean
          created_at?: string
          updated_at?: string
        }
      }
      courses: {
        Row: {
          id: string
          title: string
          description: string | null
          thumbnail_url: string | null
          is_published: boolean
          created_at: string
        }
        Insert: {
          id?: string
          title: string
          description?: string | null
          thumbnail_url?: string | null
          is_published?: boolean
          created_at?: string
        }
        Update: {
          id?: string
          title?: string
          description?: string | null
          thumbnail_url?: string | null
          is_published?: boolean
          created_at?: string
        }
      }
      subjects: {
        Row: {
          id: string
          course_id: string
          name: string
          description: string | null
          created_at: string
        }
        Insert: {
          id?: string
          course_id: string
          name: string
          description?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          course_id?: string
          name?: string
          description?: string | null
          created_at?: string
        }
      }
      batches: {
        Row: {
          id: string
          course_id: string
          name: string
          start_date: string
          end_date: string | null
          is_active: boolean
          created_at: string
        }
        Insert: {
          id?: string
          course_id: string
          name: string
          start_date: string
          end_date?: string | null
          is_active?: boolean
          created_at?: string
        }
        Update: {
          id?: string
          course_id?: string
          name?: string
          start_date?: string
          end_date?: string | null
          is_active?: boolean
          created_at?: string
        }
      }
      batch_enrollments: {
        Row: {
          id: string
          batch_id: string
          student_id: string
          enrolled_at: string
          is_active: boolean
        }
        Insert: {
          id?: string
          batch_id: string
          student_id: string
          enrolled_at?: string
          is_active?: boolean
        }
        Update: {
          id?: string
          batch_id?: string
          student_id?: string
          enrolled_at?: string
          is_active?: boolean
        }
      }
      live_classes: {
        Row: {
          id: string
          batch_id: string
          subject_id: string
          teacher_id: string
          title: string
          room_id: string
          scheduled_start: string
          scheduled_end: string
          is_live: boolean
          is_ended: boolean
          created_at: string
        }
        Insert: {
          id?: string
          batch_id: string
          subject_id: string
          teacher_id: string
          title: string
          room_id: string
          scheduled_start: string
          scheduled_end: string
          is_live?: boolean
          is_ended?: boolean
          created_at?: string
        }
        Update: {
          id?: string
          batch_id?: string
          subject_id?: string
          teacher_id?: string
          title?: string
          room_id?: string
          scheduled_start?: string
          scheduled_end?: string
          is_live?: boolean
          is_ended?: boolean
          created_at?: string
        }
      }
      recordings: {
        Row: {
          id: string
          batch_id: string
          subject_id: string
          live_class_id: string | null
          title: string
          description: string | null
          playback_url: string
          provider: MediaProvider
          duration_seconds: number | null
          created_at: string
        }
        Insert: {
          id?: string
          batch_id: string
          subject_id: string
          live_class_id?: string | null
          title: string
          description?: string | null
          playback_url: string
          provider?: MediaProvider
          duration_seconds?: number | null
          created_at?: string
        }
        Update: {
          id?: string
          batch_id?: string
          subject_id?: string
          live_class_id?: string | null
          title?: string
          description?: string | null
          playback_url?: string
          provider?: MediaProvider
          duration_seconds?: number | null
          created_at?: string
        }
      }
      notes: {
        Row: {
          id: string
          batch_id: string
          subject_id: string
          uploaded_by: string
          title: string
          file_r2_key: string
          file_size_bytes: number
          download_count: number
          created_at: string
        }
        Insert: {
          id?: string
          batch_id: string
          subject_id: string
          uploaded_by: string
          title: string
          file_r2_key: string
          file_size_bytes: number
          download_count?: number
          created_at?: string
        }
        Update: {
          id?: string
          batch_id?: string
          subject_id?: string
          uploaded_by?: string
          title?: string
          file_r2_key?: string
          file_size_bytes?: number
          download_count?: number
          created_at?: string
        }
      }
      mock_tests: {
        Row: {
          id: string
          batch_id: string
          title: string
          description: string | null
          duration_minutes: number
          total_marks: number
          passing_marks: number
          starts_at: string
          ends_at: string
          status: TestStatus
          created_at: string
        }
        Insert: {
          id?: string
          batch_id: string
          title: string
          description?: string | null
          duration_minutes: number
          total_marks?: number
          passing_marks?: number
          starts_at: string
          ends_at: string
          status?: TestStatus
          created_at?: string
        }
        Update: {
          id?: string
          batch_id?: string
          title?: string
          description?: string | null
          duration_minutes?: number
          total_marks?: number
          passing_marks?: number
          starts_at?: string
          ends_at?: string
          status?: TestStatus
          created_at?: string
        }
      }
      questions: {
        Row: {
          id: string
          test_id: string
          question_order: number
          question_text: string
          image_url: string | null
          marks: number
          negative_marks: number
          created_at: string
        }
        Insert: {
          id?: string
          test_id: string
          question_order: number
          question_text: string
          image_url?: string | null
          marks?: number
          negative_marks?: number
          created_at?: string
        }
        Update: {
          id?: string
          test_id?: string
          question_order?: number
          question_text?: string
          image_url?: string | null
          marks?: number
          negative_marks?: number
          created_at?: string
        }
      }
      question_options: {
        Row: {
          id: string
          question_id: string
          option_key: string
          option_text: string
          is_correct: boolean
        }
        Insert: {
          id?: string
          question_id: string
          option_key: string
          option_text: string
          is_correct?: boolean
        }
        Update: {
          id?: string
          question_id?: string
          option_key?: string
          option_text?: string
          is_correct?: boolean
        }
      }
      account_deletion_requests: {
        Row: {
          id: string
          user_id: string | null
          email: string
          status: string
          requested_at: string
          completed_at: string | null
        }
        Insert: {
          id?: string
          user_id?: string | null
          email: string
          status?: string
          requested_at?: string
          completed_at?: string | null
        }
        Update: {
          id?: string
          user_id?: string | null
          email?: string
          status?: string
          requested_at?: string
          completed_at?: string | null
        }
      }
    }
  }
}
