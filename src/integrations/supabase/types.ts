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
    PostgrestVersion: "14.1"
  }
  public: {
    Tables: {
      blog_post_comments: {
        Row: {
          content_html: string
          created_at: string
          id: string
          is_deleted: boolean
          parent_id: string | null
          post_id: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          content_html: string
          created_at?: string
          id?: string
          is_deleted?: boolean
          parent_id?: string | null
          post_id: string
          updated_at?: string
          user_id: string
        }
        Update: {
          content_html?: string
          created_at?: string
          id?: string
          is_deleted?: boolean
          parent_id?: string | null
          post_id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "blog_post_comments_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "blog_post_comments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "blog_post_comments_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "blog_posts"
            referencedColumns: ["id"]
          },
        ]
      }
      blog_posts: {
        Row: {
          content: string
          cover_image_url: string | null
          created_at: string
          created_by: string | null
          excerpt: string | null
          id: string
          published_at: string | null
          slug: string
          status: string
          title: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          content?: string
          cover_image_url?: string | null
          created_at?: string
          created_by?: string | null
          excerpt?: string | null
          id?: string
          published_at?: string | null
          slug: string
          status?: string
          title: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          content?: string
          cover_image_url?: string | null
          created_at?: string
          created_by?: string | null
          excerpt?: string | null
          id?: string
          published_at?: string | null
          slug?: string
          status?: string
          title?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      challenge_notifications: {
        Row: {
          actor_id: string
          actor_name: string | null
          created_at: string
          id: string
          is_read: boolean
          message: string
          room_id: string
          type: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          actor_id: string
          actor_name?: string | null
          created_at?: string
          id?: string
          is_read?: boolean
          message: string
          room_id: string
          type: string
          user_id: string
        }
        Update: {
          actor_id?: string
          actor_name?: string | null
          created_at?: string
          id?: string
          is_read?: boolean
          message?: string
          room_id?: string
          type?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "challenge_notifications_room_id_fkey"
            columns: ["room_id"]
            isOneToOne: false
            referencedRelation: "challenge_rooms"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "challenge_notifications_room_id_fkey"
            columns: ["room_id"]
            isOneToOne: false
            referencedRelation: "challenge_rooms_public"
            referencedColumns: ["id"]
          },
        ]
      }
      challenge_room_members: {
        Row: {
          id: string
          joined_at: string
          room_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          joined_at?: string
          room_id: string
          user_id: string
        }
        Update: {
          id?: string
          joined_at?: string
          room_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "challenge_room_members_room_id_fkey"
            columns: ["room_id"]
            isOneToOne: false
            referencedRelation: "challenge_rooms"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "challenge_room_members_room_id_fkey"
            columns: ["room_id"]
            isOneToOne: false
            referencedRelation: "challenge_rooms_public"
            referencedColumns: ["id"]
          },
        ]
      }
      challenge_rooms: {
        Row: {
          challenge_id: string
          created_at: string
          description: string | null
          id: string
          invite_code: string | null
          is_public: boolean
          max_members: number | null
          name: string
          owner_id: string
          started_at: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          challenge_id: string
          created_at?: string
          description?: string | null
          id?: string
          invite_code?: string | null
          is_public?: boolean
          max_members?: number | null
          name: string
          owner_id: string
          started_at?: string
          updated_at?: string
        }
        Update: {
          challenge_id?: string
          created_at?: string
          description?: string | null
          id?: string
          invite_code?: string | null
          is_public?: boolean
          max_members?: number | null
          name?: string
          owner_id?: string
          started_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      challenge_template_tasks: {
        Row: {
          created_at: string
          day_number: number
          id: string
          task_text: string
          template_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          day_number: number
          id?: string
          task_text: string
          template_id: string
        }
        Update: {
          created_at?: string
          day_number?: number
          id?: string
          task_text?: string
          template_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "challenge_template_tasks_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "challenge_templates"
            referencedColumns: ["id"]
          },
        ]
      }
      challenge_templates: {
        Row: {
          created_at: string
          created_by: string | null
          description: string | null
          duration_days: number
          icon: string | null
          id: string
          is_active: boolean
          name: string
          slug: string
          status: string
          theme: string | null
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          description?: string | null
          duration_days: number
          icon?: string | null
          id?: string
          is_active?: boolean
          name: string
          slug: string
          status?: string
          theme?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          created_at?: string
          created_by?: string | null
          description?: string | null
          duration_days?: number
          icon?: string | null
          id?: string
          is_active?: boolean
          name?: string
          slug?: string
          status?: string
          theme?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      feature_flags: {
        Row: {
          created_at: string
          enabled: boolean
          key: string
          payload: NonNullable<Json>
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          enabled?: boolean
          key: string
          payload?: NonNullable<Json>
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          created_at?: string
          enabled?: boolean
          key?: string
          payload?: NonNullable<Json>
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      gratitude_entries: {
        Row: {
          audio_url: string | null
          categories: string[] | null
          content: string
          created_at: string
          date: string
          id: string
          is_answered: boolean | null
          is_prayer_request: boolean | null
          photo_url: string | null
          scripture_reference: Json | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          audio_url?: string | null
          categories?: string[] | null
          content: string
          created_at?: string
          date?: string
          id?: string
          is_answered?: boolean | null
          is_prayer_request?: boolean | null
          photo_url?: string | null
          scripture_reference?: Json | null
          updated_at?: string
          user_id: string
        }
        Update: {
          audio_url?: string | null
          categories?: string[] | null
          content?: string
          created_at?: string
          date?: string
          id?: string
          is_answered?: boolean | null
          is_prayer_request?: boolean | null
          photo_url?: string | null
          scripture_reference?: Json | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      gratitude_letters: {
        Row: {
          content: string
          created_at: string
          forwarded_from_id: string | null
          id: string
          is_forwarded: boolean
          is_read: boolean
          is_sent: boolean
          parent_id: string | null
          recipient_email: string | null
          recipient_name: string
          recipient_user_id: string | null
          sender_name: string | null
          sent_at: string | null
          subject: string | null
          thread_id: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          content: string
          created_at?: string
          forwarded_from_id?: string | null
          id?: string
          is_forwarded?: boolean
          is_read?: boolean
          is_sent?: boolean
          parent_id?: string | null
          recipient_email?: string | null
          recipient_name: string
          recipient_user_id?: string | null
          sender_name?: string | null
          sent_at?: string | null
          subject?: string | null
          thread_id: string
          updated_at?: string
          user_id: string
        }
        Update: {
          content?: string
          created_at?: string
          forwarded_from_id?: string | null
          id?: string
          is_forwarded?: boolean
          is_read?: boolean
          is_sent?: boolean
          parent_id?: string | null
          recipient_email?: string | null
          recipient_name?: string
          recipient_user_id?: string | null
          sender_name?: string | null
          sent_at?: string | null
          subject?: string | null
          thread_id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "gratitude_letters_forwarded_from_id_fkey"
            columns: ["forwarded_from_id"]
            isOneToOne: false
            referencedRelation: "gratitude_letters"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "gratitude_letters_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "gratitude_letters"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "gratitude_letters_recipient_user_id_fkey"
            columns: ["recipient_user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      group_join_requests: {
        Row: {
          created_at: string
          group_id: string
          id: string
          note: string | null
          requested_via: string
          requester_user_id: string
          review_reason: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          group_id: string
          id?: string
          note?: string | null
          requested_via?: string
          requester_user_id: string
          review_reason?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          group_id?: string
          id?: string
          note?: string | null
          requested_via?: string
          requester_user_id?: string
          review_reason?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "group_join_requests_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "groups"
            referencedColumns: ["id"]
          },
        ]
      }
      group_members: {
        Row: {
          can_approve_members: boolean
          group_id: string
          id: string
          joined_at: string
          role: string
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          can_approve_members?: boolean
          group_id: string
          id?: string
          joined_at?: string
          role?: string
          status?: string
          user_id: string
        }
        Update: {
          can_approve_members?: boolean
          group_id?: string
          id?: string
          joined_at?: string
          role?: string
          status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "group_members_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "groups"
            referencedColumns: ["id"]
          },
        ]
      }
      groups: {
        Row: {
          created_at: string
          description: string | null
          group_invite_token: string
          group_metadata: NonNullable<Json>
          id: string
          invite_code: string | null
          name: string
          owner_id: string
          settings: NonNullable<Json>
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          group_invite_token?: string
          group_metadata?: NonNullable<Json>
          id?: string
          invite_code?: string | null
          name: string
          owner_id: string
          settings?: NonNullable<Json>
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          group_invite_token?: string
          group_metadata?: NonNullable<Json>
          id?: string
          invite_code?: string | null
          name?: string
          owner_id?: string
          settings?: NonNullable<Json>
          updated_at?: string
        }
        Relationships: []
      }
      mobile_install_events: {
        Row: {
          created_at: string
          detail: Json | null
          device_os: string
          event_type: string
          id: string
          install_context: string | null
          platform: string
          session_id: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          detail?: Json | null
          device_os: string
          event_type: string
          id?: string
          install_context?: string | null
          platform?: string
          session_id: string
          user_id?: string | null
        }
        Update: {
          created_at?: string
          detail?: Json | null
          device_os?: string
          event_type?: string
          id?: string
          install_context?: string | null
          platform?: string
          session_id?: string
          user_id?: string | null
        }
        Relationships: []
      }
      notification_reads: {
        Row: {
          id: string
          notification_id: string
          read_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          notification_id: string
          read_at?: string
          user_id: string
        }
        Update: {
          id?: string
          notification_id?: string
          read_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notification_reads_notification_id_fkey"
            columns: ["notification_id"]
            isOneToOne: false
            referencedRelation: "notifications"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          created_at: string
          id: string
          is_read: boolean
          message: string
          sent_by: string | null
          target_id: string | null
          target_route: string | null
          target_user_id: string | null
          title: string
          type: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          is_read?: boolean
          message: string
          sent_by?: string | null
          target_id?: string | null
          target_route?: string | null
          target_user_id?: string | null
          title: string
          type?: string
        }
        Update: {
          created_at?: string
          id?: string
          is_read?: boolean
          message?: string
          sent_by?: string | null
          target_id?: string | null
          target_route?: string | null
          target_user_id?: string | null
          title?: string
          type?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          display_name: string | null
          id: string
          staff_design: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          created_at?: string
          display_name?: string | null
          id: string
          staff_design?: string | null
          updated_at?: string
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          display_name?: string | null
          id?: string
          staff_design?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      push_delivery_attempts: {
        Row: {
          created_at: string
          error_message: string | null
          id: string
          notification_id: string | null
          payload: Json | null
          platform: string
          provider: string
          push_token_id: string | null
          response_code: number | null
          status: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          error_message?: string | null
          id?: string
          notification_id?: string | null
          payload?: Json | null
          platform: string
          provider: string
          push_token_id?: string | null
          response_code?: number | null
          status: string
          user_id?: string | null
        }
        Update: {
          created_at?: string
          error_message?: string | null
          id?: string
          notification_id?: string | null
          payload?: Json | null
          platform?: string
          provider?: string
          push_token_id?: string | null
          response_code?: number | null
          status?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "push_delivery_attempts_notification_id_fkey"
            columns: ["notification_id"]
            isOneToOne: false
            referencedRelation: "notifications"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "push_delivery_attempts_push_token_id_fkey"
            columns: ["push_token_id"]
            isOneToOne: false
            referencedRelation: "push_tokens"
            referencedColumns: ["id"]
          },
        ]
      }
      push_notification_events: {
        Row: {
          campaign_id: string | null
          created_at: string
          event_type: string
          id: string
          installation_id: string
          notification_id: string | null
          notification_type: string | null
          platform: string
          raw_payload: Json | null
          target_id: string | null
          target_route: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          campaign_id?: string | null
          created_at?: string
          event_type: string
          id?: string
          installation_id: string
          notification_id?: string | null
          notification_type?: string | null
          platform: string
          raw_payload?: Json | null
          target_id?: string | null
          target_route?: string | null
          user_id: string
        }
        Update: {
          campaign_id?: string | null
          created_at?: string
          event_type?: string
          id?: string
          installation_id?: string
          notification_id?: string | null
          notification_type?: string | null
          platform?: string
          raw_payload?: Json | null
          target_id?: string | null
          target_route?: string | null
          user_id?: string
        }
        Relationships: []
      }
      push_tokens: {
        Row: {
          app_version: string | null
          created_at: string
          device_model: string | null
          device_name: string | null
          id: string
          installation_id: string
          is_active: boolean
          last_seen_at: string
          locale: string | null
          os_version: string | null
          platform: string
          timezone: string | null
          token: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          app_version?: string | null
          created_at?: string
          device_model?: string | null
          device_name?: string | null
          id?: string
          installation_id: string
          is_active?: boolean
          last_seen_at?: string
          locale?: string | null
          os_version?: string | null
          platform: string
          timezone?: string | null
          token: string
          updated_at?: string
          user_id: string
        }
        Update: {
          app_version?: string | null
          created_at?: string
          device_model?: string | null
          device_name?: string | null
          id?: string
          installation_id?: string
          is_active?: boolean
          last_seen_at?: string
          locale?: string | null
          os_version?: string | null
          platform?: string
          timezone?: string | null
          token?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      shared_entries: {
        Row: {
          entry_id: string
          group_id: string
          id: string
          shared_at: string
        }
        ComputedFields: never
        Insert: {
          entry_id: string
          group_id: string
          id?: string
          shared_at?: string
        }
        Update: {
          entry_id?: string
          group_id?: string
          id?: string
          shared_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "shared_entries_entry_id_fkey"
            columns: ["entry_id"]
            isOneToOne: false
            referencedRelation: "gratitude_entries"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "shared_entries_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "groups"
            referencedColumns: ["id"]
          },
        ]
      }
      user_challenges: {
        Row: {
          challenge_id: string
          completed_at: string | null
          completed_days: number
          id: string
          is_completed: boolean
          last_completed_date: string | null
          room_id: string | null
          started_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          challenge_id: string
          completed_at?: string | null
          completed_days?: number
          id?: string
          is_completed?: boolean
          last_completed_date?: string | null
          room_id?: string | null
          started_at?: string
          user_id: string
        }
        Update: {
          challenge_id?: string
          completed_at?: string | null
          completed_days?: number
          id?: string
          is_completed?: boolean
          last_completed_date?: string | null
          room_id?: string | null
          started_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_challenges_room_id_fkey"
            columns: ["room_id"]
            isOneToOne: false
            referencedRelation: "challenge_rooms"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_challenges_room_id_fkey"
            columns: ["room_id"]
            isOneToOne: false
            referencedRelation: "challenge_rooms_public"
            referencedColumns: ["id"]
          },
        ]
      }
      user_custom_categories: {
        Row: {
          color: string
          created_at: string
          icon: string
          id: string
          name: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          color?: string
          created_at?: string
          icon?: string
          id?: string
          name: string
          user_id: string
        }
        Update: {
          color?: string
          created_at?: string
          icon?: string
          id?: string
          name?: string
          user_id?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      user_settings: {
        Row: {
          appearance: Json | null
          created_at: string
          notifications: Json | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          appearance?: Json | null
          created_at?: string
          notifications?: Json | null
          updated_at?: string
          user_id: string
        }
        Update: {
          appearance?: Json | null
          created_at?: string
          notifications?: Json | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      challenge_rooms_public: {
        Row: {
          challenge_id: string | null
          created_at: string | null
          description: string | null
          id: string | null
          is_public: boolean | null
          max_members: number | null
          name: string | null
          owner_id: string | null
          started_at: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          challenge_id?: string | null
          created_at?: string | null
          description?: string | null
          id?: string | null
          is_public?: boolean | null
          max_members?: number | null
          name?: string | null
          owner_id?: string | null
          started_at?: string | null
          updated_at?: string | null
        }
        Update: {
          challenge_id?: string | null
          created_at?: string | null
          description?: string | null
          id?: string | null
          is_public?: boolean | null
          max_members?: number | null
          name?: string | null
          owner_id?: string | null
          started_at?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
    }
    Functions: {
      can_access_entry: { Args: { entry_uuid: string }; Returns: boolean }
      get_admin_category_usage: {
        Args: { p_limit?: number }
        Returns: {
          category: string
          usage_count: number
        }[]
      }
      get_admin_dau: {
        Args: { p_days?: number }
        Returns: {
          active_users: number
          day: string
        }[]
      }
      get_admin_entries_per_day: {
        Args: { p_days?: number }
        Returns: {
          day: string
          entry_count: number
        }[]
      }
      get_admin_feature_usage: {
        Args: Record<PropertyKey, never>
        Returns: {
          feature: string
          usage_count: number
        }[]
      }
      get_admin_mau: {
        Args: { p_months?: number }
        Returns: {
          active_users: number
          month: string
        }[]
      }
      get_admin_top_challenges: {
        Args: { p_limit?: number }
        Returns: {
          challenge_id: string
          member_count: number
          owner_name: string
          room_id: string
          room_name: string
        }[]
      }
      get_admin_top_groups: {
        Args: { p_limit?: number }
        Returns: {
          group_id: string
          group_name: string
          member_count: number
          owner_name: string
          total_entries: number
        }[]
      }
      get_admin_top_streaks: {
        Args: { p_limit?: number }
        Returns: {
          avatar_url: string
          current_streak: number
          display_name: string
          total_entries: number
          user_id: string
        }[]
      }
      get_admin_user_stats: { Args: Record<PropertyKey, never>; Returns: Json }
      get_admin_users_list: {
        Args: { p_limit?: number; p_offset?: number }
        Returns: {
          avatar_url: string
          created_at: string
          display_name: string
          email: string
          entry_count: number
          last_entry_date: string
          user_id: string
          user_role: string
        }[]
      }
      get_challenge_room_by_invite_code: {
        Args: { p_invite_code: string }
        Returns: {
          challenge_id: string
          id: string
          member_count: number
          name: string
          owner_display_name: string
        }[]
      }
      get_challenge_room_leaderboard: {
        Args: { p_room_id: string }
        Returns: {
          avatar_url: string
          completed_days: number
          display_name: string
          is_completed: boolean
          last_completed_date: string
          user_id: string
        }[]
      }
      get_group_by_invite_code: {
        Args: { p_invite_code: string }
        Returns: {
          id: string
          name: string
        }[]
      }
      get_group_invite_code: { Args: { p_group_id: string }; Returns: string }
      get_group_leaderboard: {
        Args: { p_group_id: string }
        Returns: {
          avatar_url: string
          current_streak: number
          display_name: string
          entries_this_month: number
          entries_this_week: number
          total_entries: number
          user_id: string
        }[]
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_admin_user: { Args: { _user_id: string }; Returns: boolean }
      is_challenge_room_member: {
        Args: { p_room_id: string }
        Returns: boolean
      }
      is_challenge_room_owner: { Args: { p_room_id: string }; Returns: boolean }
      is_group_member: { Args: { group_uuid: string }; Returns: boolean }
      is_group_owner: { Args: { group_uuid: string }; Returns: boolean }
      join_challenge_room_by_invite: {
        Args: { p_challenge_id: string; p_invite_code: string }
        Returns: string
      }
      review_group_join_request: {
        Args: { p_action: string; p_reason?: string; p_request_id: string }
        Returns: Json
      }
      search_profiles_for_letters: {
        Args: { p_exclude_user_id: string; p_query: string }
        Returns: {
          display_name: string
          id: string
        }[]
      }
      submit_group_join_request: {
        Args: {
          p_group_invite_token: string
          p_note?: string
          p_requested_via?: string
        }
        Returns: Json
      }
      submit_group_join_request_by_code: {
        Args: {
          p_invite_code: string
          p_note?: string
          p_requested_via?: string
        }
        Returns: Json
      }
    }
    Enums: {
      app_role: "admin" | "moderator" | "user"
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
      app_role: ["admin", "moderator", "user"],
    },
  },
} as const
