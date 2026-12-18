export const SECTIONS = [
  { id: 'intro', label: 'Intro' },
  { id: 'features', label: 'Features' },
  { id: 'architecture', label: 'Architecture' },
  { id: 'pagination', label: 'Pagination' },
  { id: 'limitations', label: 'Limitations' },
  { id: 'next', label: 'What’s next' },
] as const

export interface Feature {
  id: string
  title: string
  summary: string
  details: string[]
  screenshot: string
  screenshotAlt: string
}

export const FEATURES: Feature[] = [
  {
    id: 'community',
    title: 'The Community Page',
    summary: 'The best thing about an invite only club is that everyone knows each other.',
    details: [
      'Existing invite functionality',
      'View your existing network of people who you vouched for',
    ],
    screenshot: '/writeup/feature-club-card.webp',
    screenshotAlt:
      'Kiki Community overview showing the burgundy Kiki Club invite card and network header',
  },
  {
    id: 'network',
    title: 'Direct & extended network',
    summary: 'Wait, who vouched for who?',
    details: [
      'See who vouched for you, and everyone you’ve vouched for',
      'See who your friends have vouched for too',
    ],
    screenshot: '/writeup/feature-network.webp',
    screenshotAlt: 'Extended network grid showing people your friends have vouched for',
  },
  {
    id: 'profile',
    title: 'The New Profile Page',
    summary: 'The member profile was reworked to show how you’re connected to someone.',
    details: ['Refactored the existing layout', 'Visual graph showing your degrees of separation'],
    screenshot: '/writeup/feature-vouch-chain.webp',
    screenshotAlt:
      'Isabella White profile page showing 2nd degree badge, How you know Isabella vouch chain, and room listing card',
  },
  {
    id: 'reviews',
    title: 'Community reviews & hosting',
    summary: 'See reviews from people you know, and the room someone is hosting all in one place.',
    details: [
      'References reviews against your connections',
      'Easily view the room they’re hosting',
    ],
    screenshot: '/writeup/feature-reviews-room.webp',
    screenshotAlt:
      'Isabella White personal info pills, community reviews with a You know badge for James, and sticky Brixton room card',
  },
]

export interface SchemaColumn {
  name: string
  type: string
  required: boolean
  primary?: boolean
  unique?: boolean
  references?: string
}

export interface SchemaTable {
  name: string
  columns: SchemaColumn[]
}

export const VOUCHES_TABLE: SchemaTable = {
  name: 'vouches',
  columns: [
    { name: 'id', type: 'uuid', required: true, primary: true },
    {
      name: 'voucher_id',
      type: 'uuid',
      required: true,
      references: 'users.id',
    },
    {
      name: 'vouchee_id',
      type: 'uuid',
      required: true,
      unique: true,
      references: 'users.id',
    },
    { name: 'status', type: 'text', required: true },
    { name: 'visibility', type: 'text', required: true },
    { name: 'created_at', type: 'timestamptz', required: true },
    { name: 'accepted_at', type: 'timestamptz', required: true },
    { name: 'revoked_at', type: 'timestamptz', required: false },
  ],
}

export const REVIEWS_TABLE: SchemaTable = {
  name: 'reviews',
  columns: [
    { name: 'id', type: 'uuid', required: true, primary: true },
    {
      name: 'subject_id',
      type: 'uuid',
      required: true,
      references: 'users.id',
    },
    { name: 'author_id', type: 'uuid', required: true, references: 'users.id' },
    { name: 'context', type: 'text', required: true },
    { name: 'body', type: 'text', required: true },
    { name: 'created_at', type: 'timestamptz', required: true },
  ],
}

export const USERS_TABLE: SchemaTable = {
  name: 'users',
  columns: [
    { name: 'id', type: 'uuid', required: true, primary: true },
    { name: 'first_name', type: 'text', required: true },
    { name: 'last_name', type: 'text', required: true },
    { name: 'avatar_url', type: 'text', required: false },
    { name: 'bio', type: 'text', required: false },
    { name: 'city', type: 'text', required: false },
    { name: 'country_code', type: 'varchar', required: false },
    { name: 'created_at', type: 'timestamptz', required: true },
    { name: 'age', type: 'int4', required: false },
    { name: 'gender', type: 'text', required: false },
    { name: 'nationality', type: 'text', required: false },
    { name: 'hometown', type: 'text', required: false },
    { name: 'occupation', type: 'text', required: false },
    { name: 'languages', type: 'text', required: false },
    { name: 'neighborhood', type: 'text', required: false },
    { name: 'room_price_per_night', type: 'int4', required: false },
    { name: 'room_image_url', type: 'text', required: false },
  ],
}
