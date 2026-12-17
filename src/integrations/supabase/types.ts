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
    PostgrestVersion: "14.18"
  }
  public: {
    Tables: {
      ai_access_state: {
        Row: {
          message: string
          scope: string
          status: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          message: string
          scope: string
          status: number
          updated_at?: string
        }
        Update: {
          message?: string
          scope?: string
          status?: number
          updated_at?: string
        }
        Relationships: []
      }
      ai_conversations: {
        Row: {
          busy_until: string | null
          created_at: string
          id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          busy_until?: string | null
          created_at?: string
          id?: string
          user_id: string
        }
        Update: {
          busy_until?: string | null
          created_at?: string
          id?: string
          user_id?: string
        }
        Relationships: []
      }
      ai_messages: {
        Row: {
          conversation_id: string
          created_at: string
          id: string
          parts: NonNullable<Json>
          role: string
          ui_id: string
        }
        ComputedFields: never
        Insert: {
          conversation_id: string
          created_at?: string
          id?: string
          parts: NonNullable<Json>
          role: string
          ui_id: string
        }
        Update: {
          conversation_id?: string
          created_at?: string
          id?: string
          parts?: NonNullable<Json>
          role?: string
          ui_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ai_messages_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "ai_conversations"
            referencedColumns: ["id"]
          },
        ]
      }
      catalog_item_states: {
        Row: {
          item_key: string
          kind: string
          state: string
          updated_at: string
          updated_by: string
        }
        ComputedFields: never
        Insert: {
          item_key: string
          kind: string
          state: string
          updated_at?: string
          updated_by: string
        }
        Update: {
          item_key?: string
          kind?: string
          state?: string
          updated_at?: string
          updated_by?: string
        }
        Relationships: []
      }
      club_channel_members: {
        Row: {
          channel_id: string
          joined_at: string
          member_key: string
          role: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          channel_id: string
          joined_at?: string
          member_key: string
          role?: string
          user_id: string
        }
        Update: {
          channel_id?: string
          joined_at?: string
          member_key?: string
          role?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "club_channel_members_channel_id_fkey"
            columns: ["channel_id"]
            isOneToOne: false
            referencedRelation: "club_channels"
            referencedColumns: ["id"]
          },
        ]
      }
      club_channel_seeds: {
        Row: {
          club_id: string
          created_at: string
        }
        ComputedFields: never
        Insert: {
          club_id: string
          created_at?: string
        }
        Update: {
          club_id?: string
          created_at?: string
        }
        Relationships: []
      }
      club_channels: {
        Row: {
          club_id: string
          created_at: string
          created_by_key: string
          created_by_user: string | null
          id: string
          name: string
          position: number
          private: boolean
        }
        ComputedFields: never
        Insert: {
          club_id: string
          created_at?: string
          created_by_key?: string
          created_by_user?: string | null
          id?: string
          name: string
          position?: number
          private?: boolean
        }
        Update: {
          club_id?: string
          created_at?: string
          created_by_key?: string
          created_by_user?: string | null
          id?: string
          name?: string
          position?: number
          private?: boolean
        }
        Relationships: []
      }
      club_chat_reads: {
        Row: {
          channel: string
          club_id: string
          last_read_at: string
          member_key: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          channel?: string
          club_id: string
          last_read_at?: string
          member_key: string
          user_id: string
        }
        Update: {
          channel?: string
          club_id?: string
          last_read_at?: string
          member_key?: string
          user_id?: string
        }
        Relationships: []
      }
      club_levels: {
        Row: {
          club_id: string
          level: string
        }
        ComputedFields: never
        Insert: {
          club_id: string
          level: string
        }
        Update: {
          club_id?: string
          level?: string
        }
        Relationships: []
      }
      club_library_albums: {
        Row: {
          club_id: string
          cover_path: string
          editor_id: string
          editor_key: string
          event_id: string
          hidden: boolean
          title: string
        }
        ComputedFields: never
        Insert: {
          club_id: string
          cover_path?: string
          editor_id: string
          editor_key: string
          event_id: string
          hidden?: boolean
          title?: string
        }
        Update: {
          club_id?: string
          cover_path?: string
          editor_id?: string
          editor_key?: string
          event_id?: string
          hidden?: boolean
          title?: string
        }
        Relationships: []
      }
      club_library_photos: {
        Row: {
          club_id: string
          editor_id: string
          editor_key: string
          event_id: string | null
          hidden: boolean
          path: string
          post_id: string
        }
        ComputedFields: never
        Insert: {
          club_id: string
          editor_id: string
          editor_key: string
          event_id?: string | null
          hidden?: boolean
          path: string
          post_id: string
        }
        Update: {
          club_id?: string
          editor_id?: string
          editor_key?: string
          event_id?: string | null
          hidden?: boolean
          path?: string
          post_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "club_library_photos_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "club_posts"
            referencedColumns: ["id"]
          },
        ]
      }
      club_members: {
        Row: {
          club_id: string
          joined_at: string
          member_key: string
          muted: boolean
          role: string
          status: string
          title: string
          title_style: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          club_id: string
          joined_at?: string
          member_key?: string
          muted?: boolean
          role?: string
          status?: string
          title?: string
          title_style?: string
          user_id: string
        }
        Update: {
          club_id?: string
          joined_at?: string
          member_key?: string
          muted?: boolean
          role?: string
          status?: string
          title?: string
          title_style?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "club_members_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      club_messages: {
        Row: {
          attachment_kind: string | null
          attachment_name: string | null
          attachment_path: string | null
          channel_id: string | null
          club_id: string
          content: string
          created_at: string
          id: string
          sender_key: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          attachment_kind?: string | null
          attachment_name?: string | null
          attachment_path?: string | null
          channel_id?: string | null
          club_id: string
          content: string
          created_at?: string
          id?: string
          sender_key?: string
          user_id: string
        }
        Update: {
          attachment_kind?: string | null
          attachment_name?: string | null
          attachment_path?: string | null
          channel_id?: string | null
          club_id?: string
          content?: string
          created_at?: string
          id?: string
          sender_key?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "club_messages_channel_id_fkey"
            columns: ["channel_id"]
            isOneToOne: false
            referencedRelation: "club_channels"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "club_messages_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      club_post_likes: {
        Row: {
          club_id: string
          created_at: string
          liker_key: string
          post_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          club_id: string
          created_at?: string
          liker_key: string
          post_id: string
          user_id?: string
        }
        Update: {
          club_id?: string
          created_at?: string
          liker_key?: string
          post_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "club_post_likes_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "club_posts"
            referencedColumns: ["id"]
          },
        ]
      }
      club_post_replies: {
        Row: {
          author_key: string
          body: string
          club_id: string
          created_at: string
          id: string
          post_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          author_key: string
          body: string
          club_id: string
          created_at?: string
          id?: string
          post_id: string
          user_id?: string
        }
        Update: {
          author_key?: string
          body?: string
          club_id?: string
          created_at?: string
          id?: string
          post_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "club_post_replies_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "club_posts"
            referencedColumns: ["id"]
          },
        ]
      }
      club_posts: {
        Row: {
          announcement: boolean
          author_key: string
          body: string
          club_id: string
          created_at: string
          event_id: string | null
          id: string
          library_only: boolean
          photos: string[]
          title: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          announcement?: boolean
          author_key?: string
          body: string
          club_id: string
          created_at?: string
          event_id?: string | null
          id?: string
          library_only?: boolean
          photos?: string[]
          title: string
          user_id: string
        }
        Update: {
          announcement?: boolean
          author_key?: string
          body?: string
          club_id?: string
          created_at?: string
          event_id?: string | null
          id?: string
          library_only?: boolean
          photos?: string[]
          title?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "club_posts_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      club_registrations: {
        Row: {
          consent: boolean
          created_at: string
          email: string
          id: string
          name: string
          notes: string
          participant_age: number | null
          phone: string
          programme: string | null
          sport: string
        }
        ComputedFields: never
        Insert: {
          consent: boolean
          created_at?: string
          email: string
          id?: string
          name: string
          notes?: string
          participant_age?: number | null
          phone: string
          programme?: string | null
          sport: string
        }
        Update: {
          consent?: boolean
          created_at?: string
          email?: string
          id?: string
          name?: string
          notes?: string
          participant_age?: number | null
          phone?: string
          programme?: string | null
          sport?: string
        }
        Relationships: []
      }
      club_settings: {
        Row: {
          channels_disabled: boolean
          club_id: string
          community_cover_path: string
          community_logo_path: string
          join_mode: string
          members_can_create_channels: boolean
          members_can_host: boolean
          members_can_upload: boolean
          members_public: boolean
          public_browse: boolean
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          channels_disabled?: boolean
          club_id: string
          community_cover_path?: string
          community_logo_path?: string
          join_mode?: string
          members_can_create_channels?: boolean
          members_can_host?: boolean
          members_can_upload?: boolean
          members_public?: boolean
          public_browse?: boolean
          updated_at?: string
        }
        Update: {
          channels_disabled?: boolean
          club_id?: string
          community_cover_path?: string
          community_logo_path?: string
          join_mode?: string
          members_can_create_channels?: boolean
          members_can_host?: boolean
          members_can_upload?: boolean
          members_public?: boolean
          public_browse?: boolean
          updated_at?: string
        }
        Relationships: []
      }
      direct_messages: {
        Row: {
          attachment_kind: string | null
          attachment_name: string | null
          attachment_path: string | null
          content: string
          created_at: string
          delivered_at: string | null
          id: string
          read_at: string | null
          sender_key: string
          sender_user: string
          thread_id: string
        }
        ComputedFields: never
        Insert: {
          attachment_kind?: string | null
          attachment_name?: string | null
          attachment_path?: string | null
          content: string
          created_at?: string
          delivered_at?: string | null
          id?: string
          read_at?: string | null
          sender_key: string
          sender_user: string
          thread_id: string
        }
        Update: {
          attachment_kind?: string | null
          attachment_name?: string | null
          attachment_path?: string | null
          content?: string
          created_at?: string
          delivered_at?: string | null
          id?: string
          read_at?: string | null
          sender_key?: string
          sender_user?: string
          thread_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "direct_messages_thread_id_fkey"
            columns: ["thread_id"]
            isOneToOne: false
            referencedRelation: "direct_threads"
            referencedColumns: ["id"]
          },
        ]
      }
      direct_threads: {
        Row: {
          first_key: string
          first_user: string
          id: string
          second_key: string
          second_user: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          first_key: string
          first_user: string
          id?: string
          second_key: string
          second_user: string
          updated_at?: string
        }
        Update: {
          first_key?: string
          first_user?: string
          id?: string
          second_key?: string
          second_user?: string
          updated_at?: string
        }
        Relationships: []
      }
      event_registrations: {
        Row: {
          attendee_key: string
          checked_in_at: string | null
          created_at: string
          custom_fields: NonNullable<Json>
          event_id: string
          guests: number
          host_key: string
          host_user: string | null
          id: string
          name: string
          note: string
          phone: string
          status: string
          ticket_code: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          attendee_key: string
          checked_in_at?: string | null
          created_at?: string
          custom_fields?: NonNullable<Json>
          event_id: string
          guests?: number
          host_key?: string
          host_user?: string | null
          id?: string
          name: string
          note?: string
          phone?: string
          status?: string
          ticket_code: string
          user_id: string
        }
        Update: {
          attendee_key?: string
          checked_in_at?: string | null
          created_at?: string
          custom_fields?: NonNullable<Json>
          event_id?: string
          guests?: number
          host_key?: string
          host_user?: string | null
          id?: string
          name?: string
          note?: string
          phone?: string
          status?: string
          ticket_code?: string
          user_id?: string
        }
        Relationships: []
      }
      follows: {
        Row: {
          created_at: string
          followed_key: string
          follower_id: string
          follower_key: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          followed_key: string
          follower_id: string
          follower_key?: string
        }
        Update: {
          created_at?: string
          followed_key?: string
          follower_id?: string
          follower_key?: string
        }
        Relationships: [
          {
            foreignKeyName: "follows_follower_id_fkey"
            columns: ["follower_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      group_chat_members: {
        Row: {
          chat_id: string
          joined_at: string
          last_read_at: string
          member_key: string
          role: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          chat_id: string
          joined_at?: string
          last_read_at?: string
          member_key: string
          role?: string
          user_id: string
        }
        Update: {
          chat_id?: string
          joined_at?: string
          last_read_at?: string
          member_key?: string
          role?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "group_chat_members_chat_id_fkey"
            columns: ["chat_id"]
            isOneToOne: false
            referencedRelation: "group_chats"
            referencedColumns: ["id"]
          },
        ]
      }
      group_chat_messages: {
        Row: {
          attachment_kind: string | null
          attachment_name: string | null
          attachment_path: string | null
          chat_id: string
          content: string
          created_at: string
          id: string
          sender_key: string
          sender_user: string
        }
        ComputedFields: never
        Insert: {
          attachment_kind?: string | null
          attachment_name?: string | null
          attachment_path?: string | null
          chat_id: string
          content: string
          created_at?: string
          id?: string
          sender_key: string
          sender_user: string
        }
        Update: {
          attachment_kind?: string | null
          attachment_name?: string | null
          attachment_path?: string | null
          chat_id?: string
          content?: string
          created_at?: string
          id?: string
          sender_key?: string
          sender_user?: string
        }
        Relationships: [
          {
            foreignKeyName: "group_chat_messages_chat_id_fkey"
            columns: ["chat_id"]
            isOneToOne: false
            referencedRelation: "group_chats"
            referencedColumns: ["id"]
          },
        ]
      }
      group_chats: {
        Row: {
          avatar_path: string
          created_at: string
          created_by_key: string
          created_by_user: string
          event_id: string | null
          id: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          avatar_path?: string
          created_at?: string
          created_by_key: string
          created_by_user: string
          event_id?: string | null
          id?: string
          title: string
          updated_at?: string
        }
        Update: {
          avatar_path?: string
          created_at?: string
          created_by_key?: string
          created_by_user?: string
          event_id?: string | null
          id?: string
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      hosted_events: {
        Row: {
          club_id: string | null
          created_at: string
          details: NonNullable<Json>
          host_key: string
          id: string
          members_only: boolean
          owner_id: string
          published: boolean
        }
        ComputedFields: never
        Insert: {
          club_id?: string | null
          created_at?: string
          details: NonNullable<Json>
          host_key: string
          id?: string
          members_only?: boolean
          owner_id?: string
          published?: boolean
        }
        Update: {
          club_id?: string | null
          created_at?: string
          details?: NonNullable<Json>
          host_key?: string
          id?: string
          members_only?: boolean
          owner_id?: string
          published?: boolean
        }
        Relationships: []
      }
      managed_identities: {
        Row: {
          id: string
          name: string
          owner_id: string
          site_management: boolean
        }
        ComputedFields: never
        Insert: {
          id: string
          name: string
          owner_id: string
          site_management?: boolean
        }
        Update: {
          id?: string
          name?: string
          owner_id?: string
          site_management?: boolean
        }
        Relationships: []
      }
      managed_identity_profiles: {
        Row: {
          avatar_path: string
          bio: string
          identity_id: string
          label: string
          location: string
          name: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          avatar_path?: string
          bio?: string
          identity_id: string
          label?: string
          location?: string
          name: string
          updated_at?: string
        }
        Update: {
          avatar_path?: string
          bio?: string
          identity_id?: string
          label?: string
          location?: string
          name?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "managed_identity_profiles_identity_id_fkey"
            columns: ["identity_id"]
            isOneToOne: true
            referencedRelation: "managed_identities"
            referencedColumns: ["id"]
          },
        ]
      }
      managed_page_profiles: {
        Row: {
          avatar_path: string
          bio: string
          cover_path: string
          headline: string
          name: string
          page_key: string
          updated_at: string
          updated_by: string
        }
        ComputedFields: never
        Insert: {
          avatar_path?: string
          bio?: string
          cover_path?: string
          headline?: string
          name?: string
          page_key: string
          updated_at?: string
          updated_by?: string
        }
        Update: {
          avatar_path?: string
          bio?: string
          cover_path?: string
          headline?: string
          name?: string
          page_key?: string
          updated_at?: string
          updated_by?: string
        }
        Relationships: []
      }
      member_clubs: {
        Row: {
          address: string
          bio: string
          cover_path: string
          created_at: string
          hours: string
          id: string
          kind: string
          logo_path: string
          name: string
          owner_id: string
          owner_key: string | null
          region: string
          sport: string
        }
        ComputedFields: never
        Insert: {
          address?: string
          bio?: string
          cover_path?: string
          created_at?: string
          hours?: string
          id: string
          kind: string
          logo_path?: string
          name: string
          owner_id: string
          owner_key?: string | null
          region: string
          sport: string
        }
        Update: {
          address?: string
          bio?: string
          cover_path?: string
          created_at?: string
          hours?: string
          id?: string
          kind?: string
          logo_path?: string
          name?: string
          owner_id?: string
          owner_key?: string | null
          region?: string
          sport?: string
        }
        Relationships: []
      }
      member_notifications: {
        Row: {
          actor_key: string
          created_at: string
          id: string
          kind: string
          read_at: string | null
          recipient_key: string
          recipient_user: string
          target_id: string
        }
        ComputedFields: never
        Insert: {
          actor_key: string
          created_at?: string
          id?: string
          kind: string
          read_at?: string | null
          recipient_key: string
          recipient_user: string
          target_id: string
        }
        Update: {
          actor_key?: string
          created_at?: string
          id?: string
          kind?: string
          read_at?: string | null
          recipient_key?: string
          recipient_user?: string
          target_id?: string
        }
        Relationships: []
      }
      member_preferences: {
        Row: {
          availability: string
          content_interests: string[]
          skills: NonNullable<Json>
          sport_survey_at: string | null
          sport_survey_dismissed: boolean
          sports: string[]
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          availability?: string
          content_interests?: string[]
          skills?: NonNullable<Json>
          sport_survey_at?: string | null
          sport_survey_dismissed?: boolean
          sports?: string[]
          updated_at?: string
          user_id: string
        }
        Update: {
          availability?: string
          content_interests?: string[]
          skills?: NonNullable<Json>
          sport_survey_at?: string | null
          sport_survey_dismissed?: boolean
          sports?: string[]
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      post_comments: {
        Row: {
          actor_key: string
          content: string
          created_at: string
          id: string
          post_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          actor_key?: string
          content: string
          created_at?: string
          id?: string
          post_id: string
          user_id: string
        }
        Update: {
          actor_key?: string
          content?: string
          created_at?: string
          id?: string
          post_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "post_comments_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "post_comments_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      post_likes: {
        Row: {
          actor_key: string
          created_at: string
          post_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          actor_key?: string
          created_at?: string
          post_id: string
          user_id: string
        }
        Update: {
          actor_key?: string
          created_at?: string
          post_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "post_likes_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "post_likes_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      post_saves: {
        Row: {
          actor_key: string
          created_at: string
          post_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          actor_key?: string
          created_at?: string
          post_id: string
          user_id: string
        }
        Update: {
          actor_key?: string
          created_at?: string
          post_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "post_saves_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "post_saves_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      posts: {
        Row: {
          archived: boolean
          audio_name: string
          audio_path: string
          author_id: string
          author_key: string
          category: string
          content: string
          created_at: string
          id: string
          photos: string[]
          region: string
          sport: string
          tags: NonNullable<Json>
          video_path: string
          video_poster_path: string
        }
        ComputedFields: never
        Insert: {
          archived?: boolean
          audio_name?: string
          audio_path?: string
          author_id: string
          author_key?: string
          category?: string
          content?: string
          created_at?: string
          id?: string
          photos?: string[]
          region?: string
          sport?: string
          tags?: NonNullable<Json>
          video_path?: string
          video_poster_path?: string
        }
        Update: {
          archived?: boolean
          audio_name?: string
          audio_path?: string
          author_id?: string
          author_key?: string
          category?: string
          content?: string
          created_at?: string
          id?: string
          photos?: string[]
          region?: string
          sport?: string
          tags?: NonNullable<Json>
          video_path?: string
          video_poster_path?: string
        }
        Relationships: [
          {
            foreignKeyName: "posts_author_id_fkey"
            columns: ["author_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profile_album_items: {
        Row: {
          caption: string
          created_at: string
          hidden: boolean
          id: string
          owner_id: string
          path: string
          profile_key: string
          source_key: string
        }
        ComputedFields: never
        Insert: {
          caption?: string
          created_at?: string
          hidden?: boolean
          id?: string
          owner_id: string
          path?: string
          profile_key: string
          source_key: string
        }
        Update: {
          caption?: string
          created_at?: string
          hidden?: boolean
          id?: string
          owner_id?: string
          path?: string
          profile_key?: string
          source_key?: string
        }
        Relationships: []
      }
      profile_details: {
        Row: {
          details: NonNullable<Json>
          kind: string
          owner_id: string
          profile_key: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          details?: NonNullable<Json>
          kind?: string
          owner_id: string
          profile_key: string
          updated_at?: string
        }
        Update: {
          details?: NonNullable<Json>
          kind?: string
          owner_id?: string
          profile_key?: string
          updated_at?: string
        }
        Relationships: []
      }
      profile_privacy: {
        Row: {
          clubs: string
          followers: string
          following: string
          owner_id: string
          profile_key: string
          sessions: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          clubs?: string
          followers?: string
          following?: string
          owner_id: string
          profile_key: string
          sessions?: string
          updated_at?: string
        }
        Update: {
          clubs?: string
          followers?: string
          following?: string
          owner_id?: string
          profile_key?: string
          sessions?: string
          updated_at?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_path: string
          bio: string
          id: string
          label: string
          location: string
          name: string
          onboarding_complete: boolean
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          avatar_path?: string
          bio?: string
          id: string
          label?: string
          location?: string
          name?: string
          onboarding_complete?: boolean
          updated_at?: string
        }
        Update: {
          avatar_path?: string
          bio?: string
          id?: string
          label?: string
          location?: string
          name?: string
          onboarding_complete?: boolean
          updated_at?: string
        }
        Relationships: []
      }
      saved_seed_posts: {
        Row: {
          actor_key: string
          post_key: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          actor_key?: string
          post_key: string
          user_id: string
        }
        Update: {
          actor_key?: string
          post_key?: string
          user_id?: string
        }
        Relationships: []
      }
      seed_post_likes: {
        Row: {
          actor_key: string
          author_key: string
          created_at: string
          post_key: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          actor_key?: string
          author_key: string
          created_at?: string
          post_key: string
          user_id?: string
        }
        Update: {
          actor_key?: string
          author_key?: string
          created_at?: string
          post_key?: string
          user_id?: string
        }
        Relationships: []
      }
      seed_post_overrides: {
        Row: {
          archived: boolean
          author_key: string
          content: string | null
          deleted: boolean
          owner_id: string
          post_key: string
        }
        ComputedFields: never
        Insert: {
          archived?: boolean
          author_key: string
          content?: string | null
          deleted?: boolean
          owner_id: string
          post_key: string
        }
        Update: {
          archived?: boolean
          author_key?: string
          content?: string | null
          deleted?: boolean
          owner_id?: string
          post_key?: string
        }
        Relationships: []
      }
      shop_products: {
        Row: {
          created_at: string
          description: string
          id: string
          owner_id: string
          photo_path: string
          photo_paths: string[]
          price: number
          seller_key: string
          title: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string
          id?: string
          owner_id?: string
          photo_path?: string
          photo_paths?: string[]
          price: number
          seller_key: string
          title: string
        }
        Update: {
          created_at?: string
          description?: string
          id?: string
          owner_id?: string
          photo_path?: string
          photo_paths?: string[]
          price?: number
          seller_key?: string
          title?: string
        }
        Relationships: []
      }
      store_orders: {
        Row: {
          buyer_id: string
          created_at: string
          delivery_address: NonNullable<Json>
          id: string
          items: NonNullable<Json>
          order_number: string
          seller_id: string
          status: string
          subtotal: number
          tracking_number: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          buyer_id: string
          created_at?: string
          delivery_address: NonNullable<Json>
          id?: string
          items?: NonNullable<Json>
          order_number: string
          seller_id: string
          status?: string
          subtotal: number
          tracking_number?: string | null
          updated_at?: string
        }
        Update: {
          buyer_id?: string
          created_at?: string
          delivery_address?: NonNullable<Json>
          id?: string
          items?: NonNullable<Json>
          order_number?: string
          seller_id?: string
          status?: string
          subtotal?: number
          tracking_number?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      store_user_data: {
        Row: {
          payload: NonNullable<Json>
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          payload?: NonNullable<Json>
          updated_at?: string
          user_id: string
        }
        Update: {
          payload?: NonNullable<Json>
          updated_at?: string
          user_id?: string
        }
        Relationships: []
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
      acquire_ai_conversation: { Args: { owner: string }; Returns: string }
      add_group_members: {
        Args: { chat: string; identity_key: string; members: string[] }
        Returns: number
      }
      can_host_club_event: { Args: { _club: string }; Returns: boolean }
      can_manage_club_events: { Args: { _club: string }; Returns: boolean }
      can_post_club_channel: {
        Args: { _channel: string; _club: string; _key: string }
        Returns: boolean
      }
      can_read_club_channel: { Args: { _channel: string }; Returns: boolean }
      can_use_chat_identity: {
        Args: { identity_key: string }
        Returns: boolean
      }
      can_view_profile_list: {
        Args: { _list: string; _profile: string }
        Returns: boolean
      }
      club_channel_role: { Args: { _channel: string }; Returns: string }
      club_is_browsable: { Args: { _club: string }; Returns: boolean }
      create_group_chat: {
        Args: { creator: string; members: string[]; title: string }
        Returns: string
      }
      ensure_club_channels: { Args: { _club: string }; Returns: undefined }
      ensure_event_chat: {
        Args: { _event: string; _title: string }
        Returns: string
      }
      group_role_as: { Args: { _chat: string; _key: string }; Returns: string }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      identity_owner: { Args: { identity_key: string }; Returns: string }
      is_active_managed_identity: {
        Args: { _identity: string }
        Returns: boolean
      }
      is_catalog_item_hidden: { Args: { _key: string }; Returns: boolean }
      is_channel_member: { Args: { _channel: string }; Returns: boolean }
      is_club_manager: { Args: { _club: string }; Returns: boolean }
      is_club_manager_as: {
        Args: { _club: string; _key: string }
        Returns: boolean
      }
      is_club_member: { Args: { _club: string }; Returns: boolean }
      is_club_member_as: {
        Args: { _club: string; _key: string }
        Returns: boolean
      }
      is_club_moderator: { Args: { _club: string }; Returns: boolean }
      is_club_moderator_as: {
        Args: { _club: string; _key: string }
        Returns: boolean
      }
      is_displayed_managed_avatar: {
        Args: { object_name: string }
        Returns: boolean
      }
      is_displayed_page_image: {
        Args: { object_name: string }
        Returns: boolean
      }
      is_group_chat_folder_member: {
        Args: { _folder: string }
        Returns: boolean
      }
      is_group_chat_member: { Args: { _chat: string }; Returns: boolean }
      is_group_chat_member_as: {
        Args: { _chat: string; _key: string }
        Returns: boolean
      }
      is_justin_managed_page: { Args: { page_key: string }; Returns: boolean }
      is_published_post_media: {
        Args: { object_name: string }
        Returns: boolean
      }
      mark_club_chat_read: {
        Args: { _channel?: string; _club: string; identity_key: string }
        Returns: undefined
      }
      mark_direct_messages_delivered: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      mark_direct_thread_read: {
        Args: { identity_key: string; thread: string }
        Returns: undefined
      }
      mark_group_chat_read: {
        Args: { chat: string; identity_key: string }
        Returns: undefined
      }
      mark_visible_direct_messages_read: {
        Args: { identity_key: string; message_ids: string[]; thread: string }
        Returns: undefined
      }
      open_direct_thread: {
        Args: { recipient: string; sender: string }
        Returns: string
      }
      profile_club_titles: {
        Args: { profile_key: string }
        Returns: {
          club_id: string
          title: string
          title_style: string
        }[]
      }
      profile_clubs: {
        Args: { profile_key: string }
        Returns: {
          club_id: string
        }[]
      }
      profile_follow_counts: {
        Args: { profile_key: string }
        Returns: {
          followers: number
          following: number
        }[]
      }
      profile_follow_keys: {
        Args: { direction: string; profile_key: string }
        Returns: {
          key: string
        }[]
      }
      profile_list_privacy: {
        Args: { _key: string }
        Returns: {
          clubs: string
          followers: string
          following: string
          sessions: string
        }[]
      }
      promote_event_waitlist: {
        Args: { _event: string; _spots: number }
        Returns: number
      }
      public_catalog_states: {
        Args: Record<PropertyKey, never>
        Returns: {
          item_key: string
          state: string
        }[]
      }
      public_profile_details: {
        Args: { _key: string }
        Returns: {
          details: Json
          updated_at: string
        }[]
      }
      public_seed_post_states: {
        Args: Record<PropertyKey, never>
        Returns: {
          content: string
          hidden: boolean
          post_key: string
        }[]
      }
      read_member_notification: {
        Args: { identity_key: string; notification_id: string }
        Returns: undefined
      }
      read_member_notifications: {
        Args: { identity_key: string }
        Returns: undefined
      }
      remove_group_member: {
        Args: { chat: string; identity_key: string; member: string }
        Returns: undefined
      }
      set_club_mute: {
        Args: { _club: string; _muted: boolean; identity_key: string }
        Returns: undefined
      }
      transfer_club_ownership: {
        Args: { _club: string; _new_key: string; identity_key: string }
        Returns: undefined
      }
      transfer_group_ownership: {
        Args: { chat: string; identity_key: string; new_owner: string }
        Returns: undefined
      }
      update_group_chat: {
        Args: {
          chat: string
          identity_key: string
          new_avatar: string
          new_title: string
        }
        Returns: undefined
      }
      valid_channel_invite: {
        Args: { _channel: string; _key: string; _user: string }
        Returns: boolean
      }
      valid_forum_photos: {
        Args: { _club: string; _photos: string[]; _user: string }
        Returns: boolean
      }
      valid_post_media_paths: {
        Args: { audio: string; owner: string; photos: string[]; video: string }
        Returns: boolean
      }
      valid_product_photos: {
        Args: { _owner: string; _paths: string[] }
        Returns: boolean
      }
    }
    Enums: {
      app_role: "admin" | "user"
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
      app_role: ["admin", "user"],
    },
  },
} as const
