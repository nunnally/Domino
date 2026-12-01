import { useState, type ReactNode } from "react";
import { ArrowRight, Crown, Medal, Trophy } from "lucide-react";

import { DominoTile } from "../../components/DominoTile";
import { PlayerAvatar } from "../../components/PlayerAvatar";

import {
  filterGamesByPeriod,
  getHeadToHeadStats,
  getIndividualStats,
  getPairStats,
} from "../../lib/stats";

import type { Game, PeriodFilter, Player } from "../../lib/types";

import { LeaderCard } from "./LeaderCard";
import { LanternCard } from "./LanternCard";
import { RankingTable } from "./RankingTable";

interface DashboardProps {
  players: Player[];
  games: Game[];
  period: PeriodFilter;
  onPeriodChange: (period: PeriodFilter) => void;
  onShowRankings: () => void;
  onNewGame: () => void;
  intro?: ReactNode;
  rankingLimit?: number;
  showRankingsLabel?: string;
}

const periodLabels: Record<PeriodFilter, string> = {
  today: "Hoje",
  "30d": "30 dias",
  all: "Geral",
};

export function Dashboard({
  players,
  games,
  period,
  onPeriodChange,
  onShowRankings,
  onNewGame,
  intro,
  rankingLimit = 6,
  showRankingsLabel = "Ver completo",
}: DashboardProps) {
  const [phraseSelection, setPhraseSelection] = useState<{
    period: PeriodFilter;
    playerId: string;
    expanded: boolean;
  } | null>(null);
  const periodGames = filterGamesByPeriod(games, period);

  const individuals = getIndividualStats(players, periodGames).filter(
    ({ games: played }) => played > 0,
  );

  const pairs = getPairStats(players, periodGames);
  const rivalries = getHeadToHeadStats(players, periodGames);

  const validIndividuals = individuals.filter(({ isQualified }) => isQualified);
  const podiumPlayers = [
    validIndividuals[1],
    validIndividuals[0],
    validIndividuals[2],
  ].filter(
    (player): player is (typeof validIndividuals)[number] => Boolean(player),
  );
  const leader = individuals[0];

  const leaderPlayers = leader
    ? individuals.filter(
        (player) =>
          player.score === leader.score &&
          player.isQualified === leader.isQualified,
      )
    : [];

  const lastPlayer = validIndividuals.at(-1);

  const lanternPlayers = lastPlayer
    ? validIndividuals.filter(
        (player) =>
          player.score === lastPlayer.score &&
          player.isQualified === lastPlayer.isQualified,
      )
    : [];

  const bestPair = pairs.find(pair => pair.isQualified);
  const mainRivalry = rivalries[0];

  return (
    <div className="page-wrap dashboard-page">
      {intro ?? <section className="dashboard-intro">
        <div>
          <p className="eyebrow">O placar oficial da mesa</p>

          <h1>
            Quem é pai de quem
            no <mark>dominó?</mark>
          </h1>

          <p className="intro-copy">Vitórias, derrotas, duplas.</p>
        </div>

        <div className="period-switch" aria-label="Período do ranking">
          {(Object.keys(periodLabels) as PeriodFilter[]).map((value) => (
            <button
              type="button"
              className={
                period === value ? "period-chip active" : "period-chip"
              }
              key={value}
              onClick={() => onPeriodChange(value)}
            >
              {periodLabels[value]}
            </button>
          ))}
        </div>
      </section>}

      {!leader ? (
        <section
          className="empty-state panel"
          style={{
            marginTop: "2rem",
            textAlign: "center",
            padding: "3rem 1rem",
          }}
        >
          <DominoTile left={0} right={0} />

          <p
            className="eyebrow"
            style={{
              marginTop: "1rem",
            }}
          >
            A mesa está limpa neste período
          </p>

          <h2>
            Nenhuma partida registrada{" "}
            {period === "today"
              ? "hoje"
              : period === "30d"
                ? "nos últimos 30 dias"
                : "no geral"}
            .
          </h2>

          <button
            className="button button-primary"
            type="button"
            onClick={onNewGame}
            style={{
              marginTop: "1.5rem",
            }}
          >
            Cadastrar partida
          </button>
        </section>
      ) : (
        <>
          <LeaderCard players={leaderPlayers} />

          <section className="score-strip" aria-label="Resumo do período">
            <div>
              <strong>{periodGames.length}</strong>
              <span>partidas</span>
            </div>

            <div>
              <strong>{individuals.length}</strong>
              <span>jogadores</span>
            </div>

            <div>
              <strong>{pairs.length}</strong>
              <span>duplas</span>
            </div>

            <div>
              <strong>{rivalries.length}</strong>
              <span>confrontos</span>
            </div>
          </section>

          {validIndividuals.length > 0 && (
            <section className="panel podium-panel" aria-label="Líderes do dominó">
              <div className="section-heading">
                <div>
                  <p className="eyebrow">Pódio da mesa</p>
                  <h2 className="podium-heading-title">
                    <Trophy aria-hidden="true" size={26} strokeWidth={2.5} />
                    Líderes do dominó
                  </h2>
                </div>
              </div>

              <div className="podium-grid">
                {podiumPlayers.map((player) => {
                  const place = validIndividuals.indexOf(player) + 1;
                  const phraseExpanded = phraseSelection?.playerId === player.playerId &&
                    phraseSelection?.period === period && phraseSelection.expanded;

                  return (
                    <article
                      className={`podium-card podium-place-${place}`}
                      key={player.playerId}
                      aria-label={`${place}º lugar: ${player.name}, score ${player.score}`}
                    >
                      <div className="podium-profile">
                        <div className="podium-mobile-phrase-slot">
                          {player.catchphrase && (
                            <button
                              type="button"
                              className="sticker sticker-yellow podium-mobile-phrase"
                              aria-label={`${phraseExpanded ? "Recolher" : "Ler"} frase de ${player.name}: ${player.catchphrase}`}
                              aria-expanded={Boolean(phraseExpanded)}
                              onClick={() => setPhraseSelection({
                                period, playerId: player.playerId, expanded: !phraseExpanded,
                              })}
                            >
                              <span>{player.catchphrase}</span>
                            </button>
                          )}
                        </div>
                        <div className="podium-avatar-wrap">
                          {player.catchphrase && (
                            <span className="sticker sticker-yellow podium-phrase-sticker">
                              <Trophy size={14} />
                              {player.catchphrase}
                            </span>
                          )}

                          <span
                            className="podium-crown-wrap"
                            aria-hidden="true"
                          >
                            <Crown
                              className="podium-crown podium-crown-floating"
                              strokeWidth={2.5}
                            />
                          </span>

                          <PlayerAvatar
                            name={player.name}
                            photoUrl={player.photoUrl}
                            className="podium-avatar"
                            mood={place === 1 ? "champion" : "happy"}
                          />
                        </div>

                        <div className="podium-details">
                          {place === 1 && (
                            <p className="podium-kicker">Líder individual</p>
                          )}
                          <strong>{player.name}</strong>
                          <small className="podium-record">
                            {player.wins}V · {player.losses}D
                          </small>
                          <span className="podium-score">{player.score}</span>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>

              <DominoTile
                left={4}
                right={1}
                className="podium-domino"
                label="Peça de dominó quatro um"
              />
            </section>
          )}

          <div className="dashboard-grid">
            <section className="panel ranking-panel">
              <div className="section-heading">
                <div>
                  <p className="eyebrow">Classificação geral</p>
                  <h2>Ranking dos véi</h2>
                </div>

                <button
                  className="text-button"
                  type="button"
                  onClick={onShowRankings}
                >
                  {showRankingsLabel} <ArrowRight size={18} />
                </button>
              </div>

              <RankingTable rows={individuals} limit={rankingLimit} />
            </section>

            <aside className="side-stack">
              <section className="panel pair-card">
                <span className="sticker sticker-violet">
                  <Medal size={16} /> Melhor dupla
                </span>

                {bestPair ? <>
                <div className="pair-avatars">
                  {bestPair.names.map((name, index) => (
                    <PlayerAvatar
                      key={name}
                      name={name}
                      photoUrl={bestPair.photoUrls[index]}
                      mood="happy"
                    />
                  ))}
                </div>

                <h3>
                  {bestPair.names[0]}
                  <br />
                  <span>&</span> {bestPair.names[1]}
                </h3>

                <p>
                  <strong>{bestPair.winRate.toLocaleString('pt-BR')}% de aproveitamento</strong><br />
                  {bestPair.wins} vitórias em {bestPair.games} jogos
                </p>

                <DominoTile
                  left={bestPair.wins % 7}
                  right={bestPair.losses % 7}
                  className="pair-domino"
                />
                </> : <p>Ainda não há dupla classificada neste período.</p>}
              </section>

             <LanternCard
  players={lanternPlayers}
  period={period}
/>
            </aside>
          </div>

          {mainRivalry && (
            <section className="rivalry-banner">
              <div>
                <p className="eyebrow">Confronto em destaque</p>

                <h2>
                  {mainRivalry.pairLabels[0]} <span>vs.</span>{" "}
                  {mainRivalry.pairLabels[1]}
                </h2>
              </div>

              <div className="rivalry-score">
                <strong>{mainRivalry.leaderWins}</strong>
                <span>×</span>
                <strong>{mainRivalry.trailerWins}</strong>
              </div>

              <span className="rivalry-stamp">
                {mainRivalry.rivalryLabel}
              </span>
            </section>
          )}
        </>
      )}
    </div>
  );
}
