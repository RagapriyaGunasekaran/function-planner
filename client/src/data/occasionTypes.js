export const occasionTypes = [
  { value: 'MARRIAGE', label: 'Marriage', ta: 'திருமணம்', image: '/images/bg/marriage.jpg' },
  { value: 'VALAIKAAPPU', label: 'Valaikaappu (Seemantham)', ta: 'வளைகாப்பு', image: '/images/bg/seemantham.jpg' },
  { value: 'EAR_PIERCING', label: 'Ear piercing', ta: 'காதணி விழா', image: '/images/bg/ear-piercing.jpg' },
  { value: 'PUBERTY', label: 'Puberty function', ta: 'மஞ்சள் நீராட்டு விழா', image: '/images/bg/puberty.jpg' },
  { value: 'NAMING', label: 'Naming ceremony', ta: 'பெயர் சூட்டு விழா', image: '/images/bg/naming.jpg' },
  { value: 'HOUSEWARMING', label: 'Housewarming', ta: 'புதுமனை புகுவிழா', image: '/images/bg/housewarming.jpg' },
  { value: 'BIRTHDAY', label: 'Birthday', ta: 'பிறந்தநாள்', image: '/images/bg/birthday.jpg' },
  { value: 'OTHER', label: 'Other', ta: 'மற்றவை', image: null },
]

export const typeOf = (value) =>
  occasionTypes.find((t) => t.value === value) ?? occasionTypes[occasionTypes.length - 1]

// dates are stored as UTC midnight, so show them in UTC to avoid shifting a day
export const formatDate = (iso) =>
  new Date(iso).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  })

const DAY = 86400000

export const todayUTC = () => {
  const n = new Date()
  return Date.UTC(n.getFullYear(), n.getMonth(), n.getDate())
}

export const daysUntil = (iso) => Math.round((Date.parse(iso) - todayUTC()) / DAY)