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
    PostgrestVersion: "14.17"
  }
  public: {
    Tables: {
      activity_logs: {
        Row: {
          action: string
          created_at: string
          details: Json | null
          entity_id: string | null
          entity_type: string | null
          id: string
          ip_address: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          created_at?: string
          details?: Json | null
          entity_id?: string | null
          entity_type?: string | null
          id?: string
          ip_address?: string | null
          user_id?: string | null
        }
        Update: {
          action?: string
          created_at?: string
          details?: Json | null
          entity_id?: string | null
          entity_type?: string | null
          id?: string
          ip_address?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      ad_banners: {
        Row: {
          alt_text: string
          created_at: string
          id: string
          image_url: string
          is_active: boolean
          link_url: string
          sort_order: number
          target_screens: NonNullable<Json>
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          alt_text?: string
          created_at?: string
          id?: string
          image_url?: string
          is_active?: boolean
          link_url?: string
          sort_order?: number
          target_screens?: NonNullable<Json>
          updated_at?: string
        }
        Update: {
          alt_text?: string
          created_at?: string
          id?: string
          image_url?: string
          is_active?: boolean
          link_url?: string
          sort_order?: number
          target_screens?: NonNullable<Json>
          updated_at?: string
        }
        Relationships: []
      }
      announcements: {
        Row: {
          announcement_type: Database["public"]["Enums"]["announcement_type"]
          approved_by: string | null
          association_id: string | null
          created_at: string
          description: string
          event_date: string | null
          expiry_date: string | null
          id: string
          image_url: string | null
          is_pinned: boolean | null
          is_sponsored: boolean | null
          like_count: number | null
          location_id: string | null
          status: Database["public"]["Enums"]["content_status"] | null
          submitted_by: string | null
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          announcement_type: Database["public"]["Enums"]["announcement_type"]
          approved_by?: string | null
          association_id?: string | null
          created_at?: string
          description: string
          event_date?: string | null
          expiry_date?: string | null
          id?: string
          image_url?: string | null
          is_pinned?: boolean | null
          is_sponsored?: boolean | null
          like_count?: number | null
          location_id?: string | null
          status?: Database["public"]["Enums"]["content_status"] | null
          submitted_by?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          announcement_type?: Database["public"]["Enums"]["announcement_type"]
          approved_by?: string | null
          association_id?: string | null
          created_at?: string
          description?: string
          event_date?: string | null
          expiry_date?: string | null
          id?: string
          image_url?: string | null
          is_pinned?: boolean | null
          is_sponsored?: boolean | null
          like_count?: number | null
          location_id?: string | null
          status?: Database["public"]["Enums"]["content_status"] | null
          submitted_by?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "announcements_association_id_fkey"
            columns: ["association_id"]
            isOneToOne: false
            referencedRelation: "associations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "announcements_location_id_fkey"
            columns: ["location_id"]
            isOneToOne: false
            referencedRelation: "locations"
            referencedColumns: ["id"]
          },
        ]
      }
      app_settings: {
        Row: {
          id: string
          key: string
          updated_at: string
          updated_by: string | null
          value: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          id?: string
          key: string
          updated_at?: string
          updated_by?: string | null
          value: NonNullable<Json>
        }
        Update: {
          id?: string
          key?: string
          updated_at?: string
          updated_by?: string | null
          value?: NonNullable<Json>
        }
        Relationships: []
      }
      associations: {
        Row: {
          contact_email: string | null
          contact_phone: string | null
          created_at: string
          created_by: string | null
          description: string | null
          id: string
          is_verified: boolean | null
          location_id: string | null
          logo_url: string | null
          name: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          contact_email?: string | null
          contact_phone?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          is_verified?: boolean | null
          location_id?: string | null
          logo_url?: string | null
          name: string
          updated_at?: string
        }
        Update: {
          contact_email?: string | null
          contact_phone?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          is_verified?: boolean | null
          location_id?: string | null
          logo_url?: string | null
          name?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "associations_location_id_fkey"
            columns: ["location_id"]
            isOneToOne: false
            referencedRelation: "locations"
            referencedColumns: ["id"]
          },
        ]
      }
      categories: {
        Row: {
          created_at: string
          description: string | null
          icon: string | null
          id: string
          is_visible: boolean | null
          name: string
          parent_id: string | null
          sort_order: number | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          icon?: string | null
          id?: string
          is_visible?: boolean | null
          name: string
          parent_id?: string | null
          sort_order?: number | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          icon?: string | null
          id?: string
          is_visible?: boolean | null
          name?: string
          parent_id?: string | null
          sort_order?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "categories_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
        ]
      }
      channel_followers: {
        Row: {
          channel_id: string
          created_at: string
          id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          channel_id: string
          created_at?: string
          id?: string
          user_id: string
        }
        Update: {
          channel_id?: string
          created_at?: string
          id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "channel_followers_channel_id_fkey"
            columns: ["channel_id"]
            isOneToOne: false
            referencedRelation: "user_channels"
            referencedColumns: ["id"]
          },
        ]
      }
      comment_likes: {
        Row: {
          comment_id: string
          comment_type: string
          created_at: string
          id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          comment_id: string
          comment_type?: string
          created_at?: string
          id?: string
          user_id: string
        }
        Update: {
          comment_id?: string
          comment_type?: string
          created_at?: string
          id?: string
          user_id?: string
        }
        Relationships: []
      }
      comments: {
        Row: {
          content: string
          created_at: string
          id: string
          is_flagged: boolean | null
          parent_comment_id: string | null
          status: string | null
          updated_at: string
          user_id: string
          video_id: string
        }
        ComputedFields: never
        Insert: {
          content: string
          created_at?: string
          id?: string
          is_flagged?: boolean | null
          parent_comment_id?: string | null
          status?: string | null
          updated_at?: string
          user_id: string
          video_id: string
        }
        Update: {
          content?: string
          created_at?: string
          id?: string
          is_flagged?: boolean | null
          parent_comment_id?: string | null
          status?: string | null
          updated_at?: string
          user_id?: string
          video_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "comments_parent_comment_id_fkey"
            columns: ["parent_comment_id"]
            isOneToOne: false
            referencedRelation: "comments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "comments_video_id_fkey"
            columns: ["video_id"]
            isOneToOne: false
            referencedRelation: "videos"
            referencedColumns: ["id"]
          },
        ]
      }
      community_events: {
        Row: {
          approved_by: string | null
          association_id: string | null
          created_at: string
          created_by: string | null
          description: string | null
          end_date: string | null
          event_date: string
          id: string
          image_url: string | null
          is_recurring: boolean | null
          location_id: string | null
          recurrence_rule: string | null
          reminder_sent: boolean | null
          status: Database["public"]["Enums"]["content_status"] | null
          title: string
          updated_at: string
          venue: string | null
        }
        ComputedFields: never
        Insert: {
          approved_by?: string | null
          association_id?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          end_date?: string | null
          event_date: string
          id?: string
          image_url?: string | null
          is_recurring?: boolean | null
          location_id?: string | null
          recurrence_rule?: string | null
          reminder_sent?: boolean | null
          status?: Database["public"]["Enums"]["content_status"] | null
          title: string
          updated_at?: string
          venue?: string | null
        }
        Update: {
          approved_by?: string | null
          association_id?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          end_date?: string | null
          event_date?: string
          id?: string
          image_url?: string | null
          is_recurring?: boolean | null
          location_id?: string | null
          recurrence_rule?: string | null
          reminder_sent?: boolean | null
          status?: Database["public"]["Enums"]["content_status"] | null
          title?: string
          updated_at?: string
          venue?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "community_events_association_id_fkey"
            columns: ["association_id"]
            isOneToOne: false
            referencedRelation: "associations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "community_events_location_id_fkey"
            columns: ["location_id"]
            isOneToOne: false
            referencedRelation: "locations"
            referencedColumns: ["id"]
          },
        ]
      }
      community_videos: {
        Row: {
          approved_by: string | null
          association_id: string | null
          category: string | null
          created_at: string
          description: string | null
          duration: string | null
          id: string
          is_featured: boolean | null
          like_count: number | null
          location_id: string | null
          status: Database["public"]["Enums"]["content_status"] | null
          thumbnail_url: string | null
          title: string
          updated_at: string
          uploaded_by: string | null
          video_url: string
          view_count: number | null
        }
        ComputedFields: never
        Insert: {
          approved_by?: string | null
          association_id?: string | null
          category?: string | null
          created_at?: string
          description?: string | null
          duration?: string | null
          id?: string
          is_featured?: boolean | null
          like_count?: number | null
          location_id?: string | null
          status?: Database["public"]["Enums"]["content_status"] | null
          thumbnail_url?: string | null
          title: string
          updated_at?: string
          uploaded_by?: string | null
          video_url: string
          view_count?: number | null
        }
        Update: {
          approved_by?: string | null
          association_id?: string | null
          category?: string | null
          created_at?: string
          description?: string | null
          duration?: string | null
          id?: string
          is_featured?: boolean | null
          like_count?: number | null
          location_id?: string | null
          status?: Database["public"]["Enums"]["content_status"] | null
          thumbnail_url?: string | null
          title?: string
          updated_at?: string
          uploaded_by?: string | null
          video_url?: string
          view_count?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "community_videos_association_id_fkey"
            columns: ["association_id"]
            isOneToOne: false
            referencedRelation: "associations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "community_videos_location_id_fkey"
            columns: ["location_id"]
            isOneToOne: false
            referencedRelation: "locations"
            referencedColumns: ["id"]
          },
        ]
      }
      content_likes: {
        Row: {
          content_id: string
          content_type: string
          created_at: string
          id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          content_id: string
          content_type: string
          created_at?: string
          id?: string
          user_id: string
        }
        Update: {
          content_id?: string
          content_type?: string
          created_at?: string
          id?: string
          user_id?: string
        }
        Relationships: []
      }
      content_reports: {
        Row: {
          content_id: string
          content_type: string
          created_at: string
          details: string | null
          id: string
          reason: string
          reported_by: string | null
          resolved_at: string | null
          resolved_by: string | null
          status: string | null
        }
        ComputedFields: never
        Insert: {
          content_id: string
          content_type: string
          created_at?: string
          details?: string | null
          id?: string
          reason: string
          reported_by?: string | null
          resolved_at?: string | null
          resolved_by?: string | null
          status?: string | null
        }
        Update: {
          content_id?: string
          content_type?: string
          created_at?: string
          details?: string | null
          id?: string
          reason?: string
          reported_by?: string | null
          resolved_at?: string | null
          resolved_by?: string | null
          status?: string | null
        }
        Relationships: []
      }
      course_enrollments: {
        Row: {
          amount_paid: number | null
          course_id: string
          created_at: string
          currency: string | null
          id: string
          status: string
          stripe_session_id: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount_paid?: number | null
          course_id: string
          created_at?: string
          currency?: string | null
          id?: string
          status?: string
          stripe_session_id?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          amount_paid?: number | null
          course_id?: string
          created_at?: string
          currency?: string | null
          id?: string
          status?: string
          stripe_session_id?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "course_enrollments_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
        ]
      }
      course_lessons: {
        Row: {
          created_at: string
          description: string | null
          duration: string | null
          id: string
          is_preview: boolean
          module_id: string
          order_index: number
          thumbnail_url: string | null
          title: string
          updated_at: string
          video_url: string | null
          youtube_video_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          duration?: string | null
          id?: string
          is_preview?: boolean
          module_id: string
          order_index?: number
          thumbnail_url?: string | null
          title: string
          updated_at?: string
          video_url?: string | null
          youtube_video_id?: string | null
        }
        Update: {
          created_at?: string
          description?: string | null
          duration?: string | null
          id?: string
          is_preview?: boolean
          module_id?: string
          order_index?: number
          thumbnail_url?: string | null
          title?: string
          updated_at?: string
          video_url?: string | null
          youtube_video_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "course_lessons_module_id_fkey"
            columns: ["module_id"]
            isOneToOne: false
            referencedRelation: "course_modules"
            referencedColumns: ["id"]
          },
        ]
      }
      course_modules: {
        Row: {
          course_id: string
          created_at: string
          description: string | null
          id: string
          order_index: number
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          course_id: string
          created_at?: string
          description?: string | null
          id?: string
          order_index?: number
          title: string
          updated_at?: string
        }
        Update: {
          course_id?: string
          created_at?: string
          description?: string | null
          id?: string
          order_index?: number
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "course_modules_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
        ]
      }
      courses: {
        Row: {
          cover_image: string | null
          created_at: string
          currency: string
          description: string | null
          id: string
          instructor_name: string | null
          is_free: boolean
          is_published: boolean
          language: string | null
          level: string | null
          order_index: number
          price_cents: number
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          cover_image?: string | null
          created_at?: string
          currency?: string
          description?: string | null
          id?: string
          instructor_name?: string | null
          is_free?: boolean
          is_published?: boolean
          language?: string | null
          level?: string | null
          order_index?: number
          price_cents?: number
          title: string
          updated_at?: string
        }
        Update: {
          cover_image?: string | null
          created_at?: string
          currency?: string
          description?: string | null
          id?: string
          instructor_name?: string | null
          is_free?: boolean
          is_published?: boolean
          language?: string | null
          level?: string | null
          order_index?: number
          price_cents?: number
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      creator_permissions: {
        Row: {
          created_at: string
          granted_by: string | null
          id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          granted_by?: string | null
          id?: string
          user_id: string
        }
        Update: {
          created_at?: string
          granted_by?: string | null
          id?: string
          user_id?: string
        }
        Relationships: []
      }
      donations: {
        Row: {
          amount: number
          created_at: string
          currency: string
          donor_email: string | null
          donor_name: string | null
          id: string
          status: string
          stripe_payment_intent_id: string | null
          stripe_session_id: string | null
          updated_at: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          currency?: string
          donor_email?: string | null
          donor_name?: string | null
          id?: string
          status?: string
          stripe_payment_intent_id?: string | null
          stripe_session_id?: string | null
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          amount?: number
          created_at?: string
          currency?: string
          donor_email?: string | null
          donor_name?: string | null
          id?: string
          status?: string
          stripe_payment_intent_id?: string | null
          stripe_session_id?: string | null
          updated_at?: string
          user_id?: string | null
        }
        Relationships: []
      }
      favorites: {
        Row: {
          created_at: string
          id: string
          user_id: string
          video_duration: string | null
          video_id: string
          video_thumbnail: string | null
          video_title: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          user_id: string
          video_duration?: string | null
          video_id: string
          video_thumbnail?: string | null
          video_title: string
        }
        Update: {
          created_at?: string
          id?: string
          user_id?: string
          video_duration?: string | null
          video_id?: string
          video_thumbnail?: string | null
          video_title?: string
        }
        Relationships: []
      }
      follows: {
        Row: {
          created_at: string
          follower_id: string
          following_id: string
          id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          follower_id: string
          following_id: string
          id?: string
        }
        Update: {
          created_at?: string
          follower_id?: string
          following_id?: string
          id?: string
        }
        Relationships: []
      }
      home_hero_slides: {
        Row: {
          button_label: string | null
          created_at: string
          enabled: boolean
          id: string
          image_url: string
          link_url: string | null
          sort_order: number
          subtitle: string | null
          title: string | null
        }
        ComputedFields: never
        Insert: {
          button_label?: string | null
          created_at?: string
          enabled?: boolean
          id?: string
          image_url: string
          link_url?: string | null
          sort_order?: number
          subtitle?: string | null
          title?: string | null
        }
        Update: {
          button_label?: string | null
          created_at?: string
          enabled?: boolean
          id?: string
          image_url?: string
          link_url?: string | null
          sort_order?: number
          subtitle?: string | null
          title?: string | null
        }
        Relationships: []
      }
      islamic_events: {
        Row: {
          created_at: string
          description: string | null
          hijri_day: number
          hijri_month: number
          id: string
          is_active: boolean
          name: string
          name_arabic: string | null
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          hijri_day: number
          hijri_month: number
          id?: string
          is_active?: boolean
          name: string
          name_arabic?: string | null
          sort_order?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          hijri_day?: number
          hijri_month?: number
          id?: string
          is_active?: boolean
          name?: string
          name_arabic?: string | null
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      lesson_completions: {
        Row: {
          completed_at: string
          course_id: string
          id: string
          lesson_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          completed_at?: string
          course_id: string
          id?: string
          lesson_id: string
          user_id: string
        }
        Update: {
          completed_at?: string
          course_id?: string
          id?: string
          lesson_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "lesson_completions_course_id_fkey"
            columns: ["course_id"]
            isOneToOne: false
            referencedRelation: "courses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "lesson_completions_lesson_id_fkey"
            columns: ["lesson_id"]
            isOneToOne: false
            referencedRelation: "course_lessons"
            referencedColumns: ["id"]
          },
        ]
      }
      live_stream_credentials: {
        Row: {
          created_at: string
          owner_id: string
          stream_id: string
          whip_url: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          owner_id: string
          stream_id: string
          whip_url: string
        }
        Update: {
          created_at?: string
          owner_id?: string
          stream_id?: string
          whip_url?: string
        }
        Relationships: [
          {
            foreignKeyName: "live_stream_credentials_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "live_stream_credentials_stream_id_fkey"
            columns: ["stream_id"]
            isOneToOne: true
            referencedRelation: "live_streams"
            referencedColumns: ["id"]
          },
        ]
      }
      live_streams: {
        Row: {
          approval_status: string
          category: string | null
          cloudflare_live_input_id: string | null
          created_at: string
          created_by: string | null
          description: string | null
          ended_at: string | null
          id: string
          last_publish_at: string | null
          logo_url: string | null
          owner_id: string | null
          scheduled_at: string | null
          started_at: string | null
          status: string | null
          stream_url: string
          thumbnail_url: string | null
          title: string
          updated_at: string
          viewer_count: number | null
        }
        ComputedFields: never
        Insert: {
          approval_status?: string
          category?: string | null
          cloudflare_live_input_id?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          ended_at?: string | null
          id?: string
          last_publish_at?: string | null
          logo_url?: string | null
          owner_id?: string | null
          scheduled_at?: string | null
          started_at?: string | null
          status?: string | null
          stream_url: string
          thumbnail_url?: string | null
          title: string
          updated_at?: string
          viewer_count?: number | null
        }
        Update: {
          approval_status?: string
          category?: string | null
          cloudflare_live_input_id?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          ended_at?: string | null
          id?: string
          last_publish_at?: string | null
          logo_url?: string | null
          owner_id?: string | null
          scheduled_at?: string | null
          started_at?: string | null
          status?: string | null
          stream_url?: string
          thumbnail_url?: string | null
          title?: string
          updated_at?: string
          viewer_count?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "live_streams_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      locations: {
        Row: {
          city: string | null
          country: string
          created_at: string
          diaspora_group: string | null
          id: string
          region: string | null
        }
        ComputedFields: never
        Insert: {
          city?: string | null
          country: string
          created_at?: string
          diaspora_group?: string | null
          id?: string
          region?: string | null
        }
        Update: {
          city?: string | null
          country?: string
          created_at?: string
          diaspora_group?: string | null
          id?: string
          region?: string | null
        }
        Relationships: []
      }
      music_albums: {
        Row: {
          artist_id: string | null
          cover_url: string | null
          created_at: string
          id: string
          release_year: number | null
          spotify_url: string | null
          title: string
        }
        ComputedFields: never
        Insert: {
          artist_id?: string | null
          cover_url?: string | null
          created_at?: string
          id?: string
          release_year?: number | null
          spotify_url?: string | null
          title: string
        }
        Update: {
          artist_id?: string | null
          cover_url?: string | null
          created_at?: string
          id?: string
          release_year?: number | null
          spotify_url?: string | null
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "music_albums_artist_id_fkey"
            columns: ["artist_id"]
            isOneToOne: false
            referencedRelation: "music_artists"
            referencedColumns: ["id"]
          },
        ]
      }
      music_artists: {
        Row: {
          bio: string | null
          created_at: string
          id: string
          image_url: string | null
          name: string
          sort_order: number
          spotify_url: string | null
        }
        ComputedFields: never
        Insert: {
          bio?: string | null
          created_at?: string
          id?: string
          image_url?: string | null
          name: string
          sort_order?: number
          spotify_url?: string | null
        }
        Update: {
          bio?: string | null
          created_at?: string
          id?: string
          image_url?: string | null
          name?: string
          sort_order?: number
          spotify_url?: string | null
        }
        Relationships: []
      }
      music_tracks: {
        Row: {
          album_id: string | null
          artist_id: string | null
          audio_url: string | null
          cover_url: string | null
          created_at: string
          id: string
          sort_order: number
          spotify_url: string | null
          title: string
        }
        ComputedFields: never
        Insert: {
          album_id?: string | null
          artist_id?: string | null
          audio_url?: string | null
          cover_url?: string | null
          created_at?: string
          id?: string
          sort_order?: number
          spotify_url?: string | null
          title: string
        }
        Update: {
          album_id?: string | null
          artist_id?: string | null
          audio_url?: string | null
          cover_url?: string | null
          created_at?: string
          id?: string
          sort_order?: number
          spotify_url?: string | null
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "music_tracks_album_id_fkey"
            columns: ["album_id"]
            isOneToOne: false
            referencedRelation: "music_albums"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "music_tracks_artist_id_fkey"
            columns: ["artist_id"]
            isOneToOne: false
            referencedRelation: "music_artists"
            referencedColumns: ["id"]
          },
        ]
      }
      news_posts: {
        Row: {
          approved_by: string | null
          category: string | null
          content: string
          created_at: string
          created_by: string | null
          id: string
          image_url: string | null
          is_breaking: boolean | null
          is_featured: boolean | null
          like_count: number | null
          location_id: string | null
          status: Database["public"]["Enums"]["content_status"] | null
          summary: string | null
          title: string
          updated_at: string
          video_url: string | null
          view_count: number | null
        }
        ComputedFields: never
        Insert: {
          approved_by?: string | null
          category?: string | null
          content: string
          created_at?: string
          created_by?: string | null
          id?: string
          image_url?: string | null
          is_breaking?: boolean | null
          is_featured?: boolean | null
          like_count?: number | null
          location_id?: string | null
          status?: Database["public"]["Enums"]["content_status"] | null
          summary?: string | null
          title: string
          updated_at?: string
          video_url?: string | null
          view_count?: number | null
        }
        Update: {
          approved_by?: string | null
          category?: string | null
          content?: string
          created_at?: string
          created_by?: string | null
          id?: string
          image_url?: string | null
          is_breaking?: boolean | null
          is_featured?: boolean | null
          like_count?: number | null
          location_id?: string | null
          status?: Database["public"]["Enums"]["content_status"] | null
          summary?: string | null
          title?: string
          updated_at?: string
          video_url?: string | null
          view_count?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "news_posts_location_id_fkey"
            columns: ["location_id"]
            isOneToOne: false
            referencedRelation: "locations"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          created_at: string
          created_by: string | null
          id: string
          message: string
          scheduled_at: string | null
          sent_at: string | null
          status: string | null
          target_type: string | null
          target_value: string | null
          title: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          id?: string
          message: string
          scheduled_at?: string | null
          sent_at?: string | null
          status?: string | null
          target_type?: string | null
          target_value?: string | null
          title: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          id?: string
          message?: string
          scheduled_at?: string | null
          sent_at?: string | null
          status?: string | null
          target_type?: string | null
          target_value?: string | null
          title?: string
        }
        Relationships: []
      }
      premium_requests: {
        Row: {
          admin_notes: string | null
          created_at: string
          id: string
          plan_name: string
          status: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          admin_notes?: string | null
          created_at?: string
          id?: string
          plan_name?: string
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          admin_notes?: string | null
          created_at?: string
          id?: string
          plan_name?: string
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_url: string | null
          bio: string | null
          blocked_reason: string | null
          country: string | null
          created_at: string
          display_name: string | null
          email: string | null
          id: string
          is_blocked: boolean
          is_donor: boolean
          phone: string | null
          updated_at: string
          username: string | null
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          bio?: string | null
          blocked_reason?: string | null
          country?: string | null
          created_at?: string
          display_name?: string | null
          email?: string | null
          id: string
          is_blocked?: boolean
          is_donor?: boolean
          phone?: string | null
          updated_at?: string
          username?: string | null
        }
        Update: {
          avatar_url?: string | null
          bio?: string | null
          blocked_reason?: string | null
          country?: string | null
          created_at?: string
          display_name?: string | null
          email?: string | null
          id?: string
          is_blocked?: boolean
          is_donor?: boolean
          phone?: string | null
          updated_at?: string
          username?: string | null
        }
        Relationships: []
      }
      push_subscriptions: {
        Row: {
          auth: string
          created_at: string
          endpoint: string
          id: string
          notify_announcements: boolean
          notify_live: boolean
          p256dh: string
          quiet_end: number | null
          quiet_start: number | null
          timezone: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          auth: string
          created_at?: string
          endpoint: string
          id?: string
          notify_announcements?: boolean
          notify_live?: boolean
          p256dh: string
          quiet_end?: number | null
          quiet_start?: number | null
          timezone?: string
          user_id?: string | null
        }
        Update: {
          auth?: string
          created_at?: string
          endpoint?: string
          id?: string
          notify_announcements?: boolean
          notify_live?: boolean
          p256dh?: string
          quiet_end?: number | null
          quiet_start?: number | null
          timezone?: string
          user_id?: string | null
        }
        Relationships: []
      }
      religion_banners: {
        Row: {
          alt_text: string
          created_at: string
          id: string
          image_url: string
          is_active: boolean
          link_url: string
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          alt_text?: string
          created_at?: string
          id?: string
          image_url?: string
          is_active?: boolean
          link_url?: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          alt_text?: string
          created_at?: string
          id?: string
          image_url?: string
          is_active?: boolean
          link_url?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      religion_channels: {
        Row: {
          added_by: string | null
          auto_sync: boolean
          channel_id: string
          channel_name: string
          channel_url: string
          created_at: string
          id: string
          is_active: boolean
          last_synced_at: string | null
          thumbnail_url: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          added_by?: string | null
          auto_sync?: boolean
          channel_id: string
          channel_name: string
          channel_url: string
          created_at?: string
          id?: string
          is_active?: boolean
          last_synced_at?: string | null
          thumbnail_url?: string | null
          updated_at?: string
        }
        Update: {
          added_by?: string | null
          auto_sync?: boolean
          channel_id?: string
          channel_name?: string
          channel_url?: string
          created_at?: string
          id?: string
          is_active?: boolean
          last_synced_at?: string | null
          thumbnail_url?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      religion_keywords: {
        Row: {
          added_by: string | null
          created_at: string
          id: string
          is_active: boolean
          keyword: string
          last_searched_at: string | null
          video_count: number | null
        }
        ComputedFields: never
        Insert: {
          added_by?: string | null
          created_at?: string
          id?: string
          is_active?: boolean
          keyword: string
          last_searched_at?: string | null
          video_count?: number | null
        }
        Update: {
          added_by?: string | null
          created_at?: string
          id?: string
          is_active?: boolean
          keyword?: string
          last_searched_at?: string | null
          video_count?: number | null
        }
        Relationships: []
      }
      religion_playlists: {
        Row: {
          added_by: string | null
          auto_sync: boolean
          created_at: string
          id: string
          is_active: boolean
          last_synced_at: string | null
          playlist_id: string
          playlist_name: string
          playlist_url: string
          thumbnail_url: string | null
          updated_at: string
          video_count: number | null
        }
        ComputedFields: never
        Insert: {
          added_by?: string | null
          auto_sync?: boolean
          created_at?: string
          id?: string
          is_active?: boolean
          last_synced_at?: string | null
          playlist_id: string
          playlist_name: string
          playlist_url: string
          thumbnail_url?: string | null
          updated_at?: string
          video_count?: number | null
        }
        Update: {
          added_by?: string | null
          auto_sync?: boolean
          created_at?: string
          id?: string
          is_active?: boolean
          last_synced_at?: string | null
          playlist_id?: string
          playlist_name?: string
          playlist_url?: string
          thumbnail_url?: string | null
          updated_at?: string
          video_count?: number | null
        }
        Relationships: []
      }
      short_comments: {
        Row: {
          content: string
          created_at: string
          id: string
          is_flagged: boolean | null
          parent_comment_id: string | null
          short_id: string
          status: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          content: string
          created_at?: string
          id?: string
          is_flagged?: boolean | null
          parent_comment_id?: string | null
          short_id: string
          status?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          content?: string
          created_at?: string
          id?: string
          is_flagged?: boolean | null
          parent_comment_id?: string | null
          short_id?: string
          status?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "short_comments_parent_comment_id_fkey"
            columns: ["parent_comment_id"]
            isOneToOne: false
            referencedRelation: "short_comments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "short_comments_short_id_fkey"
            columns: ["short_id"]
            isOneToOne: false
            referencedRelation: "shorts"
            referencedColumns: ["id"]
          },
        ]
      }
      shorts: {
        Row: {
          category: string | null
          channel_id: string | null
          created_at: string
          created_by: string | null
          creator_name: string | null
          description: string | null
          duration_seconds: number | null
          id: string
          is_featured: boolean | null
          is_kids_safe: boolean | null
          is_visible: boolean | null
          like_count: number | null
          share_count: number | null
          tags: string[]
          thumbnail_url: string | null
          title: string
          updated_at: string
          video_url: string
          view_count: number | null
        }
        ComputedFields: never
        Insert: {
          category?: string | null
          channel_id?: string | null
          created_at?: string
          created_by?: string | null
          creator_name?: string | null
          description?: string | null
          duration_seconds?: number | null
          id?: string
          is_featured?: boolean | null
          is_kids_safe?: boolean | null
          is_visible?: boolean | null
          like_count?: number | null
          share_count?: number | null
          tags?: string[]
          thumbnail_url?: string | null
          title: string
          updated_at?: string
          video_url: string
          view_count?: number | null
        }
        Update: {
          category?: string | null
          channel_id?: string | null
          created_at?: string
          created_by?: string | null
          creator_name?: string | null
          description?: string | null
          duration_seconds?: number | null
          id?: string
          is_featured?: boolean | null
          is_kids_safe?: boolean | null
          is_visible?: boolean | null
          like_count?: number | null
          share_count?: number | null
          tags?: string[]
          thumbnail_url?: string | null
          title?: string
          updated_at?: string
          video_url?: string
          view_count?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "shorts_channel_id_fkey"
            columns: ["channel_id"]
            isOneToOne: false
            referencedRelation: "user_channels"
            referencedColumns: ["id"]
          },
        ]
      }
      subscription_plans: {
        Row: {
          created_at: string
          currency: string | null
          description: string | null
          duration_days: number
          features: Json | null
          id: string
          is_active: boolean | null
          name: string
          price: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          currency?: string | null
          description?: string | null
          duration_days: number
          features?: Json | null
          id?: string
          is_active?: boolean | null
          name: string
          price: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          currency?: string | null
          description?: string | null
          duration_days?: number
          features?: Json | null
          id?: string
          is_active?: boolean | null
          name?: string
          price?: number
          updated_at?: string
        }
        Relationships: []
      }
      tv_ads: {
        Row: {
          ad_type: string
          created_at: string
          enabled: boolean
          end_date: string | null
          id: string
          image_url: string
          position: string
          start_date: string | null
          target_url: string
          title: string
          updated_at: string
          video_url: string
        }
        ComputedFields: never
        Insert: {
          ad_type?: string
          created_at?: string
          enabled?: boolean
          end_date?: string | null
          id?: string
          image_url?: string
          position?: string
          start_date?: string | null
          target_url?: string
          title: string
          updated_at?: string
          video_url?: string
        }
        Update: {
          ad_type?: string
          created_at?: string
          enabled?: boolean
          end_date?: string | null
          id?: string
          image_url?: string
          position?: string
          start_date?: string | null
          target_url?: string
          title?: string
          updated_at?: string
          video_url?: string
        }
        Relationships: []
      }
      tv_live_settings: {
        Row: {
          cf_account_id: string
          cf_live_input_id: string
          cf_playback_url: string
          description: string
          enabled: boolean
          id: number
          mode: string
          playlist_started_at: string
          status: string
          stream_url: string
          thumbnail_url: string
          title: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          cf_account_id?: string
          cf_live_input_id?: string
          cf_playback_url?: string
          description?: string
          enabled?: boolean
          id?: number
          mode?: string
          playlist_started_at?: string
          status?: string
          stream_url?: string
          thumbnail_url?: string
          title?: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          cf_account_id?: string
          cf_live_input_id?: string
          cf_playback_url?: string
          description?: string
          enabled?: boolean
          id?: number
          mode?: string
          playlist_started_at?: string
          status?: string
          stream_url?: string
          thumbnail_url?: string
          title?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      tv_playlist: {
        Row: {
          created_at: string
          duration_seconds: number
          enabled: boolean
          id: string
          sort_order: number
          thumbnail_url: string
          title: string
          video_url: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          duration_seconds?: number
          enabled?: boolean
          id?: string
          sort_order?: number
          thumbnail_url?: string
          title: string
          video_url: string
        }
        Update: {
          created_at?: string
          duration_seconds?: number
          enabled?: boolean
          id?: string
          sort_order?: number
          thumbnail_url?: string
          title?: string
          video_url?: string
        }
        Relationships: []
      }
      tv_programs: {
        Row: {
          category: string
          created_at: string
          created_by: string | null
          description: string
          duration_minutes: number
          id: string
          is_featured: boolean
          language: string
          sort_order: number
          status: string
          thumbnail_url: string
          title: string
          updated_at: string
          video_url: string
        }
        ComputedFields: never
        Insert: {
          category?: string
          created_at?: string
          created_by?: string | null
          description?: string
          duration_minutes?: number
          id?: string
          is_featured?: boolean
          language?: string
          sort_order?: number
          status?: string
          thumbnail_url?: string
          title: string
          updated_at?: string
          video_url?: string
        }
        Update: {
          category?: string
          created_at?: string
          created_by?: string | null
          description?: string
          duration_minutes?: number
          id?: string
          is_featured?: boolean
          language?: string
          sort_order?: number
          status?: string
          thumbnail_url?: string
          title?: string
          updated_at?: string
          video_url?: string
        }
        Relationships: []
      }
      tv_schedule: {
        Row: {
          air_date: string
          created_at: string
          end_time: string
          id: string
          program_id: string
          repeat: string
          start_time: string
        }
        ComputedFields: never
        Insert: {
          air_date: string
          created_at?: string
          end_time: string
          id?: string
          program_id: string
          repeat?: string
          start_time: string
        }
        Update: {
          air_date?: string
          created_at?: string
          end_time?: string
          id?: string
          program_id?: string
          repeat?: string
          start_time?: string
        }
        Relationships: [
          {
            foreignKeyName: "tv_schedule_program_id_fkey"
            columns: ["program_id"]
            isOneToOne: false
            referencedRelation: "tv_programs"
            referencedColumns: ["id"]
          },
        ]
      }
      user_blocks: {
        Row: {
          blocked_id: string
          blocker_id: string
          created_at: string
          id: string
        }
        ComputedFields: never
        Insert: {
          blocked_id: string
          blocker_id: string
          created_at?: string
          id?: string
        }
        Update: {
          blocked_id?: string
          blocker_id?: string
          created_at?: string
          id?: string
        }
        Relationships: []
      }
      user_channels: {
        Row: {
          avatar_url: string | null
          banner_url: string | null
          created_at: string
          description: string | null
          follower_count: number
          handle: string
          id: string
          is_active: boolean
          name: string
          owner_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          banner_url?: string | null
          created_at?: string
          description?: string | null
          follower_count?: number
          handle: string
          id?: string
          is_active?: boolean
          name: string
          owner_id: string
          updated_at?: string
        }
        Update: {
          avatar_url?: string | null
          banner_url?: string | null
          created_at?: string
          description?: string | null
          follower_count?: number
          handle?: string
          id?: string
          is_active?: boolean
          name?: string
          owner_id?: string
          updated_at?: string
        }
        Relationships: []
      }
      user_notifications: {
        Row: {
          actor_id: string | null
          content_id: string | null
          content_type: string | null
          created_at: string
          id: string
          is_read: boolean
          message: string
          thumbnail_url: string | null
          type: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          actor_id?: string | null
          content_id?: string | null
          content_type?: string | null
          created_at?: string
          id?: string
          is_read?: boolean
          message: string
          thumbnail_url?: string | null
          type: string
          user_id: string
        }
        Update: {
          actor_id?: string | null
          content_id?: string | null
          content_type?: string | null
          created_at?: string
          id?: string
          is_read?: boolean
          message?: string
          thumbnail_url?: string | null
          type?: string
          user_id?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_subscriptions: {
        Row: {
          created_at: string
          expires_at: string
          id: string
          plan_id: string
          started_at: string
          status: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          expires_at: string
          id?: string
          plan_id: string
          started_at?: string
          status?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          expires_at?: string
          id?: string
          plan_id?: string
          started_at?: string
          status?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_subscriptions_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "subscription_plans"
            referencedColumns: ["id"]
          },
        ]
      }
      videos: {
        Row: {
          category: string
          channel_id: string | null
          created_at: string
          created_by: string | null
          description: string | null
          duration: string | null
          id: string
          is_featured: boolean | null
          is_live: boolean | null
          language: string | null
          like_count: number | null
          published_at: string | null
          quality_options: Json | null
          scheduled_at: string | null
          status: string | null
          sub_category: string | null
          tags: string[]
          thumbnail_url: string | null
          title: string
          updated_at: string
          video_url: string | null
          view_count: number | null
        }
        ComputedFields: never
        Insert: {
          category: string
          channel_id?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          duration?: string | null
          id?: string
          is_featured?: boolean | null
          is_live?: boolean | null
          language?: string | null
          like_count?: number | null
          published_at?: string | null
          quality_options?: Json | null
          scheduled_at?: string | null
          status?: string | null
          sub_category?: string | null
          tags?: string[]
          thumbnail_url?: string | null
          title: string
          updated_at?: string
          video_url?: string | null
          view_count?: number | null
        }
        Update: {
          category?: string
          channel_id?: string | null
          created_at?: string
          created_by?: string | null
          description?: string | null
          duration?: string | null
          id?: string
          is_featured?: boolean | null
          is_live?: boolean | null
          language?: string | null
          like_count?: number | null
          published_at?: string | null
          quality_options?: Json | null
          scheduled_at?: string | null
          status?: string | null
          sub_category?: string | null
          tags?: string[]
          thumbnail_url?: string | null
          title?: string
          updated_at?: string
          video_url?: string | null
          view_count?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "videos_channel_id_fkey"
            columns: ["channel_id"]
            isOneToOne: false
            referencedRelation: "user_channels"
            referencedColumns: ["id"]
          },
        ]
      }
      watch_history: {
        Row: {
          created_at: string
          id: string
          last_watched_at: string
          progress_percent: number | null
          total_seconds: number | null
          user_id: string
          video_duration: string | null
          video_id: string
          video_thumbnail: string | null
          video_title: string
          watched_seconds: number | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          last_watched_at?: string
          progress_percent?: number | null
          total_seconds?: number | null
          user_id: string
          video_duration?: string | null
          video_id: string
          video_thumbnail?: string | null
          video_title: string
          watched_seconds?: number | null
        }
        Update: {
          created_at?: string
          id?: string
          last_watched_at?: string
          progress_percent?: number | null
          total_seconds?: number | null
          user_id?: string
          video_duration?: string | null
          video_id?: string
          video_thumbnail?: string | null
          video_title?: string
          watched_seconds?: number | null
        }
        Relationships: []
      }
      websites: {
        Row: {
          banner_url: string | null
          category: string
          created_at: string
          created_by: string | null
          description: string | null
          id: string
          is_active: boolean
          is_featured: boolean
          logo_url: string | null
          name: string
          sort_order: number
          updated_at: string
          url: string
        }
        ComputedFields: never
        Insert: {
          banner_url?: string | null
          category?: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          is_active?: boolean
          is_featured?: boolean
          logo_url?: string | null
          name: string
          sort_order?: number
          updated_at?: string
          url: string
        }
        Update: {
          banner_url?: string | null
          category?: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          is_active?: boolean
          is_featured?: boolean
          logo_url?: string | null
          name?: string
          sort_order?: number
          updated_at?: string
          url?: string
        }
        Relationships: []
      }
      youtube_channels: {
        Row: {
          added_by: string | null
          auto_sync: boolean
          channel_id: string
          channel_name: string
          channel_url: string
          created_at: string
          id: string
          is_active: boolean
          last_synced_at: string | null
          thumbnail_url: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          added_by?: string | null
          auto_sync?: boolean
          channel_id: string
          channel_name: string
          channel_url: string
          created_at?: string
          id?: string
          is_active?: boolean
          last_synced_at?: string | null
          thumbnail_url?: string | null
          updated_at?: string
        }
        Update: {
          added_by?: string | null
          auto_sync?: boolean
          channel_id?: string
          channel_name?: string
          channel_url?: string
          created_at?: string
          id?: string
          is_active?: boolean
          last_synced_at?: string | null
          thumbnail_url?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      youtube_keywords: {
        Row: {
          added_by: string | null
          created_at: string
          id: string
          is_active: boolean
          keyword: string
          last_searched_at: string | null
          video_count: number | null
        }
        ComputedFields: never
        Insert: {
          added_by?: string | null
          created_at?: string
          id?: string
          is_active?: boolean
          keyword: string
          last_searched_at?: string | null
          video_count?: number | null
        }
        Update: {
          added_by?: string | null
          created_at?: string
          id?: string
          is_active?: boolean
          keyword?: string
          last_searched_at?: string | null
          video_count?: number | null
        }
        Relationships: []
      }
      youtube_playlists: {
        Row: {
          added_by: string | null
          auto_sync: boolean
          created_at: string
          id: string
          is_active: boolean
          last_synced_at: string | null
          playlist_id: string
          playlist_name: string
          playlist_url: string
          thumbnail_url: string | null
          updated_at: string
          video_count: number | null
        }
        ComputedFields: never
        Insert: {
          added_by?: string | null
          auto_sync?: boolean
          created_at?: string
          id?: string
          is_active?: boolean
          last_synced_at?: string | null
          playlist_id: string
          playlist_name: string
          playlist_url: string
          thumbnail_url?: string | null
          updated_at?: string
          video_count?: number | null
        }
        Update: {
          added_by?: string | null
          auto_sync?: boolean
          created_at?: string
          id?: string
          is_active?: boolean
          last_synced_at?: string | null
          playlist_id?: string
          playlist_name?: string
          playlist_url?: string
          thumbnail_url?: string | null
          updated_at?: string
          video_count?: number | null
        }
        Relationships: []
      }
      youtube_sync_settings: {
        Row: {
          auto_approve: boolean
          auto_sync_enabled: boolean
          id: string
          last_sync_at: string | null
          max_results_per_search: number
          sync_interval_hours: number
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          auto_approve?: boolean
          auto_sync_enabled?: boolean
          id?: string
          last_sync_at?: string | null
          max_results_per_search?: number
          sync_interval_hours?: number
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          auto_approve?: boolean
          auto_sync_enabled?: boolean
          id?: string
          last_sync_at?: string | null
          max_results_per_search?: number
          sync_interval_hours?: number
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      youtube_videos: {
        Row: {
          approved_at: string | null
          approved_by: string | null
          category: string
          channel_id: string | null
          channel_name: string | null
          channel_url: string | null
          created_at: string
          description: string | null
          discovery_keyword: string | null
          discovery_source: string | null
          duration: string | null
          id: string
          is_featured: boolean
          like_count: number | null
          published_at: string | null
          status: string
          thumbnail_url: string | null
          title: string
          updated_at: string
          view_count: number | null
          youtube_video_id: string
          youtube_view_count: number | null
        }
        ComputedFields: never
        Insert: {
          approved_at?: string | null
          approved_by?: string | null
          category?: string
          channel_id?: string | null
          channel_name?: string | null
          channel_url?: string | null
          created_at?: string
          description?: string | null
          discovery_keyword?: string | null
          discovery_source?: string | null
          duration?: string | null
          id?: string
          is_featured?: boolean
          like_count?: number | null
          published_at?: string | null
          status?: string
          thumbnail_url?: string | null
          title: string
          updated_at?: string
          view_count?: number | null
          youtube_video_id: string
          youtube_view_count?: number | null
        }
        Update: {
          approved_at?: string | null
          approved_by?: string | null
          category?: string
          channel_id?: string | null
          channel_name?: string | null
          channel_url?: string | null
          created_at?: string
          description?: string | null
          discovery_keyword?: string | null
          discovery_source?: string | null
          duration?: string | null
          id?: string
          is_featured?: boolean
          like_count?: number | null
          published_at?: string | null
          status?: string
          thumbnail_url?: string | null
          title?: string
          updated_at?: string
          view_count?: number | null
          youtube_video_id?: string
          youtube_view_count?: number | null
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      get_public_live_settings: {
        Args: Record<PropertyKey, never>
        Returns: {
          cf_playback_url: string
          description: string
          enabled: boolean
          id: number
          mode: string
          playlist_started_at: string
          status: string
          stream_url: string
          thumbnail_url: string
          title: string
          updated_at: string
        }[]
      }
      get_public_profile_by_username: {
        Args: { _username: string }
        Returns: {
          avatar_url: string
          bio: string
          created_at: string
          display_name: string
          id: string
          is_donor: boolean
          username: string
        }[]
      }
      get_public_profiles: {
        Args: { _ids: string[] }
        Returns: {
          avatar_url: string
          bio: string
          created_at: string
          display_name: string
          id: string
          is_donor: boolean
          username: string
        }[]
      }
      get_push_preferences: {
        Args: { _endpoint: string }
        Returns: {
          notify_announcements: boolean
          notify_live: boolean
          quiet_end: number
          quiet_start: number
          timezone: string
        }[]
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_admin: { Args: { _user_id: string }; Returns: boolean }
      is_creator: { Args: { _user_id: string }; Returns: boolean }
      owns_channel: {
        Args: { _channel_id: string; _user_id: string }
        Returns: boolean
      }
      search_public_profiles: {
        Args: { _limit?: number; _q: string }
        Returns: {
          avatar_url: string
          bio: string
          created_at: string
          display_name: string
          id: string
          is_donor: boolean
          username: string
        }[]
      }
      set_push_preferences: {
        Args: {
          _endpoint: string
          _notify_announcements: boolean
          _notify_live: boolean
          _quiet_end: number
          _quiet_start: number
          _timezone: string
        }
        Returns: boolean
      }
      tv_can: { Args: { _area: string; _uid: string }; Returns: boolean }
      username_available: { Args: { _username: string }; Returns: boolean }
    }
    Enums: {
      announcement_type:
        | "wedding"
        | "naming_ceremony"
        | "funeral"
        | "fundraiser"
        | "community_meeting"
        | "mosque_announcement"
        | "other"
      app_role:
        | "super_admin"
        | "content_admin"
        | "moderator"
        | "finance_admin"
        | "user"
        | "editor"
      content_status: "pending" | "approved" | "rejected" | "expired"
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
      announcement_type: [
        "wedding",
        "naming_ceremony",
        "funeral",
        "fundraiser",
        "community_meeting",
        "mosque_announcement",
        "other",
      ],
      app_role: [
        "super_admin",
        "content_admin",
        "moderator",
        "finance_admin",
        "user",
        "editor",
      ],
      content_status: ["pending", "approved", "rejected", "expired"],
    },
  },
} as const
