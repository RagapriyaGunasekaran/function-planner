export const occasionTypes = [
  { value: 'MARRIAGE', label: 'Marriage', ta: 'திருமணம்', emoji: '💍' },
  { value: 'VALAIKAAPPU', label: 'Valaikaappu (Seemantham)', ta: 'வளைகாப்பு', emoji: '🤰' },
  { value: 'EAR_PIERCING', label: 'Ear piercing', ta: 'காதணி விழா', emoji: '✨' },
  { value: 'PUBERTY', label: 'Puberty function', ta: 'மஞ்சள் நீராட்டு விழா', emoji: '🌸' },
  { value: 'NAMING', label: 'Naming ceremony', ta: 'பெயர் சூட்டு விழா', emoji: '👶' },
  { value: 'HOUSEWARMING', label: 'Housewarming', ta: 'புதுமனை புகுவிழா', emoji: '🏠' },
  { value: 'BIRTHDAY', label: 'Birthday', ta: 'பிறந்தநாள்', emoji: '🎂' },
  { value: 'OTHER', label: 'Other', ta: 'மற்றவை', emoji: '🎉' },
]

export const typeOf = (value) => occasionTypes.find((t) => t.value === value) ?? occasionTypes[occasionTypes.length - 1]

// dates are stored as UTC midnight, so show them in UTC to avoid shifting a day
export const formatDate = (iso) =>
  new Date(iso).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  })