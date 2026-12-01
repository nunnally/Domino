import { isGuestPlayer } from './types'
import type {
  Game,
  HeadToHeadStat,
  IndividualStat,
  PairStat,
  PartnerImpactStat,
  PeriodFilter,
  Player,
  PlayerRelationship,
  PlayerRelationships,
  PlayerScorePoint,
} from './types'

const percentage = (wins: number, games: number) =>
  games === 0 ? 0 : Number(((wins / games) * 100).toFixed(1))

const SCORE_SENA_WEIGHT = 0.05
const SCORE_POINTS_PER_STANDARD_DEVIATION = 10
const SCORE_VOLUME_BONUS = 0.25
const RANKING_PARTICIPATION_RATIO = 0.6
export const RANKING_ACTIVITY_OFFSET = 1.3

// Piso de partidas antes da classificação oficial
export const RANKING_MINIMUM_GAMES = 10
export const PARTNER_IMPACT_MINIMUM_GAMES = 10
export const PARTNER_IMPACT_MINIMUM_PARTNERS = 2

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))

const scoreFromRecord = (wins: number, games: number, lostSenas: number) => {
  if (games === 0) return 0

  const adjustedWinRate = clamp((wins - SCORE_SENA_WEIGHT * lostSenas) / games, 0, 1)
  const zScore = (adjustedWinRate - 0.5) / Math.sqrt(0.25 / games)
  return Number(clamp(50 + SCORE_POINTS_PER_STANDARD_DEVIATION * zScore, 0, 100).toFixed(1))
}

const referenceGames = (gameCounts: number[]) => {
  const topFour = gameCounts.filter((games) => games > 0).sort((a, b) => b - a).slice(0, 4)
  return topFour.length ? topFour.reduce((sum, games) => sum + games, 0) / topFour.length : 0
}

const minimumGamesForRanking = (reference: number) =>
  reference > 0
    ? Math.max(RANKING_MINIMUM_GAMES, Math.ceil(
      RANKING_PARTICIPATION_RATIO * reference - RANKING_ACTIVITY_OFFSET * Math.sqrt(reference),
    ))
    : 0

const scoreWithVolume = (baseScore: number, games: number, reference: number) => {
  if (reference === 0 || baseScore <= 50) return baseScore
  const multiplier = 1 + SCORE_VOLUME_BONUS * Math.min(games / reference, 1)
  return Number(clamp(50 + (baseScore - 50) * multiplier, 0, 100).toFixed(1))
}

const playerMap = (players: Player[]) =>
  new Map(players.filter((player) => !isGuestPlayer(player)).map((player) => [player.id, player]))

const canonicalPair = (ids: [string, string]) => [...ids].sort() as [string, string]

const pairKey = (ids: [string, string]) => canonicalPair(ids).join('::')

const compareChronologically = (a: Game, b: Game) =>
  new Date(a.playedAt).getTime() - new Date(b.playedAt).getTime()
  || new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
  || a.id.localeCompare(b.id)

const compareByRank = <T extends { wins: number; losses: number; winRate: number }>(
  a: T,
  b: T,
) => b.wins - a.wins || b.winRate - a.winRate || a.losses - b.losses

type Streak = { result: 'win' | 'loss' | null; count: number }

const updateStreak = (
  streaks: Map<string, Streak>,
  key: string,
  result: 'win' | 'loss',
) => {
  const current = streaks.get(key) ?? { result: null, count: 0 }
  const next = { result, count: current.result === result ? current.count + 1 : 1 }
  streaks.set(key, next)
  return next.count
}

export function getIndividualStats(players: Player[], games: Game[]): IndividualStat[] {
  const stats = new Map<string, IndividualStat>()

  for (const player of players) {
    if (isGuestPlayer(player)) continue

    stats.set(player.id, {
      playerId: player.id,
      name: player.name,
      photoUrl: player.photoUrl,
      catchphrase: player.catchphrase,
      games: 0,
      wins: 0,
      losses: 0,
      gabuadas: 0,
      senas: 0,
      winRate: 0,
      score: 0,
      minimumGames: 0,
      isQualified: false,
      maxWinStreak: 0,
      maxLossStreak: 0,
    })
  }

  const streaks = new Map<string, Streak>()
  const lostSenas = new Map<string, number>()
  const chronologicalGames = [...games].sort(compareChronologically)
  for (const game of chronologicalGames) {
    for (const id of game.winnerIds) {
      const stat = stats.get(id)
      if (stat) {
        stat.games += 1
        stat.wins += 1
        stat.maxWinStreak = Math.max(stat.maxWinStreak, updateStreak(streaks, id, 'win'))
      }
    }
    for (const id of game.loserIds) {
      const stat = stats.get(id)
      if (stat) {
        stat.games += 1
        stat.losses += 1
        stat.maxLossStreak = Math.max(stat.maxLossStreak, updateStreak(streaks, id, 'loss'))
      }
    }
    for (const id of game.gabuadaIds ?? []) {
      const stat = stats.get(id)
      if (stat) stat.gabuadas += 1
    }
    for (const id of game.senaIds ?? []) {
      const stat = stats.get(id)
      if (stat) stat.senas += 1

      if (game.loserIds.includes(id)) {
        lostSenas.set(id, (lostSenas.get(id) ?? 0) + 1)
      }
    }
  }

  const reference = referenceGames([...stats.values()].map((stat) => stat.games))
  const minimumGames = minimumGamesForRanking(reference)

  return [...stats.values()]
    .map((stat) => ({
      ...stat,
      winRate: percentage(stat.wins, stat.games),
      score: scoreWithVolume(
        scoreFromRecord(stat.wins, stat.games, lostSenas.get(stat.playerId) ?? 0),
        stat.games,
        reference,
      ),
      minimumGames,
      isQualified: stat.games >= minimumGames && stat.games > 0,
    }))
    .sort((a, b) =>
      Number(b.isQualified) - Number(a.isQualified)
      || b.score - a.score
      || b.games - a.games
      || compareByRank(a, b)
      || a.name.localeCompare(b.name, 'pt-BR'),
    )
}

const relationPlayers = (
  players: Player[],
  relationMap: Map<string, { games: number; wins: number; losses: number }>,
) => [...relationMap.entries()]
  .map(([playerId, relation]) => {
    const player = players.find((candidate) => candidate.id === playerId)
    if (!player) return null
    return { playerId, name: player.name, photoUrl: player.photoUrl, ...relation }
  })
  .filter((player): player is PlayerRelationship => Boolean(player))

const topRelations = (
  relations: PlayerRelationship[],
  metric: 'wins' | 'losses',
) => {
  const withResults = relations.filter((relation) => relation[metric] > 0)
  if (withResults.length === 0) return []
  const highest = Math.max(...withResults.map((relation) => relation[metric]))
  return withResults
    .filter((relation) => relation[metric] === highest)
    .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'))
}

export function getPlayerScoreTimeline(
  players: Player[],
  games: Game[],
  playerId: string,
): PlayerScorePoint[] {
  const playersById = playerMap(players)
  if (!playersById.has(playerId)) return []

  let playedGames = 0
  let wins = 0
  let lostSenas = 0
  const points: PlayerScorePoint[] = []
  const gameCounts = new Map<string, number>()
  for (const game of games) {
    for (const id of [...new Set([...game.winnerIds, ...game.loserIds])]) {
      if (playersById.has(id)) gameCounts.set(id, (gameCounts.get(id) ?? 0) + 1)
    }
  }
  const reference = referenceGames([...gameCounts.values()])

  // A referência atual mantém o último ponto alinhado ao score exibido no perfil.
  for (const game of [...games].sort(compareChronologically)) {
    const isWinner = game.winnerIds.includes(playerId as never)
    const isLoser = game.loserIds.includes(playerId as never)
    if (!isWinner && !isLoser) continue

    const ownTeam = isWinner ? game.winnerIds : game.loserIds
    const opponentTeam = isWinner ? game.loserIds : game.winnerIds
    const result = isWinner ? 'win' : 'loss'
    const sena = (game.senaIds ?? []).includes(playerId)
    const gabuada = (game.gabuadaIds ?? []).includes(playerId)

    playedGames += 1
    if (isWinner) wins += 1
    if (sena && isLoser) lostSenas += 1

    points.push({
      gameId: game.id,
      playedAt: game.playedAt,
      score: scoreWithVolume(
        scoreFromRecord(wins, playedGames, lostSenas),
        playedGames,
        reference,
      ),
      result,
      partnerName: ownTeam
        .filter((id) => id !== playerId)
        .map((id) => playersById.get(id)?.name)
        .find((name): name is string => Boolean(name)),
      opponentNames: opponentTeam
        .map((id) => playersById.get(id)?.name)
        .filter((name): name is string => Boolean(name))
        .sort((a, b) => a.localeCompare(b, 'pt-BR')),
      gabuada,
      sena,
    })
  }

  return points
}

export function getPlayerRelationships(
  players: Player[],
  games: Game[],
  playerId: string,
): PlayerRelationships {
  const playersById = playerMap(players)
  if (!playersById.has(playerId)) {
    return { mostWinsWith: [], mostLossesWith: [], mostWinsAgainst: [], mostLossesAgainst: [] }
  }

  const withMap = new Map<string, { games: number; wins: number; losses: number }>()
  const againstMap = new Map<string, { games: number; wins: number; losses: number }>()

  const add = (
    map: Map<string, { games: number; wins: number; losses: number }>,
    id: string,
    won: boolean,
  ) => {
    if (id === playerId || !playersById.has(id)) return
    const relation = map.get(id) ?? { games: 0, wins: 0, losses: 0 }
    relation.games += 1
    if (won) relation.wins += 1
    else relation.losses += 1
    map.set(id, relation)
  }

  for (const game of games) {
    const won = game.winnerIds.includes(playerId as never)
    const lost = game.loserIds.includes(playerId as never)
    if (!won && !lost) continue
    const ownTeam = won ? game.winnerIds : game.loserIds
    const opposingTeam = won ? game.loserIds : game.winnerIds
    ownTeam.forEach((id) => add(withMap, id, won))
    opposingTeam.forEach((id) => add(againstMap, id, won))
  }

  const withRelations = relationPlayers(players, withMap)
  const againstRelations = relationPlayers(players, againstMap)

  return {
    mostWinsWith: topRelations(withRelations, 'wins'),
    mostLossesWith: topRelations(withRelations, 'losses'),
    mostWinsAgainst: topRelations(againstRelations, 'wins'),
    mostLossesAgainst: topRelations(againstRelations, 'losses'),
  }
}

export function getHeadToHeadBetweenPlayers(
  players: Player[],
  games: Game[],
  playerIds: string[],
): Record<string, Record<string, number>> {
  const allowed = new Set(
    players.filter((player) => !isGuestPlayer(player)).map((player) => player.id),
  )
  const selected = [...new Set(playerIds)].filter((id) => allowed.has(id))
  const matrix: Record<string, Record<string, number>> = {}

  for (const rowId of selected) {
    matrix[rowId] = {}
    for (const columnId of selected) matrix[rowId][columnId] = 0
  }

  for (const game of games) {
    for (const winnerId of game.winnerIds) {
      if (!matrix[winnerId]) continue
      for (const loserId of game.loserIds) {
        if (loserId in matrix[winnerId]) matrix[winnerId][loserId] += 1
      }
    }
  }

  return matrix
}

export function getPairStats(players: Player[], games: Game[]): PairStat[] {
  const playersById = playerMap(players)
  const stats = new Map<string, PairStat>()
  const streaks = new Map<string, Streak>()

  const addResult = (ids: [string, string], won: boolean) => {
    const canonicalIds = canonicalPair(ids)
    const key = pairKey(ids)
    const pairPlayers = canonicalIds
      .map((id) => playersById.get(id))
      .filter((player): player is Player => Boolean(player))
      .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'))

    if (pairPlayers.length !== 2) return

    const existing = stats.get(key) ?? {
      pairKey: key,
      playerIds: [pairPlayers[0].id, pairPlayers[1].id] as [string, string],
      names: [pairPlayers[0].name, pairPlayers[1].name] as [string, string],
      label: `${pairPlayers[0].name} & ${pairPlayers[1].name}`,
      photoUrls: [pairPlayers[0].photoUrl, pairPlayers[1].photoUrl] as [string, string],
      games: 0,
      wins: 0,
      losses: 0,
      winRate: 0,
      minimumGames: 0,
      isQualified: false,
      maxWinStreak: 0,
      maxLossStreak: 0,
      sampleSize: 'small' as const,
    }

    existing.games += 1
    if (won) {
      existing.wins += 1
      existing.maxWinStreak = Math.max(existing.maxWinStreak, updateStreak(streaks, key, 'win'))
    } else {
      existing.losses += 1
      existing.maxLossStreak = Math.max(existing.maxLossStreak, updateStreak(streaks, key, 'loss'))
    }
    stats.set(key, existing)
  }

  const chronologicalGames = [...games].sort(compareChronologically)
  for (const game of chronologicalGames) {
    addResult(game.winnerIds, true)
    addResult(game.loserIds, false)
  }

  const minimumGames = minimumGamesForRanking(referenceGames([...stats.values()].map(stat => stat.games)))

  return [...stats.values()]
    .map((stat) => ({
      ...stat,
      winRate: percentage(stat.wins, stat.games),
      minimumGames,
      isQualified: stat.games >= minimumGames,
      sampleSize: stat.games >= minimumGames ? 'established' as const : 'small' as const,
    }))
    .sort((a, b) =>
      Number(b.isQualified) - Number(a.isQualified)
      || b.wins * a.games - a.wins * b.games
      || b.games - a.games
      || a.label.localeCompare(b.label, 'pt-BR'),
    )
}

export function getHeadToHeadStats(players: Player[], games: Game[]): HeadToHeadStat[] {
  const pairs = getPairStats(players, games)
  const pairByKey = new Map(pairs.map((pair) => [pair.pairKey, pair]))
  const matchups = new Map<string, HeadToHeadStat>()

  for (const game of games) {
    const winnerKey = pairKey(game.winnerIds)
    const loserKey = pairKey(game.loserIds)
    const winner = pairByKey.get(winnerKey)
    const loser = pairByKey.get(loserKey)
    if (!winner || !loser) continue

    const keys = [winnerKey, loserKey].sort()
    const matchupKey = keys.join('::vs::')
    const labels = keys.map((key) => pairByKey.get(key)?.label ?? key) as [string, string]
    const existing = matchups.get(matchupKey) ?? {
      matchupKey,
      pairLabels: labels,
      games: 0,
      scoreByPair: { [labels[0]]: 0, [labels[1]]: 0 },
      leaderLabel: labels[0],
      leaderWins: 0,
      trailerWins: 0,
      rivalryLabel: 'Primeiro confronto' as const,
    }

    existing.games += 1
    existing.scoreByPair[winner.label] = (existing.scoreByPair[winner.label] ?? 0) + 1
    matchups.set(matchupKey, existing)
  }

  return [...matchups.values()]
    .map((matchup) => {
      const [first, second] = matchup.pairLabels
      const ordered = [
        { label: first, wins: matchup.scoreByPair[first] ?? 0 },
        { label: second, wins: matchup.scoreByPair[second] ?? 0 },
      ].sort((a, b) => b.wins - a.wins || a.label.localeCompare(b.label, 'pt-BR'))
      const rivalryLabel: HeadToHeadStat['rivalryLabel'] = matchup.games === 1
        ? 'Primeiro confronto'
        : ordered[0].wins === ordered[1].wins
          ? 'Duelo aberto'
          : 'Carrasco da rodada'

      return {
        ...matchup,
        leaderLabel: ordered[0].label,
        leaderWins: ordered[0].wins,
        trailerWins: ordered[1].wins,
        rivalryLabel,
      }
    })
    .sort((a, b) => b.games - a.games || a.matchupKey.localeCompare(b.matchupKey, 'pt-BR'))
}

export function getPartnerImpactRankings(
  players: Player[],
  games: Game[],
): { positive: PartnerImpactStat[]; negative: PartnerImpactStat[] } {
  const eligiblePlayers = playerMap(players)
  const totals = new Map<string, { games: number; wins: number }>()
  const pairs = new Map<string, { games: number; wins: number }>()

  const addTeam = (ids: [string, string], won: boolean) => {
    const realIds = [...new Set(ids)].filter((id) => eligiblePlayers.has(id))

    for (const id of realIds) {
      const record = totals.get(id) ?? { games: 0, wins: 0 }
      record.games += 1
      if (won) record.wins += 1
      totals.set(id, record)
    }

    if (realIds.length !== 2) return

    for (const candidateId of realIds) {
      const partnerId = realIds.find((id) => id !== candidateId)!
      const key = `${candidateId}::${partnerId}`
      const record = pairs.get(key) ?? { games: 0, wins: 0 }
      record.games += 1
      if (won) record.wins += 1
      pairs.set(key, record)
    }
  }

  for (const game of games) {
    addTeam(game.winnerIds, true)
    addTeam(game.loserIds, false)
  }

  const impacts: PartnerImpactStat[] = []

  for (const candidate of eligiblePlayers.values()) {
    let excessWins = 0
    let comparedGames = 0
    let partnerCount = 0

    for (const partner of eligiblePlayers.values()) {
      if (partner.id === candidate.id) continue

      const together = pairs.get(`${candidate.id}::${partner.id}`)
      const total = totals.get(partner.id)
      if (!together || !total) continue

      const otherGames = total.games - together.games
      if (otherGames === 0) continue

      const otherWins = total.wins - together.wins
      const usualWinRate = (otherWins + 2) / (otherGames + 4)
      excessWins += together.wins - usualWinRate * together.games
      comparedGames += together.games
      partnerCount += 1
    }

    if (
      comparedGames < PARTNER_IMPACT_MINIMUM_GAMES
      || partnerCount < PARTNER_IMPACT_MINIMUM_PARTNERS
    ) continue

    // Quatro jogos virtuais reduzem o peso de amostras pequenas.
    const impactPercentagePoints = Number((100 * excessWins / (comparedGames + 4)).toFixed(1))
    if (impactPercentagePoints === 0) continue

    impacts.push({
      playerId: candidate.id,
      name: candidate.name,
      photoUrl: candidate.photoUrl,
      impactPercentagePoints,
      comparedGames,
      partnerCount,
    })
  }

  const byStrength = (a: PartnerImpactStat, b: PartnerImpactStat) =>
    Math.abs(b.impactPercentagePoints) - Math.abs(a.impactPercentagePoints)
    || b.comparedGames - a.comparedGames
    || b.partnerCount - a.partnerCount
    || a.name.localeCompare(b.name, 'pt-BR')

  return {
    positive: impacts.filter((row) => row.impactPercentagePoints > 0).sort(byStrength).slice(0, 2),
    negative: impacts.filter((row) => row.impactPercentagePoints < 0).sort(byStrength).slice(0, 2),
  }
}

export function filterGamesByPeriod(
  games: Game[],
  period: PeriodFilter,
  now = new Date(),
): Game[] {
  if (period === 'all') return [...games]

  const start = new Date(now)
  if (period === 'today') start.setHours(0, 0, 0, 0)
  else start.setDate(start.getDate() - 30)

  return games.filter((game) => new Date(game.playedAt) >= start)
}
