// Generated from the Supabase schema (public)

export type Database = {
  __InternalSupabase: {
    PostgrestVersion: "17.2";
  };
  public: {
    Tables: {
      games: {
        Row: {
          cat: string;
          color: string;
          cover: string;
          id: string;
          keyboard_only: boolean;
          long: string;
          playable: boolean;
          short: string;
          sort_order: number;
          title: string;
        };
        Insert: {
          cat: string;
          color: string;
          cover: string;
          id: string;
          keyboard_only?: boolean;
          long: string;
          playable?: boolean;
          short: string;
          sort_order: number;
          title: string;
        };
        Update: {
          cat?: string;
          color?: string;
          cover?: string;
          id?: string;
          keyboard_only?: boolean;
          long?: string;
          playable?: boolean;
          short?: string;
          sort_order?: number;
          title?: string;
        };
        Relationships: [];
      };
      scores: {
        Row: {
          created_at: string;
          game_id: string;
          id: string;
          name: string;
          score: number;
        };
        Insert: {
          created_at?: string;
          game_id: string;
          id: string;
          name: string;
          score: number;
        };
        Update: {
          created_at?: string;
          game_id?: string;
          id?: string;
          name?: string;
          score?: number;
        };
        Relationships: [
          {
            foreignKeyName: "scores_game_id_fkey";
            columns: ["game_id"];
            isOneToOne: false;
            referencedRelation: "games";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Views: {
      game_stats: {
        Row: {
          best: number | null;
          game_id: string | null;
          plays: number | null;
        };
        Relationships: [];
      };
    };
    Functions: {
      [_ in never]: never;
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};
