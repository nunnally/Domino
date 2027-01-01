import { describe, expect, it } from 'vitest'

import { resolvePlayerPhotoUrl, VINICIUS_TIGER_PHOTO } from './player-photos'
import { createLocalRepository } from './local-repository'
import { createMemoryStorage } from '../test/memory-storage'

describe('foto do Vinícius', () => {
  it('resolve os avatares anteriores nos cadastros local e do Supabase', () => {
    expect(resolvePlayerPhotoUrl('vinicius', 'https://api.dicebear.com/10.x/thumbs/svg?seed=Vinicius')).toBe(VINICIUS_TIGER_PHOTO)
    expect(resolvePlayerPhotoUrl('00000000-0000-4000-8000-000000000002', "https://ichef.bbci.co.uk/ace/ws/640/cpsprodpb/FE3D/production/_125458056_nas.jpg.webp")).toBe(VINICIUS_TIGER_PHOTO)
  })

  it('não muda outros jogadores nem novas fotos personalizadas', () => {
    const customPhoto = 'https://example.com/nova-foto.jpg'
    expect(resolvePlayerPhotoUrl('vinicius', customPhoto)).toBe(customPhoto)
    expect(resolvePlayerPhotoUrl('outro-jogador', '')).toBe('')
  })

  it('atualiza a foto antiga no armazenamento local sem mexer nos demais dados', async () => {
    const storage = createMemoryStorage()
    const previous = { id: 'vinicius', name: 'Vinícius', photoUrl: 'https://api.dicebear.com/10.x/thumbs/svg?seed=Vinicius', active: true, createdAt: '2026-09-02T08:00:00-03:00' }
    storage.setItem('domino-zaaaap:players:v1', JSON.stringify([previous]))
    const players = await createLocalRepository(storage).listPlayers()
    expect(players.find(({ id }) => id === 'vinicius')).toEqual({ ...previous, photoUrl: VINICIUS_TIGER_PHOTO })
  })
})
