import { describe, expect, it } from 'vitest'

import { seedGames, seedPlayers } from './seed'
import {
  filterGamesByPeriod,
  getHeadToHeadBetweenPlayers,
  getHeadToHeadStats,
  getIndividualStats,
  getPlayerRelationships,
  getPlayerScoreTimeline,
  getPairStats,
} from './stats'

describe('estatísticas das sete partidas iniciais', () => {
  it('contabiliza gabuadas por jogador e expõe o ranking de gabuadas', () => {
    const games = [
      { ...seedGames[0], gabuadaIds: ['cesar'] as string[], senaIds: ['emanoel'] as string[] },
      { ...seedGames[1], gabuadaIds: ['cesar'] as string[] },
      { ...seedGames[2], senaIds: ['emanoel'] as string[] },
    ]

    const cesar = getIndividualStats(seedPlayers, games).find(({ playerId }) => playerId === 'cesar')
    const emanoel = getIndividualStats(seedPlayers, games).find(({ playerId }) => playerId === 'emanoel')

    expect(cesar).toMatchObject({ gabuadas: 2, senas: 0 })
    expect(emanoel).toMatchObject({ gabuadas: 0, senas: 2 })
  })

  it('calcula vitórias, derrotas e aproveitamento individual', () => {
    const stats = getIndividualStats(seedPlayers, [...seedGames].reverse())

    expect(stats.map(({ name, games, wins, losses, winRate, maxWinStreak, maxLossStreak }) => ({
      name,
      games,
      wins,
      losses,
      winRate,
      maxWinStreak,
      maxLossStreak,
    }))).toEqual([
      { name: 'César', games: 6, wins: 5, losses: 1, winRate: 83.3, maxWinStreak: 4, maxLossStreak: 1 },
      { name: 'Joice', games: 2, wins: 2, losses: 0, winRate: 100, maxWinStreak: 2, maxLossStreak: 0 },
      { name: 'Vinícius', games: 7, wins: 5, losses: 2, winRate: 71.4, maxWinStreak: 4, maxLossStreak: 2 },
      { name: 'Gustavo', games: 6, wins: 3, losses: 3, winRate: 50, maxWinStreak: 2, maxLossStreak: 2 },
      { name: 'Machilas', games: 6, wins: 3, losses: 3, winRate: 50, maxWinStreak: 2, maxLossStreak: 2 },
      { name: 'David', games: 4, wins: 0, losses: 4, winRate: 0, maxWinStreak: 0, maxLossStreak: 4 },
      { name: 'Emanoel', games: 5, wins: 0, losses: 5, winRate: 0, maxWinStreak: 0, maxLossStreak: 5 },
    ])
  })

  it('calcula a linha do tempo de score em ordem cronológica', () => {
    const games = [
      {
        ...seedGames[0],
        id: 'timeline-2',
        playedAt: '2026-09-02T11:00:00-03:00',
        winnerIds: ['david', 'emanoel'] as [string, string],
        loserIds: ['cesar', 'vinicius'] as [string, string],
        senaIds: ['cesar'],
      },
      {
        ...seedGames[1],
        id: 'timeline-1',
        playedAt: '2026-09-02T10:00:00-03:00',
        winnerIds: ['cesar', 'vinicius'] as [string, string],
        loserIds: ['david', 'emanoel'] as [string, string],
      },
    ]

    const points = getPlayerScoreTimeline(seedPlayers, games, 'cesar')

    expect(points.map(({ gameId, result }) => ({ gameId, result }))).toEqual([
      { gameId: 'timeline-1', result: 'win' },
      { gameId: 'timeline-2', result: 'loss' },
    ])
    expect(points[1].sena).toBe(true)
    expect(points[1].score).toBeLessThan(points[0].score)
  })

  it('encontra parceiros e adversários mais frequentes', () => {
    const games = [
      { ...seedGames[1], id: 'relation-1', loserIds: ['david', 'emanoel'] as [string, string] },
      { ...seedGames[3], id: 'relation-2', loserIds: ['david', 'emanoel'] as [string, string] },
      { ...seedGames[4], id: 'relation-3', winnerIds: ['cesar', 'vinicius'] as [string, string], loserIds: ['david', 'emanoel'] as [string, string] },
    ]

    const relationships = getPlayerRelationships(seedPlayers, games, 'cesar')

    expect(relationships.mostWinsWith[0].name).toBe('Vinícius')
    expect(relationships.mostWinsWith[0].wins).toBe(3)
    expect(relationships.mostWinsAgainst.map(({ name }) => name)).toEqual([
      'David',
      'Emanoel',
    ])
  })

  it('monta a matriz de vitórias entre jogadores selecionados', () => {
    const games = [
      {
        ...seedGames[0],
        id: 'matrix-1',
        winnerIds: ['cesar', 'gustavo'] as [string, string],
        loserIds: ['vinicius', 'machilas'] as [string, string],
      },
    ]

    const matrix = getHeadToHeadBetweenPlayers(
      seedPlayers,
      games,
      ['cesar', 'vinicius'],
    )

    expect(matrix.cesar.vinicius).toBe(1)
    expect(matrix.vinicius.cesar).toBe(0)
    expect(matrix.cesar.cesar).toBe(0)
  })

  it('calcula score com volume, penaliza Sena perdida e marca amostras provisórias', () => {
    const games = [
      { ...seedGames[0], id: 'score-1', winnerIds: ['cesar', 'gustavo'] as [string, string], loserIds: ['vinicius', 'machilas'] as [string, string], senaIds: ['vinicius'] },
      { ...seedGames[1], id: 'score-2', winnerIds: ['cesar', 'gustavo'] as [string, string], loserIds: ['vinicius', 'machilas'] as [string, string], senaIds: ['vinicius'] },
    ]

    const stats = getIndividualStats(seedPlayers, games)
    const cesar = stats.find(({ playerId }) => playerId === 'cesar')!
    const vinicius = stats.find(({ playerId }) => playerId === 'vinicius')!

    expect(cesar.score).toBe(67.6)
    expect(vinicius.score).toBe(35.9)
    expect(vinicius.score).toBeLessThan(50)
    expect(cesar.isQualified).toBe(false)
  })

  it('aplica o mínimo de jogos configurado para o ranking válido', () => {
    const stats = getIndividualStats(seedPlayers, seedGames)

    expect(stats.find(({ playerId }) => playerId === 'cesar')?.minimumGames).toBe(10)
    expect(stats.find(({ playerId }) => playerId === 'joice')?.isQualified).toBe(false)
  })

  it('desconta uma margem de atividade e mantém os demais provisórios', () => {
    const games = Array.from({ length: 63 }, (_, index) => ({
      ...seedGames[0],
      id: `volume-${index}`,
      winnerIds: (index < 50 ? ['cesar', 'vinicius'] : ['gustavo', 'vinicius']) as [string, string],
      loserIds: (index < 50 ? ['machilas', 'david'] : ['cesar', 'machilas']) as [string, string],
      senaIds: [],
    }))

    const stats = getIndividualStats(seedPlayers, games)
    const gustavo = stats.find(({ playerId }) => playerId === 'gustavo')!

    expect(stats[0].minimumGames).toBe(26)
    expect(stats.filter(({ isQualified }) => isQualified)).toHaveLength(4)
    expect(gustavo).toMatchObject({ games: 13, wins: 13, isQualified: false })
    expect(stats.indexOf(gustavo)).toBeGreaterThan(stats.findIndex(({ playerId }) => playerId === 'david'))
  })

  it.each([[156, 78], [200, 102], [300, 158]])('usa a margem por raiz quadrada para referência %i', (reference, minimum) => {
    const games = Array.from({ length: reference }, (_, index) => ({
      ...seedGames[0],
      id: `offset-${index}`,
      winnerIds: ['cesar', 'vinicius'] as [string, string],
      loserIds: ['machilas', 'david'] as [string, string],
    }))

    expect(getIndividualStats(seedPlayers, games)[0].minimumGames).toBe(minimum)
  })

  it('amplia somente o desempenho positivo com o volume de jogos', () => {
    const games = Array.from({ length: 20 }, (_, index) => ({
      ...seedGames[0],
      id: `bonus-${index}`,
      winnerIds: (index < 14 ? ['cesar', 'vinicius'] : ['machilas', 'david']) as [string, string],
      loserIds: (index < 14 ? ['machilas', 'david'] : ['cesar', 'vinicius']) as [string, string],
      senaIds: [],
    }))
    const stats = getIndividualStats(seedPlayers, games)

    expect(stats.find(({ playerId }) => playerId === 'cesar')?.score).toBe(72.4)
    expect(stats.find(({ playerId }) => playerId === 'machilas')?.score).toBe(32.1)
  })

  it('usa a mesma regra de score na linha do tempo do perfil', () => {
    const games = [seedGames[1], seedGames[2]]
    const points = getPlayerScoreTimeline(seedPlayers, games, 'cesar')

    expect(points.map(({ score }) => score)).toEqual([61.7, 67.6])
    expect(points.at(-1)?.score).toBe(getIndividualStats(seedPlayers, games).find(({ playerId }) => playerId === 'cesar')?.score)
  })

  it('mantém o último ponto do perfil igual ao ranking quando outros continuam jogando', () => {
    const games = [
      seedGames[1],
      seedGames[2],
      ...Array.from({ length: 12 }, (_, index) => ({
        ...seedGames[0],
        id: `depois-${index}`,
        playedAt: `2026-09-03T${String(index).padStart(2, '0')}:00:00-03:00`,
        winnerIds: ['machilas', 'gustavo'] as [string, string],
        loserIds: ['david', 'emanoel'] as [string, string],
        senaIds: [],
      })),
    ]

    const timeline = getPlayerScoreTimeline(seedPlayers, games, 'cesar')
    const rankingScore = getIndividualStats(seedPlayers, games).find(({ playerId }) => playerId === 'cesar')?.score

    expect(timeline.at(-1)?.score).toBe(rankingScore)
  })

  it('não inclui o convidado nos rankings', () => {
    const stats = getIndividualStats(seedPlayers, seedGames)

    expect(stats.some(({ name }) => name === 'Convidado')).toBe(false)
  })

it('leva a frase opcional do jogador para o ranking', () => {
  const playersWithCatchphrase = seedPlayers.map((player) =>
    player.id === 'cesar'
      ? { ...player, catchphrase: 'O bem prevalece.' }
      : player,
  )

  expect(
    getIndividualStats(playersWithCatchphrase, seedGames)[0],
  ).toMatchObject({
    name: 'César',
    catchphrase: 'O bem prevalece.',
  })
})

  it('desempata partidas do mesmo minuto pela criação e pelo id', () => {
    const playedAt = '2026-09-02T14:00:00-03:00'
    const makeGame = (id: string, createdAt: string, cesarWon: boolean) => ({
      ...seedGames[0],
      id,
      playedAt,
      createdAt,
      winnerIds: cesarWon ? ['cesar', 'vinicius'] as [string, string] : ['david', 'emanoel'] as [string, string],
      loserIds: cesarWon ? ['david', 'emanoel'] as [string, string] : ['cesar', 'vinicius'] as [string, string],
    })
    const games = [
      makeGame('a', '2026-09-02T14:01:00-03:00', true),
      makeGame('c', '2026-09-02T14:03:00-03:00', false),
      makeGame('b', '2026-09-02T14:02:00-03:00', true),
      makeGame('d', '2026-09-02T14:04:00-03:00', false),
    ]

    expect(getIndividualStats(seedPlayers, games).find(({ playerId }) => playerId === 'cesar')).toMatchObject({
      maxWinStreak: 2,
      maxLossStreak: 2,
    })
    expect(getPairStats(seedPlayers, games).find(({ label }) => label === 'César & Vinícius')).toMatchObject({
      maxWinStreak: 2,
      maxLossStreak: 2,
    })
  })

  it('trata a ordem dos parceiros como a mesma dupla', () => {
    const stats = getPairStats(seedPlayers, seedGames)

    expect(stats.map(({ label, games, wins, losses, winRate, sampleSize, maxWinStreak, maxLossStreak }) => ({
      label,
      games,
      wins,
      losses,
      winRate,
      sampleSize,
      maxWinStreak,
      maxLossStreak,
    }))).toEqual([
      { label: 'César & Joice', games: 1, wins: 1, losses: 0, winRate: 100, sampleSize: 'small', maxWinStreak: 1, maxLossStreak: 0 },
      { label: 'Joice & Vinícius', games: 1, wins: 1, losses: 0, winRate: 100, sampleSize: 'small', maxWinStreak: 1, maxLossStreak: 0 },
      { label: 'César & Vinícius', games: 5, wins: 4, losses: 1, winRate: 80, sampleSize: 'small', maxWinStreak: 4, maxLossStreak: 1 },
      { label: 'Gustavo & Machilas', games: 6, wins: 3, losses: 3, winRate: 50, sampleSize: 'small', maxWinStreak: 2, maxLossStreak: 2 },
      { label: 'David & Emanoel', games: 4, wins: 0, losses: 4, winRate: 0, sampleSize: 'small', maxWinStreak: 0, maxLossStreak: 4 },
      { label: 'Emanoel & Vinícius', games: 1, wins: 0, losses: 1, winRate: 0, sampleSize: 'small', maxWinStreak: 0, maxLossStreak: 1 },
    ])
  })

  it('prioriza o aproveitamento das duplas classificadas e não promove 100% em dois jogos', () => {
    const series = (team: [string, string], other: [string, string], wins: number, games: number) =>
      Array.from({ length: games }, (_, i) => ({
        ...seedGames[0], id: `${team.join('-')}-${i}`,
        winnerIds: i < wins ? team : other,
        loserIds: i < wins ? other : team,
      }))
    const games = [
      ...series(['cesar', 'vinicius'], ['david', 'emanoel'], 200, 600),
      ...series(['gustavo', 'machilas'], ['joice', 'vinicius'], 240, 300),
      ...series(['cesar', 'joice'], ['david', 'vinicius'], 2, 2),
    ]
    const stats = getPairStats(seedPlayers, games)
    expect(stats[0]).toMatchObject({ label: 'Gustavo & Machilas', winRate: 80, isQualified: true, minimumGames: 243 })
    expect(stats.find(p => p.label === 'César & Joice')).toMatchObject({ games: 2, winRate: 100, isQualified: false })
    expect(stats.findIndex(p => p.label === 'César & Vinícius')).toBeLessThan(stats.findIndex(p => p.label === 'César & Joice'))
  })

  it('desempata aproveitamento igual pela quantidade de jogos e mantém períodos vazios vazios', () => {
    const games = Array.from({ length: 12 }, (_, i) => ({
      ...seedGames[0], id: `tie-${i}`,
      winnerIds: ['cesar', 'vinicius'] as [string, string],
      loserIds: ['david', 'emanoel'] as [string, string],
    })).concat(Array.from({ length: 10 }, (_, i) => ({
      ...seedGames[0], id: `tie-other-${i}`,
      winnerIds: ['gustavo', 'machilas'] as [string, string],
      loserIds: ['david', 'joice'] as [string, string],
    })))
    const rows = getPairStats(seedPlayers, games)
    expect(rows[0]).toMatchObject({ label: 'César & Vinícius', games: 12, isQualified: true })
    expect(rows[1]).toMatchObject({ label: 'Gustavo & Machilas', games: 10, isQualified: true })
    expect(getPairStats(seedPlayers, [])).toEqual([])
  })

  it('agrega o placar entre duas duplas', () => {
    const confrontation = getHeadToHeadStats(seedPlayers, seedGames).find(
      ({ pairLabels }) => pairLabels.includes('César & Vinícius') && pairLabels.includes('Gustavo & Machilas'),
    )

    expect(confrontation).toMatchObject({
      games: 3,
      leaderLabel: 'César & Vinícius',
      leaderWins: 2,
      trailerWins: 1,
      rivalryLabel: 'Carrasco da rodada',
    })
  })

  it('filtra partidas de hoje sem alterar o histórico completo', () => {
    const now = new Date('2026-09-02T15:00:00-03:00')
    const games = [
      { ...seedGames[0], id: 'today', playedAt: '2026-09-02T10:00:00-03:00' },
      { ...seedGames[1], id: 'old', playedAt: '2026-07-01T10:00:00-03:00' },
    ]

    expect(filterGamesByPeriod(games, 'today', now).map(({ id }) => id)).toEqual(['today'])
    expect(filterGamesByPeriod(games, 'all', now)).toHaveLength(2)
  })
})
