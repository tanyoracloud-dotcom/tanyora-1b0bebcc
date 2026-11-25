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
      announcements: {
        Row: {
          body: string
          channels: string[]
          created_at: string
          created_by: string | null
          id: string
          results: Json
          status: string
          title: string
        }
        Insert: {
          body: string
          channels?: string[]
          created_at?: string
          created_by?: string | null
          id?: string
          results?: Json
          status?: string
          title?: string
        }
        Update: {
          body?: string
          channels?: string[]
          created_at?: string
          created_by?: string | null
          id?: string
          results?: Json
          status?: string
          title?: string
        }
        Relationships: []
      }
      channel_settings: {
        Row: {
          discord_channel_id: string
          discord_join_url: string
          id: boolean
          telegram_bot: string
          telegram_join_url: string
          telegram_target: string
          updated_at: string
        }
        Insert: {
          discord_channel_id?: string
          discord_join_url?: string
          id?: boolean
          telegram_bot?: string
          telegram_join_url?: string
          telegram_target?: string
          updated_at?: string
        }
        Update: {
          discord_channel_id?: string
          discord_join_url?: string
          id?: boolean
          telegram_bot?: string
          telegram_join_url?: string
          telegram_target?: string
          updated_at?: string
        }
        Relationships: []
      }
      contact_messages: {
        Row: {
          created_at: string
          email: string
          id: string
          message: string
          name: string
          sender_id: string | null
          status: string
          topic: string
        }
        Insert: {
          created_at?: string
          email: string
          id?: string
          message: string
          name: string
          sender_id?: string | null
          status?: string
          topic?: string
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          message?: string
          name?: string
          sender_id?: string | null
          status?: string
          topic?: string
        }
        Relationships: []
      }
      files: {
        Row: {
          created_at: string
          expires_at: string | null
          external_url: string | null
          file_type: string
          footer_text: string | null
          header_text: string | null
          id: string
          mime: string | null
          name: string
          owner_id: string
          parent_file_id: string | null
          size: number
          slug: string
          source: string
          storage_path: string | null
          views: number
        }
        Insert: {
          created_at?: string
          expires_at?: string | null
          external_url?: string | null
          file_type: string
          footer_text?: string | null
          header_text?: string | null
          id?: string
          mime?: string | null
          name: string
          owner_id: string
          parent_file_id?: string | null
          size?: number
          slug?: string
          source?: string
          storage_path?: string | null
          views?: number
        }
        Update: {
          created_at?: string
          expires_at?: string | null
          external_url?: string | null
          file_type?: string
          footer_text?: string | null
          header_text?: string | null
          id?: string
          mime?: string | null
          name?: string
          owner_id?: string
          parent_file_id?: string | null
          size?: number
          slug?: string
          source?: string
          storage_path?: string | null
          views?: number
        }
        Relationships: []
      }
      oc_bonus_daily: {
        Row: {
          amount: number
          day: string
          owner_id: string
          views: number
        }
        Insert: {
          amount?: number
          day?: string
          owner_id: string
          views?: number
        }
        Update: {
          amount?: number
          day?: string
          owner_id?: string
          views?: number
        }
        Relationships: []
      }
      payout_settings: {
        Row: {
          earning_percent: number
          id: boolean
          updated_at: string
        }
        Insert: {
          earning_percent?: number
          id?: boolean
          updated_at?: string
        }
        Update: {
          earning_percent?: number
          id?: boolean
          updated_at?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          balance: number
          block_reason: string | null
          blocked: boolean
          created_at: string
          display_name: string | null
          email: string | null
          id: string
          paid_total: number
          plan: string
          plan_switches: number
          premium_tier: string | null
          premium_until: string | null
          referral_code: string
          referral_earnings: number
          referral_letter_code: string | null
          referral_random_code: string | null
          referral_short_code: string | null
          referred_by: string | null
        }
        Insert: {
          balance?: number
          block_reason?: string | null
          blocked?: boolean
          created_at?: string
          display_name?: string | null
          email?: string | null
          id: string
          paid_total?: number
          plan?: string
          plan_switches?: number
          premium_tier?: string | null
          premium_until?: string | null
          referral_code?: string
          referral_earnings?: number
          referral_letter_code?: string | null
          referral_random_code?: string | null
          referral_short_code?: string | null
          referred_by?: string | null
        }
        Update: {
          balance?: number
          block_reason?: string | null
          blocked?: boolean
          created_at?: string
          display_name?: string | null
          email?: string | null
          id?: string
          paid_total?: number
          plan?: string
          plan_switches?: number
          premium_tier?: string | null
          premium_until?: string | null
          referral_code?: string
          referral_earnings?: number
          referral_letter_code?: string | null
          referral_random_code?: string | null
          referral_short_code?: string | null
          referred_by?: string | null
        }
        Relationships: []
      }
      referral_daily: {
        Row: {
          commission: number
          day: string
          referred_id: string
          referrer_id: string
          signup_bonus: number
        }
        Insert: {
          commission?: number
          day?: string
          referred_id: string
          referrer_id: string
          signup_bonus?: number
        }
        Update: {
          commission?: number
          day?: string
          referred_id?: string
          referrer_id?: string
          signup_bonus?: number
        }
        Relationships: []
      }
      reports: {
        Row: {
          created_at: string
          details: string | null
          email: string | null
          file_name: string | null
          file_slug: string
          id: string
          reason: string
          reporter_id: string | null
          status: string
        }
        Insert: {
          created_at?: string
          details?: string | null
          email?: string | null
          file_name?: string | null
          file_slug: string
          id?: string
          reason: string
          reporter_id?: string | null
          status?: string
        }
        Update: {
          created_at?: string
          details?: string | null
          email?: string | null
          file_name?: string | null
          file_slug?: string
          id?: string
          reason?: string
          reporter_id?: string | null
          status?: string
        }
        Relationships: []
      }
      telegram_accounts: {
        Row: {
          connected_at: string
          telegram_id: number
          user_id: string
        }
        Insert: {
          connected_at?: string
          telegram_id: number
          user_id: string
        }
        Update: {
          connected_at?: string
          telegram_id?: number
          user_id?: string
        }
        Relationships: []
      }
      telegram_api_keys: {
        Row: {
          api_key: string
          created_at: string
          user_id: string
        }
        Insert: {
          api_key: string
          created_at?: string
          user_id: string
        }
        Update: {
          api_key?: string
          created_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "telegram_api_keys_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      telegram_deliveries: {
        Row: {
          attempts: number
          bot: string
          file_id: string | null
          payload: Json | null
          received_at: string
          result: string | null
          state: string
          telegram_id: number | null
          update_id: number
          updated_at: string
          user_id: string
        }
        Insert: {
          attempts?: number
          bot: string
          file_id?: string | null
          payload?: Json | null
          received_at?: string
          result?: string | null
          state?: string
          telegram_id?: number | null
          update_id: number
          updated_at?: string
          user_id: string
        }
        Update: {
          attempts?: number
          bot?: string
          file_id?: string | null
          payload?: Json | null
          received_at?: string
          result?: string | null
          state?: string
          telegram_id?: number | null
          update_id?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      telegram_inbox: {
        Row: {
          attempts: number
          bot: string
          file_id: string | null
          payload: Json
          result: string | null
          state: string
          update_id: number
          updated_at: string
        }
        Insert: {
          attempts?: number
          bot: string
          file_id?: string | null
          payload: Json
          result?: string | null
          state?: string
          update_id: number
          updated_at?: string
        }
        Update: {
          attempts?: number
          bot?: string
          file_id?: string | null
          payload?: Json
          result?: string | null
          state?: string
          update_id?: number
          updated_at?: string
        }
        Relationships: []
      }
      telegram_offsets: {
        Row: {
          bot: string
          next_update: number
        }
        Insert: {
          bot: string
          next_update?: number
        }
        Update: {
          bot?: string
          next_update?: number
        }
        Relationships: []
      }
      telegram_pairing: {
        Row: {
          code_hash: string
          expires_at: string
          user_id: string
        }
        Insert: {
          code_hash: string
          expires_at: string
          user_id: string
        }
        Update: {
          code_hash?: string
          expires_at?: string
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
      view_daily: {
        Row: {
          day: string
          file_id: string
          owner_id: string
          views: number
        }
        Insert: {
          day?: string
          file_id: string
          owner_id: string
          views?: number
        }
        Update: {
          day?: string
          file_id?: string
          owner_id?: string
          views?: number
        }
        Relationships: []
      }
      view_events: {
        Row: {
          counted_at: string
          day: string
          file_slug: string
          viewer_id: string
        }
        Insert: {
          counted_at?: string
          day?: string
          file_slug: string
          viewer_id: string
        }
        Update: {
          counted_at?: string
          day?: string
          file_slug?: string
          viewer_id?: string
        }
        Relationships: []
      }
      withdrawals: {
        Row: {
          account_details: string
          admin_note: string | null
          amount: number
          created_at: string
          hold_until: string | null
          id: string
          method: string
          processed_at: string | null
          status: string
          user_id: string
        }
        Insert: {
          account_details: string
          admin_note?: string | null
          amount: number
          created_at?: string
          hold_until?: string | null
          id?: string
          method: string
          processed_at?: string | null
          status?: string
          user_id: string
        }
        Update: {
          account_details?: string
          admin_note?: string | null
          amount?: number
          created_at?: string
          hold_until?: string | null
          id?: string
          method?: string
          processed_at?: string | null
          status?: string
          user_id?: string
        }
        Relationships: []
      }
      zapupi_deposits: {
        Row: {
          amount_inr: number
          created_at: string
          gateway_response: Json | null
          id: string
          order_id: string
          payment_url: string | null
          purpose: string
          status: string
          txn_id: string | null
          updated_at: string
          user_id: string
          utr: string | null
        }
        Insert: {
          amount_inr: number
          created_at?: string
          gateway_response?: Json | null
          id?: string
          order_id: string
          payment_url?: string | null
          purpose?: string
          status?: string
          txn_id?: string | null
          updated_at?: string
          user_id: string
          utr?: string | null
        }
        Update: {
          amount_inr?: number
          created_at?: string
          gateway_response?: Json | null
          id?: string
          order_id?: string
          payment_url?: string | null
          purpose?: string
          status?: string
          txn_id?: string | null
          updated_at?: string
          user_id?: string
          utr?: string | null
        }
        Relationships: []
      }
      zapupi_webhook_events: {
        Row: {
          created_at: string
          event_key: string
          id: string
          payload: Json | null
        }
        Insert: {
          created_at?: string
          event_key: string
          id?: string
          payload?: Json | null
        }
        Update: {
          created_at?: string
          event_key?: string
          id?: string
          payload?: Json | null
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      admin_daily_performance: {
        Args: { _days?: number }
        Returns: {
          day: string
          new_files: number
          new_users: number
          views: number
        }[]
      }
      admin_set_channel_settings: {
        Args: {
          _discord_channel_id: string
          _discord_join_url: string
          _telegram_bot: string
          _telegram_join_url: string
          _telegram_target: string
        }
        Returns: undefined
      }
      admin_set_earning_percent: {
        Args: { _percent: number }
        Returns: undefined
      }
      admin_set_user_block: {
        Args: { _blocked: boolean; _id: string; _reason?: string }
        Returns: undefined
      }
      admin_set_withdrawal: {
        Args: {
          _hold_until?: string
          _id: string
          _note: string
          _status: string
        }
        Returns: undefined
      }
      admin_stats: { Args: never; Returns: Json }
      admin_update_user: {
        Args: { _balance_delta: number; _blocked: boolean; _id: string }
        Returns: undefined
      }
      admin_user_metrics: {
        Args: { _user_ids: string[] }
        Returns: {
          file_count: number
          referral_count: number
          referrer_email: string
          referrer_id: string
          referrer_name: string
          total_views: number
          user_id: string
        }[]
      }
      admin_user_referrals: {
        Args: { _user_id: string }
        Returns: {
          commission_earned: number
          display_name: string
          email: string
          joined_at: string
          referred_id: string
          total_views: number
        }[]
      }
      attach_signup_referral: { Args: { _code: string }; Returns: boolean }
      channel_links: { Args: never; Returns: Json }
      claim_file_view: { Args: { _slug: string }; Returns: boolean }
      convert_shared_file: { Args: { _slug: string }; Returns: Json }
      create_telegram_pairing: { Args: never; Returns: string }
      credit_zapupi_deposit: {
        Args: {
          _order_id: string
          _paid_amount: number
          _response: Json
          _txn_id: string
          _utr: string
        }
        Returns: string
      }
      current_earning_percent: {
        Args: never
        Returns: {
          earning_percent: number
          updated_at: string
        }[]
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      my_referral_count: { Args: never; Returns: number }
      my_referrals: {
        Args: never
        Returns: {
          earned: number
          joined: string
          name: string
        }[]
      }
      next_random_referral_code: { Args: never; Returns: string }
      next_referral_letter_code: { Args: never; Returns: string }
      record_view: { Args: { _slug: string }; Returns: undefined }
      request_withdrawal: {
        Args: { _amount: number; _details: string; _method: string }
        Returns: undefined
      }
      switch_plan: { Args: { _plan: string }; Returns: undefined }
      telegram_api_key: { Args: never; Returns: string }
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
