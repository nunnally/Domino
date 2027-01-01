export const VINICIUS_TIGER_PHOTO = 'assets/vinicius-tigrinho.webp'

const VINICIUS_SUPABASE_ID = '00000000-0000-4000-8000-000000000002'
const previousPhotos = new Set([
  '',
  'https://api.dicebear.com/9.x/thumbs/svg?seed=Vinicius',
  'https://api.dicebear.com/10.x/thumbs/svg?seed=Vinicius',
  "https://ichef.bbci.co.uk/ace/ws/640/cpsprodpb/FE3D/production/_125458056_nas.jpg.webp",
])

// Mantém a foto atualizada mesmo antes de a migração SQL ser aplicada;
// uma nova foto personalizada escolhida depois continua prevalecendo.
export function resolvePlayerPhotoUrl(id: string, photoUrl: string): string {
  const isVinicius = id === 'vinicius' || id === VINICIUS_SUPABASE_ID
  return isVinicius && previousPhotos.has(photoUrl) ? VINICIUS_TIGER_PHOTO : photoUrl
}
