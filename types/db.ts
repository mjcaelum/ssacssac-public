// 생성 파일: Supabase MCP generate_typescript_types (project fffgddejdpqhaqnwzifw). 손으로 고치지 않는다.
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
      ad_banners: {
        Row: {
          created_at: string
          enabled: boolean
          ends_on: string
          id: string
          image_path: string
          large_text: string
          link_url: string
          small_text: string
          sort_order: number
          starts_on: string
        }
        Insert: {
          created_at?: string
          enabled?: boolean
          ends_on: string
          id?: string
          image_path: string
          large_text: string
          link_url: string
          small_text: string
          sort_order?: number
          starts_on: string
        }
        Update: {
          created_at?: string
          enabled?: boolean
          ends_on?: string
          id?: string
          image_path?: string
          large_text?: string
          link_url?: string
          small_text?: string
          sort_order?: number
          starts_on?: string
        }
        Relationships: []
      }
      admins: {
        Row: {
          created_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          user_id?: string
        }
        Relationships: []
      }
      app_settings: {
        Row: {
          contact: string | null
          id: boolean
          apply_url: string | null
          privacy_url: string | null
          terms_url: string | null
          updated_at: string
        }
        Insert: {
          contact?: string | null
          id?: boolean
          apply_url?: string | null
          privacy_url?: string | null
          terms_url?: string | null
          updated_at?: string
        }
        Update: {
          contact?: string | null
          id?: boolean
          apply_url?: string | null
          privacy_url?: string | null
          terms_url?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      applications: {
        Row: {
          applied_at: string
          created_at: string
          id: string
          name: string
          phone: string
          preparing_at: string | null
          received_at: string | null
          season_id: string
          shipped_at: string | null
          species_id: string | null
          stage: string
          user_id: string | null
        }
        Insert: {
          applied_at?: string
          created_at?: string
          id?: string
          name: string
          phone: string
          preparing_at?: string | null
          received_at?: string | null
          season_id: string
          shipped_at?: string | null
          species_id?: string | null
          stage?: string
          user_id?: string | null
        }
        Update: {
          applied_at?: string
          created_at?: string
          id?: string
          name?: string
          phone?: string
          preparing_at?: string | null
          received_at?: string | null
          season_id?: string
          shipped_at?: string | null
          species_id?: string | null
          stage?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "applications_season_id_fkey"
            columns: ["season_id"]
            isOneToOne: false
            referencedRelation: "seasons"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "applications_species_id_fkey"
            columns: ["species_id"]
            isOneToOne: false
            referencedRelation: "plant_species"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "applications_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      cheers: {
        Row: {
          created_at: string
          post_id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          post_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          post_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "cheers_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cheers_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      comments: {
        Row: {
          body: string
          created_at: string
          id: string
          post_id: string
          user_id: string
        }
        Insert: {
          body: string
          created_at?: string
          id?: string
          post_id: string
          user_id: string
        }
        Update: {
          body?: string
          created_at?: string
          id?: string
          post_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "comments_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "comments_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      eco_activities: {
        Row: {
          apply_url: string
          capacity: number | null
          created_at: string
          id: string
          image_path: string | null
          intro: string
          place: string | null
          recruit_end: string | null
          recruit_start: string
          starts_on: string | null
          time_label: string | null
          title: string
          visible: boolean
        }
        Insert: {
          apply_url: string
          capacity?: number | null
          created_at?: string
          id?: string
          image_path?: string | null
          intro?: string
          place?: string | null
          recruit_end?: string | null
          recruit_start: string
          starts_on?: string | null
          time_label?: string | null
          title: string
          visible?: boolean
        }
        Update: {
          apply_url?: string
          capacity?: number | null
          created_at?: string
          id?: string
          image_path?: string | null
          intro?: string
          place?: string | null
          recruit_end?: string | null
          recruit_start?: string
          starts_on?: string | null
          time_label?: string | null
          title?: string
          visible?: boolean
        }
        Relationships: []
      }
      eco_participations: {
        Row: {
          activity_id: string
          applied_at: string | null // CSV로 확인만 된 행은 null
          confirm_method: string | null
          confirmed_at: string | null
          created_at: string
          group_id: string | null
          user_id: string
        }
        Insert: {
          activity_id: string
          applied_at?: string | null
          confirm_method?: string | null
          confirmed_at?: string | null
          created_at?: string
          group_id?: string | null
          user_id: string
        }
        Update: {
          activity_id?: string
          applied_at?: string | null
          confirm_method?: string | null
          confirmed_at?: string | null
          created_at?: string
          group_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "eco_participations_activity_id_fkey"
            columns: ["activity_id"]
            isOneToOne: false
            referencedRelation: "eco_activities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "eco_participations_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "groups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "eco_participations_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      group_bans: {
        Row: {
          created_at: string
          group_id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          group_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          group_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "group_bans_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "groups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "group_bans_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      group_boards: {
        Row: {
          group_id: string
          id: string
          is_greeting: boolean
          kind: string
          name: string
          sort_order: number
        }
        Insert: {
          group_id: string
          id?: string
          is_greeting?: boolean
          kind: string
          name: string
          sort_order?: number
        }
        Update: {
          group_id?: string
          id?: string
          is_greeting?: boolean
          kind?: string
          name?: string
          sort_order?: number
        }
        Relationships: [
          {
            foreignKeyName: "group_boards_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "groups"
            referencedColumns: ["id"]
          },
        ]
      }
      group_comments: {
        Row: {
          body: string
          created_at: string
          id: string
          post_id: string
          user_id: string
        }
        Insert: {
          body: string
          created_at?: string
          id?: string
          post_id: string
          user_id: string
        }
        Update: {
          body?: string
          created_at?: string
          id?: string
          post_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "group_comments_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "group_posts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "group_comments_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      group_members: {
        Row: {
          group_id: string
          joined_at: string
          last_seen_at: string
          user_id: string
        }
        Insert: {
          group_id: string
          joined_at?: string
          last_seen_at?: string
          user_id: string
        }
        Update: {
          group_id?: string
          joined_at?: string
          last_seen_at?: string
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
          {
            foreignKeyName: "group_members_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      group_post_cheers: {
        Row: {
          created_at: string
          post_id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          post_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          post_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "group_post_cheers_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "group_posts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "group_post_cheers_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      group_posts: {
        Row: {
          board_id: string | null
          body: string
          cheer_count: number
          comment_count: number
          created_at: string
          edited_at: string | null
          group_id: string
          id: string
          photo_paths: string[]
          user_id: string
        }
        Insert: {
          board_id?: string | null
          body: string
          cheer_count?: number
          comment_count?: number
          created_at?: string
          edited_at?: string | null
          group_id: string
          id?: string
          photo_paths?: string[]
          user_id: string
        }
        Update: {
          board_id?: string | null
          body?: string
          cheer_count?: number
          comment_count?: number
          created_at?: string
          edited_at?: string | null
          group_id?: string
          id?: string
          photo_paths?: string[]
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "group_posts_board_id_fkey"
            columns: ["board_id"]
            isOneToOne: false
            referencedRelation: "group_boards"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "group_posts_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "groups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "group_posts_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      groups: {
        Row: {
          activity_id: string | null
          capacity: number
          closed_at: string | null
          cover_crop: Json | null
          cover_path: string
          created_at: string
          hidden_at: string | null
          id: string
          intro: string
          last_post_at: string | null
          leader_id: string
          member_count: number
          name: string
          post_count: number
          sort_at: string // 생성 열 coalesce(last_post_at, created_at)
          species_id: string
          status: string
        }
        Insert: {
          activity_id?: string | null
          capacity?: number
          closed_at?: string | null
          cover_crop?: Json | null
          cover_path: string
          created_at?: string
          hidden_at?: string | null
          id?: string
          intro: string
          last_post_at?: string | null
          leader_id: string
          member_count?: number
          name: string
          post_count?: number
          species_id: string
          status?: string
        }
        Update: {
          activity_id?: string | null
          capacity?: number
          closed_at?: string | null
          cover_crop?: Json | null
          cover_path?: string
          created_at?: string
          hidden_at?: string | null
          id?: string
          intro?: string
          last_post_at?: string | null
          leader_id?: string
          member_count?: number
          name?: string
          post_count?: number
          species_id?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "groups_activity_fk"
            columns: ["activity_id"]
            isOneToOne: false
            referencedRelation: "eco_activities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "groups_leader_id_fkey"
            columns: ["leader_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "groups_species_id_fkey"
            columns: ["species_id"]
            isOneToOne: false
            referencedRelation: "plant_species"
            referencedColumns: ["id"]
          },
        ]
      }
      reports: {
        Row: {
          created_at: string
          group_id: string | null
          id: string
          reason: string
          reporter_id: string
          resolved_at: string | null
          target_id: string
          target_type: string
        }
        Insert: {
          created_at?: string
          group_id?: string | null
          id?: string
          reason: string
          reporter_id: string
          resolved_at?: string | null
          target_id: string
          target_type: string
        }
        Update: {
          created_at?: string
          group_id?: string | null
          id?: string
          reason?: string
          reporter_id?: string
          resolved_at?: string | null
          target_id?: string
          target_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "reports_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "groups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reports_reporter_id_fkey"
            columns: ["reporter_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      letter_checks: {
        Row: {
          created_at: string
          item_index: number
          season_id: string
          user_id: string
          week: number
        }
        Insert: {
          created_at?: string
          item_index: number
          season_id: string
          user_id: string
          week: number
        }
        Update: {
          created_at?: string
          item_index?: number
          season_id?: string
          user_id?: string
          week?: number
        }
        Relationships: [
          {
            foreignKeyName: "letter_checks_season_id_fkey"
            columns: ["season_id"]
            isOneToOne: false
            referencedRelation: "seasons"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "letter_checks_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      neighbor_bookmarks: {
        Row: {
          created_at: string
          target_id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          target_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          target_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "neighbor_bookmarks_target_id_fkey"
            columns: ["target_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "neighbor_bookmarks_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          actor_id: string | null
          comment_id: string | null
          created_at: string
          group_comment_id: string | null
          group_id: string | null
          group_post_id: string | null
          id: string
          post_id: string | null
          read_at: string | null
          stage: string | null
          type: string
          user_id: string
        }
        Insert: {
          actor_id?: string | null
          comment_id?: string | null
          created_at?: string
          group_comment_id?: string | null
          group_id?: string | null
          group_post_id?: string | null
          id?: string
          post_id?: string | null
          read_at?: string | null
          stage?: string | null
          type: string
          user_id: string
        }
        Update: {
          actor_id?: string | null
          comment_id?: string | null
          created_at?: string
          group_comment_id?: string | null
          group_id?: string | null
          group_post_id?: string | null
          id?: string
          post_id?: string | null
          read_at?: string | null
          stage?: string | null
          type?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notifications_actor_id_fkey"
            columns: ["actor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notifications_comment_id_fkey"
            columns: ["comment_id"]
            isOneToOne: false
            referencedRelation: "comments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notifications_group_comment_id_fkey"
            columns: ["group_comment_id"]
            isOneToOne: false
            referencedRelation: "group_comments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notifications_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "groups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notifications_group_post_id_fkey"
            columns: ["group_post_id"]
            isOneToOne: false
            referencedRelation: "group_posts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notifications_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "posts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notifications_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      plant_species: {
        Row: {
          created_at: string
          id: string
          image_path: string | null
          name: string
          soil: string | null
          source: string
          sunlight: string | null
          temp_max: number | null
          temp_min: number | null
          updated_at: string
          water_interval_days: number
          winter_min: number | null
        }
        Insert: {
          created_at?: string
          id?: string
          image_path?: string | null
          name: string
          soil?: string | null
          source?: string
          sunlight?: string | null
          temp_max?: number | null
          temp_min?: number | null
          updated_at?: string
          water_interval_days: number
          winter_min?: number | null
        }
        Update: {
          created_at?: string
          id?: string
          image_path?: string | null
          name?: string
          soil?: string | null
          source?: string
          sunlight?: string | null
          temp_max?: number | null
          temp_min?: number | null
          updated_at?: string
          water_interval_days?: number
          winter_min?: number | null
        }
        Relationships: []
      }
      plants: {
        Row: {
          created_at: string
          custom_species: string | null
          id: string
          location: string
          nickname: string
          photo_path: string | null
          seed_season_id: string | null
          snoozed_to: string | null
          species_id: string | null
          started_on: string
          user_id: string
          water_interval_days: number | null
        }
        Insert: {
          created_at?: string
          custom_species?: string | null
          id?: string
          location?: string
          nickname: string
          photo_path?: string | null
          seed_season_id?: string | null
          snoozed_to?: string | null
          species_id?: string | null
          started_on: string
          user_id: string
          water_interval_days?: number | null
        }
        Update: {
          created_at?: string
          custom_species?: string | null
          id?: string
          location?: string
          nickname?: string
          photo_path?: string | null
          seed_season_id?: string | null
          snoozed_to?: string | null
          species_id?: string | null
          started_on?: string
          user_id?: string
          water_interval_days?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "plants_seed_season_id_fkey"
            columns: ["seed_season_id"]
            isOneToOne: false
            referencedRelation: "seasons"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "plants_species_id_fkey"
            columns: ["species_id"]
            isOneToOne: false
            referencedRelation: "plant_species"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "plants_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      posts: {
        Row: {
          body: string
          cheer_count: number
          comment_count: number
          created_at: string
          edited_at: string | null
          hidden_at: string | null
          id: string
          is_private: boolean
          photo_paths: string[]
          plant_id: string | null
          plant_name: string
          seed_season_id: string | null
          species_label: string | null
          user_id: string
        }
        Insert: {
          body?: string
          cheer_count?: number
          comment_count?: number
          created_at?: string
          edited_at?: string | null
          hidden_at?: string | null
          id?: string
          is_private?: boolean
          photo_paths: string[]
          plant_id?: string | null
          plant_name: string
          seed_season_id?: string | null
          species_label?: string | null
          user_id: string
        }
        Update: {
          body?: string
          cheer_count?: number
          comment_count?: number
          created_at?: string
          edited_at?: string | null
          hidden_at?: string | null
          id?: string
          is_private?: boolean
          photo_paths?: string[]
          plant_id?: string | null
          plant_name?: string
          seed_season_id?: string | null
          species_label?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "posts_plant_id_fkey"
            columns: ["plant_id"]
            isOneToOne: false
            referencedRelation: "plants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "posts_seed_season_id_fkey"
            columns: ["seed_season_id"]
            isOneToOne: false
            referencedRelation: "seasons"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "posts_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          applicant_agreed_at: string | null
          applicant_name: string | null
          avatar_path: string | null
          created_at: string
          id: string
          first_mission: Json
          onboarded_at: string | null
          nickname: string
          phone: string | null
          push_delivery: boolean
          push_water: boolean
          region_code: string | null
          water_push_sent_on: string | null
        }
        Insert: {
          applicant_agreed_at?: string | null
          applicant_name?: string | null
          avatar_path?: string | null
          created_at?: string
          id: string
          first_mission?: Json
          onboarded_at?: string | null
          nickname: string
          phone?: string | null
          push_delivery?: boolean
          push_water?: boolean
          region_code?: string | null
          water_push_sent_on?: string | null
        }
        Update: {
          applicant_agreed_at?: string | null
          applicant_name?: string | null
          avatar_path?: string | null
          created_at?: string
          id?: string
          first_mission?: Json
          onboarded_at?: string | null
          nickname?: string
          phone?: string | null
          push_delivery?: boolean
          push_water?: boolean
          region_code?: string | null
          water_push_sent_on?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "profiles_region_code_fkey"
            columns: ["region_code"]
            isOneToOne: false
            referencedRelation: "regions"
            referencedColumns: ["code"]
          },
        ]
      }
      push_tokens: {
        Row: {
          platform: string
          token: string
          updated_at: string
          user_id: string
        }
        Insert: {
          platform: string
          token: string
          updated_at?: string
          user_id: string
        }
        Update: {
          platform?: string
          token?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "push_tokens_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      regions: {
        Row: {
          code: string
          nx: number
          ny: number
          sido: string
          sigungu: string
        }
        Insert: {
          code: string
          nx: number
          ny: number
          sido: string
          sigungu: string
        }
        Update: {
          code?: string
          nx?: number
          ny?: number
          sido?: string
          sigungu?: string
        }
        Relationships: []
      }
      season_weeks: {
        Row: {
          care_text: string | null
          guide_body: string | null
          guide_title: string | null
          guide_todos: string[]
          greeting: string | null
          season_id: string
          updated_at: string
          week: number
          write_hint: string | null
        }
        Insert: {
          care_text?: string | null
          guide_body?: string | null
          guide_title?: string | null
          guide_todos?: string[]
          greeting?: string | null
          season_id: string
          updated_at?: string
          week: number
          write_hint?: string | null
        }
        Update: {
          care_text?: string | null
          guide_body?: string | null
          guide_title?: string | null
          guide_todos?: string[]
          greeting?: string | null
          season_id?: string
          updated_at?: string
          week?: number
          write_hint?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "season_weeks_season_id_fkey"
            columns: ["season_id"]
            isOneToOne: false
            referencedRelation: "seasons"
            referencedColumns: ["id"]
          },
        ]
      }
      seasons: {
        Row: {
          apply_url: string
          contact: string | null
          created_at: string
          id: string
          letter_greeting_empty: string | null
          letter_greeting_env: string | null
          number: number
          recruit_end: string
          recruit_start: string
          species_id: string
          start_date: string
        }
        Insert: {
          apply_url: string
          contact?: string | null
          created_at?: string
          id?: string
          letter_greeting_empty?: string | null
          letter_greeting_env?: string | null
          number: number
          recruit_end: string
          recruit_start: string
          species_id: string
          start_date: string
        }
        Update: {
          apply_url?: string
          contact?: string | null
          created_at?: string
          id?: string
          letter_greeting_empty?: string | null
          letter_greeting_env?: string | null
          number?: number
          recruit_end?: string
          recruit_start?: string
          species_id?: string
          start_date?: string
        }
        Relationships: [
          {
            foreignKeyName: "seasons_species_id_fkey"
            columns: ["species_id"]
            isOneToOne: false
            referencedRelation: "plant_species"
            referencedColumns: ["id"]
          },
        ]
      }
      watering_logs: {
        Row: {
          created_at: string
          id: string
          plant_id: string
          watered_on: string
        }
        Insert: {
          created_at?: string
          id?: string
          plant_id: string
          watered_on: string
        }
        Update: {
          created_at?: string
          id?: string
          plant_id?: string
          watered_on?: string
        }
        Relationships: [
          {
            foreignKeyName: "watering_logs_plant_id_fkey"
            columns: ["plant_id"]
            isOneToOne: false
            referencedRelation: "plants"
            referencedColumns: ["id"]
          },
        ]
      }
      weather_daily: {
        Row: {
          date: string
          fetched_at: string
          region_code: string
          tmax: number | null
          tmin: number | null
        }
        Insert: {
          date: string
          fetched_at?: string
          region_code: string
          tmax?: number | null
          tmin?: number | null
        }
        Update: {
          date?: string
          fetched_at?: string
          region_code?: string
          tmax?: number | null
          tmin?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "weather_daily_region_code_fkey"
            columns: ["region_code"]
            isOneToOne: false
            referencedRelation: "regions"
            referencedColumns: ["code"]
          },
        ]
      }
      weekly_banner_taps: {
        Row: {
          created_at: string
          season_id: string
          user_id: string
          week: number
        }
        Insert: {
          created_at?: string
          season_id: string
          user_id: string
          week: number
        }
        Update: {
          created_at?: string
          season_id?: string
          user_id?: string
          week?: number
        }
        Relationships: [
          {
            foreignKeyName: "weekly_banner_taps_season_id_fkey"
            columns: ["season_id"]
            isOneToOne: false
            referencedRelation: "seasons"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "weekly_banner_taps_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      profile_cards: {
        Row: {
          avatar_path: string | null
          id: string | null
          nickname: string | null
        }
        Relationships: []
      }
    }
    Functions: {
      admin_set_post_hidden: { Args: { hidden: boolean; pid: string }; Returns: boolean }
      reported_posts_admin: {
        Args: { p_after_at?: string; p_after_count?: number; p_after_id?: string; p_limit?: number; p_q?: string }
        Returns: { created_at: string; id: string; report_count: number }[]
      }
      activity_applied_counts: {
        Args: { ids: string[] }
        Returns: { activity_id: string; applied_count: number }[]
      }
      activity_going_count: {
        Args: { p_activity_id: string; p_group_id: string }
        Returns: { going_count: number; sample_user_ids: string[] | null }[] // 0명이면 null
      }
      activity_is_open: { Args: { aid: string }; Returns: boolean }
      can_read_group: { Args: { gid: string }; Returns: boolean }
      close_group: { Args: { gid: string }; Returns: undefined }
      create_group: {
        Args: {
          p_capacity: number
          p_cover_crop?: Json
          p_cover_path: string
          p_intro: string
          p_name: string
          p_species_id: string
        }
        Returns: string
      }
      is_group_leader: { Args: { gid: string }; Returns: boolean }
      is_group_member: { Args: { gid: string }; Returns: boolean }
      join_group: { Args: { gid: string }; Returns: string }
      leave_group: { Args: { gid: string }; Returns: undefined }
      my_groups: {
        Args: { p_after_at?: string; p_after_id?: string; p_limit?: number; p_open_only?: boolean }
        Returns: {
          activity_id: string | null // 생성기는 null을 뺀다
          capacity: number
          cover_crop: Json | null // 생성기는 null을 뺀다
          cover_path: string
          id: string
          intro: string
          last_post_at: string | null
          member_count: number
          name: string
          new_count: number
          sort_at: string
          species_name: string
          status: string
        }[]
      }
      closed_groups_due: { Args: never; Returns: { group_id: string; paths: string[] }[] }
      purge_closed_group: { Args: { gid: string }; Returns: boolean }
      is_group_open: { Args: { gid: string }; Returns: boolean }
      group_post_open: { Args: { pid: string }; Returns: boolean }
      my_activities: {
        Args: { p_after_id?: string; p_after_on?: string; p_limit?: number }
        Returns: {
          activity_id: string
          confirmed_at: string | null
          image_path: string | null
          sort_on: string
          starts_on: string | null
          title: string
        }[]
      }
      mark_activity_applied: { Args: { aid: string; gid: string | null }; Returns: undefined }
      save_watering_days: { Args: { p_add: string[]; p_remove: string[]; pid: string }; Returns: undefined }
      set_first_mission: { Args: { patch: Json }; Returns: Json }
      remove_member: { Args: { gid: string; uid: string }; Returns: undefined }
      touch_group: { Args: { gid: string }; Returns: undefined }
      transfer_leader: { Args: { gid: string; uid: string }; Returns: undefined }
      bookmarked_neighbors: {
        Args: { p_after_at?: string; p_after_id?: string; p_limit?: number }
        Returns: {
          avatar_path: string | null
          id: string
          last_post_at: string | null // 생성기는 null을 빼지만 공개 글이 없으면 null
          nickname: string
          participating: boolean
        }[]
      }
      feed_posts: {
        Args: {
          p_after_at?: string
          p_after_cheer?: number
          p_after_id?: string
          p_limit?: number
          p_season?: string
          p_since?: string
          p_sort?: string
          p_species?: string
          p_user?: string
          p_week?: number
        }
        Returns: {
          body: string
          cheer_count: number
          comment_count: number
          created_at: string
          edited_at: string | null
          hidden_at: string | null
          id: string
          is_private: boolean
          photo_paths: string[]
          plant_id: string | null
          plant_name: string
          seed_season_id: string | null
          species_label: string | null
          user_id: string
        }[]
        SetofOptions: {
          from: "*"
          to: "posts"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      feed_species_labels: { Args: { p_q?: string }; Returns: string[] }
      free_plant_nickname: { Args: { base: string; uid: string }; Returns: string }
      home_news: {
        Args: { p_limit?: number }
        Returns: {
          actor_id: string
          at: string
          kind: string
          label: string | null // 생성 결과는 string. post_id는 plant 줄에서 null
          post_id: string | null
        }[]
      }
      is_admin: { Args: never; Returns: boolean }
      is_current_participant: { Args: { uid: string }; Returns: boolean }
      mark_received: { Args: never; Returns: string }
      reorder_banners: { Args: { ids: string[] }; Returns: undefined }
      match_application: { Args: { uid: string }; Returns: string }
      match_applications_for_season: { Args: { sid: string }; Returns: number }
      unlink_application: { Args: { app_id: string; expected_user: string }; Returns: boolean }
      profile_cards_source: {
        Args: never
        Returns: {
          avatar_path: string
          id: string
          nickname: string
        }[]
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
    Enums: {},
  },
} as const
