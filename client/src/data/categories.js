export const categories = [
  { value: 'HALL', label: 'Venue', ta: 'மண்டபம்', emoji: '🏛️', unit: 'PER_EVENT' },
  { value: 'DECORATION', label: 'Decoration', ta: 'அலங்காரம்', emoji: '💐', unit: 'PER_EVENT' },
  { value: 'CATERING', label: 'Catering', ta: 'விருந்து', emoji: '🍛', unit: 'PER_PLATE' },
  { value: 'PRIEST', label: 'Priest', ta: 'புரோகிதர்', emoji: '🪔', unit: 'PER_EVENT' },
  { value: 'PHOTOGRAPHY', label: 'Photo and video', ta: 'புகைப்படம்', emoji: '📷', unit: 'PER_EVENT' },
  { value: 'MUSIC', label: 'Music', ta: 'மங்கள இசை', emoji: '🎶', unit: 'PER_EVENT' },
  { value: 'MAKEUP', label: 'Makeup', ta: 'ஒப்பனை', emoji: '💄', unit: 'PER_EVENT' },
  { value: 'RETURN_GIFTS', label: 'Return gifts', ta: 'தாம்பூலம்', emoji: '🎁', unit: 'PER_GUEST' },
  { value: 'INVITATION_PRINTING', label: 'Invitation printing', ta: 'அழைப்பிதழ் அச்சு', emoji: '✉️', unit: 'PER_EVENT' },
]

export const catOf = (value) => categories.find((c) => c.value === value) ?? categories[0]

export const unitLabel = {
  PER_EVENT: 'per event',
  PER_PLATE: 'per plate',
  PER_GUEST: 'per guest',
}