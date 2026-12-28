export const CATEGORIES = [
  'HALL',
  'DECORATION',
  'CATERING',
  'PRIEST',
  'PHOTOGRAPHY',
  'MUSIC',
  'MAKEUP',
  'RETURN_GIFTS',
  'INVITATION_PRINTING',
]

// the price unit follows the category, so the estimate formula stays consistent
export const UNIT_FOR = {
  HALL: 'PER_EVENT',
  DECORATION: 'PER_EVENT',
  CATERING: 'PER_PLATE',
  PRIEST: 'PER_EVENT',
  PHOTOGRAPHY: 'PER_EVENT',
  MUSIC: 'PER_EVENT',
  MAKEUP: 'PER_EVENT',
  RETURN_GIFTS: 'PER_GUEST',
  INVITATION_PRINTING: 'PER_EVENT',
}