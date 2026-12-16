export const asset = (path: string) => `${import.meta.env.BASE_URL}assets/${path}`
export const whatsapp = (message: string) => `https://wa.me/27762061830?text=${encodeURIComponent(message)}`
export const phone = '+27 76 206 1830'
export const locationName = 'Nelspruit, Mpumalanga'
export const generalEnquiry = 'Hi Esethu Woodworks, I’d like to enquire about your services. Could you help me with the next steps?'

export const process = [
  ['Learn', 'Understand the tools and materials.', 'learn-saw'],
  ['Practice', 'Develop hands-on skills.', 'practice-drill'],
  ['Build', 'Turn ideas into real furniture.', 'build-panels'],
  ['Grow', 'Build confidence and independence.', 'grow-chart'],
] as const

export interface TrainingSession {
  id: string
  label: string
  date: string
  location: string
}

// Add only business-approved sessions. The enquiry form always offers the next available session.
export const trainingSessions: readonly TrainingSession[] = []

export const categories = [
  { id: 'wardrobe', name: 'Wardrobes', concept: 'Two-door wardrobe', icon: 'wardrobe' },
  { id: 'tv-unit', name: 'TV units', concept: 'TV unit', icon: 'tv-unit' },
  { id: 'cabinet', name: 'Cabinets', concept: 'Cabinet', icon: 'cabinet' },
  { id: 'chest-of-drawers', name: 'Chest of drawers', concept: 'Chest of drawers', icon: 'drawers' },
  { id: 'desk', name: 'Desks', concept: 'Desk', icon: 'desk' },
  { id: 'shelving', name: 'Shelving', concept: 'Shelving', icon: 'shelving' },
] as const
