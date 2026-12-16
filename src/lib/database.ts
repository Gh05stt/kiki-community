// Read-only subset of the public PostgREST contract.
export type MemberRow = {
  user_id: string
  first_name: string
  last_name: string
  avatar_url: string | null
  city: string | null
  country_code: string | null
}
export type ProfileDetails = {
  bio: string | null
  created_at: string
  age?: number | null
  gender?: string | null
  nationality?: string | null
  hometown?: string | null
  occupation?: string | null
  languages?: string | null
  neighborhood?: string | null
  room_price_per_night?: number | null
  room_image_url?: string | null
}
type ProfileRow = MemberRow & ProfileDetails
type VouchRow = MemberRow & { accepted_at: string; vouch_id: string }
type MemberArgs = { p_member_id: string }
type VouchFunction = {
  Args: MemberArgs & { p_limit?: number; p_cursor_date?: string; p_cursor_id?: string }
  Returns: VouchRow[]
}
export type ReviewRow = {
  id: string
  author_id: string
  author_first_name: string
  author_last_name: string
  author_avatar_url: string | null
  context: string
  body: string
  created_at: string
}
export type VouchPathRow = {
  step_index: number
  user_id: string
  first_name: string
  last_name: string
  avatar_url: string | null
  country_code: string | null
  edge_direction: 'vouched_for_prev' | 'prev_vouched_for' | null
}

export type Database = {
  public: {
    Tables: {
      users: {
        Row: Omit<ProfileRow, 'user_id'> & { id: string }
        Insert: never
        Update: never
        Relationships: []
      }
    }
    Views: Record<never, never>
    Functions: {
      get_member_profile: { Args: MemberArgs; Returns: ProfileRow[] }
      get_vouched_members: VouchFunction
      get_voucher_members: VouchFunction
      get_member_reviews: {
        Args: MemberArgs
        Returns: ReviewRow[]
      }
      get_vouch_path: {
        Args: { p_viewer_id: string; p_target_id: string }
        Returns: VouchPathRow[]
      }
    }
  }
}
