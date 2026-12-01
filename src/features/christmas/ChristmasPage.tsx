import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { ArrowRight, CalendarDays, Crown, Flame, Gift, Medal, Music2, Pause, Snowflake, Sparkles, Star, Trophy, Users } from "lucide-react";

import { DominoTile } from "../../components/DominoTile";
import { PlayerAvatar } from "../../components/PlayerAvatar";
import { getIndividualStats, getPairStats } from "../../lib/stats";
import type { Game, Player } from "../../lib/types";
import { RankingTable } from "../rankings/RankingTable";
import { createChristmasMusic } from "./christmasMusic";
import { CHRISTMAS_SEASON } from "./season";
import { SeasonCount } from "./SeasonCount";
import "./christmas.css";

interface ChristmasPageProps {
  players: Player[];
  games: Game[];
  onNewGame: () => void;
}

export default function ChristmasPage({ players, games, onNewGame }: ChristmasPageProps) {
  const [snow, setSnow] = useState(true);
  const [playing, setPlaying] = useState(false);
  const [musicError, setMusicError] = useState("");
  const [musicBusy, setMusicBusy] = useState(false);
  const [fullRanking, setFullRanking] = useState(false);
  const music = useRef<ReturnType<typeof createChristmasMusic> | null>(null);

  useEffect(() => () => music.current?.dispose(), []);

  const seasonGames = useMemo(() => games.filter(({ playedAt }) => {
    const time = Date.parse(playedAt);
    return time >= Date.parse(CHRISTMAS_SEASON.startsAt) && time < Date.parse(CHRISTMAS_SEASON.endsAt);
  }), [games]);
  const individuals = useMemo(() => getIndividualStats(players, seasonGames).filter(({ games: count }) => count > 0), [players, seasonGames]);
  const pairs = useMemo(() => getPairStats(players, seasonGames), [players, seasonGames]);
  const qualified = individuals.filter(({ isQualified }) => isQualified);
  const champions = qualified.filter(({ score }) => score === qualified[0]?.score);
  const qualifiedPairs = pairs.filter(pair => pair.isQualified);
  const winningPairs = qualifiedPairs.filter(({ wins, games }) => wins === qualifiedPairs[0]?.wins && games === qualifiedPairs[0]?.games);
  const records = [
    { label: "Mão mais quente", icon: Flame, metric: "maxWinStreak" as const, unit: "vitórias seguidas", color: "red" },
    { label: "Rei da gabuada", icon: Gift, metric: "gabuadas" as const, unit: "gabuadas", color: "gold" },
    { label: "Não largou a mesa", icon: Users, metric: "games" as const, unit: "partidas jogadas", color: "green" },
  ].map((record) => {
    const value = Math.max(0, ...individuals.map((player) => player[record.metric]));
    return { ...record, value, winners: value > 0 ? individuals.filter((player) => player[record.metric] === value) : [] };
  });
  const preseasonGames = games.filter(({ playedAt }) => Date.parse(playedAt) >= Date.parse(CHRISTMAS_SEASON.preseasonStartsAt) && Date.parse(playedAt) < Date.parse(CHRISTMAS_SEASON.nextSeasonStartsAt));
  const preseasonDate = new Date(CHRISTMAS_SEASON.preseasonStartsAt).toLocaleDateString("pt-BR", { day: "numeric", month: "long", timeZone: "America/Sao_Paulo" });

  const toggleMusic = async () => {
    if (playing) {
      music.current?.stop();
      setPlaying(false);
      return;
    }
    setMusicBusy(true);
    setMusicError("");
    try {
      music.current ??= createChristmasMusic();
      await music.current.play();
      setPlaying(true);
    } catch {
      setMusicError("O som não iniciou. Toque novamente para tentar.");
    } finally {
      setMusicBusy(false);
    }
  };

  return (
    <div className="natal-page">
      <img className="natal-forest" src={`${import.meta.env.BASE_URL}assets/natal/snowy-pines.png`} width={2172} height={724} alt="" aria-hidden="true" loading="lazy" />
      {snow && <div className="natal-snow" aria-hidden="true">
        {Array.from({ length: 24 }, (_, index) => <span key={index} style={{
          "--snow-left": `${(index * 43 + 9) % 100}%`,
          "--snow-delay": `${-(index * 0.9)}s`,
          "--snow-time": `${9 + index % 7}s`,
          "--snow-size": `${3 + index % 4}px`,
        } as CSSProperties} />)}
      </div>}

      <div className="page-wrap natal-content">
        <header className="natal-intro">
          <div className="natal-garland" aria-hidden="true">
            <svg className="natal-light-cord" viewBox="0 0 1200 80" preserveAspectRatio="none">
              <path className="natal-cord-outline" d="M0 5 Q200 57 400 5 Q600 57 800 5 Q1000 57 1200 5" />
              <path className="natal-cord-color" d="M0 5 Q200 57 400 5 Q600 57 800 5 Q1000 57 1200 5" />
            </svg>
            {Array.from({ length: 15 }, (_, index) => {
              const position = ((index % 5) + 0.5) / 5;
              return <span className={`natal-light natal-light-${index % 3}`} key={index} style={{
                "--light-left": `${(index + 0.5) / 15 * 100}%`,
                "--light-top": `${5 + 104 * position * (1 - position)}px`,
                "--light-tilt": `${(0.5 - position) * 18}deg`,
                "--light-delay": `${-(index % 5) * 0.8}s`,
              } as CSSProperties}><span className="natal-light-glass" /></span>;
            })}
          </div>
          <div className="natal-toolbar">
            <span className="natal-season"><Sparkles size={19} /> Natal da mesa · {CHRISTMAS_SEASON.year}{!CHRISTMAS_SEASON.closed && <small>Prévia da premiação</small>}</span>
            <div className="natal-controls">
              <button type="button" className="natal-control" onClick={() => setSnow((value) => !value)} aria-pressed={snow} aria-label={snow ? "Desligar neve" : "Ligar neve"}><Snowflake size={18} /><span>Neve</span></button>
              <button type="button" className="natal-control" onClick={() => void toggleMusic()} aria-pressed={playing} disabled={musicBusy} aria-label={playing ? "Pausar música de Natal" : "Tocar música de Natal"}>{playing ? <Pause size={18} /> : <Music2 size={18} />}<span>{musicBusy ? "Iniciando…" : playing ? "Pausar música" : "Entrar no clima"}</span></button>
            </div>
          </div>
          {musicError && <p className="natal-music-error" role="alert">{musicError}</p>}
        </header>

        <section className="natal-champion" aria-labelledby="natal-champion-heading">
          <span className="natal-hero-year" aria-hidden="true">{CHRISTMAS_SEASON.year}</span>
          <img className="natal-champion-tree" src={`${import.meta.env.BASE_URL}assets/natal/tree-presents.png`} width={1024} height={1536} alt="" aria-hidden="true" />
          <div className="natal-champion-content">
            <span className="natal-title-ribbon"><Trophy size={22} />{champions.length > 1 ? "Campeões da season" : "Campeão da season"} {CHRISTMAS_SEASON.year}</span>
            <h1 id="natal-champion-heading">O ano tem <span>dono.</span><Sparkles aria-hidden="true" /></h1>
            {champions.length ? champions.map((champion) => <article className="natal-champion-player" key={champion.playerId}>
              <div className="natal-champion-portrait">
                <div className="natal-champion-sparkles" aria-hidden="true"><Star /><Sparkles /><Star /></div>
                <Crown className="natal-champion-crown" aria-hidden="true" />
                <PlayerAvatar name={champion.name} photoUrl={champion.photoUrl} mood="champion" />
                <span className="natal-winner-seal"><Trophy size={18} /> {CHRISTMAS_SEASON.year}</span>
              </div>
              <div className="natal-champion-copy">
                <h2>{champion.name}</h2>
                {champion.catchphrase && <p className="natal-champion-phrase">“{champion.catchphrase}”</p>}
                <p className="natal-champion-score"><Medal aria-hidden="true" /><strong>{champion.score.toLocaleString("pt-BR")}</strong><span>Score</span></p>
                <p className="natal-champion-record"><b>{champion.wins} vitórias</b> · {champion.losses} derrotas</p>
              </div>
            </article>) : <p className="natal-empty">O título ainda está em disputa. A mesa precisa de mais partidas para ter um campeão classificado.</p>}
            <p className="natal-champion-footnote"><span />{CHRISTMAS_SEASON.closed ? "Temporada encerrada · título pelo maior Score" : "Liderança atual · título definido no encerramento"}</p>
          </div>
        </section>

        <section className="natal-season-recap" aria-labelledby="natal-recap-heading">
          <header className="natal-recap-heading"><h2 id="natal-recap-heading">Uma temporada para lembrar.</h2><Sparkles aria-hidden="true" /></header>
          <div className="natal-recap-body">
          <div className="natal-pair-winners" aria-labelledby="natal-pair-heading">
            <Trophy className="natal-pair-watermark" aria-hidden="true" />
            <h3 id="natal-pair-heading"><Trophy size={25} />{winningPairs.length > 1 ? "Duplas campeãs" : "Dupla campeã"}</h3>
            {winningPairs.length ? winningPairs.map((pair) => <article className="natal-pair-player" key={pair.pairKey}>
              <div className="natal-pair-avatars">{pair.names.map((name, index) => <PlayerAvatar key={pair.playerIds[index]} name={name} photoUrl={pair.photoUrls[index]} mood="champion" />)}</div>
              <div><h4>{pair.label}</h4><p><b>{pair.winRate.toLocaleString('pt-BR')}% de aproveitamento</b></p><p>{pair.wins} vitórias em {pair.games} partidas</p><small>Melhor aproveitamento entre as duplas classificadas</small></div>
            </article>) : <p>Ainda não há dupla classificada nesta temporada.</p>}
          </div>
          <div className="natal-season-numbers" aria-label="A temporada em números">
            <div className="natal-total-games"><SeasonCount value={seasonGames.length} /><span>partidas<br />disputadas</span></div>
            <div className="natal-number-details"><p><Users size={19} aria-hidden="true" /><SeasonCount value={individuals.length} /><span>jogadores</span></p><p><DominoTile left={2} right={5} /><SeasonCount value={pairs.length} /><span>duplas</span></p></div>
            <DominoTile left={6} right={6} className="natal-recap-domino" />
          </div>
          </div>
          <div className="natal-recap-bow" aria-hidden="true"><Gift /></div>
        </section>

        <section className="natal-awards" aria-labelledby="natal-awards-heading">
          <div className="natal-section-heading"><h2 id="natal-awards-heading">Os outros presentes da mesa</h2><Gift aria-hidden="true" /></div>
          <div className="natal-award-list">
            {records.map(({ label, icon: Icon, value, winners, unit, color }) => <article className={`natal-award natal-award-${color}`} key={label}>
              <div className="natal-award-icon"><Icon size={26} aria-hidden="true" /></div>
              <h3>{label}</h3>
              <div className="natal-award-winners">{winners.length ? winners.map((winner) => <div className="natal-award-person" key={winner.playerId}><PlayerAvatar name={winner.name} photoUrl={winner.photoUrl} mood="happy" /><strong>{winner.name}</strong></div>) : <strong>Ainda sem vencedor</strong>}</div>
              <p><b>{value}</b> {unit}</p>
            </article>)}
          </div>
        </section>

        <section className="natal-final-ranking" aria-labelledby="natal-ranking-heading">
          <div className="natal-section-heading"><h2 id="natal-ranking-heading"><Medal size={25} />{CHRISTMAS_SEASON.closed ? "Classificação final" : "Classificação da temporada"}</h2><button className="natal-control" onClick={() => setFullRanking((value) => !value)} aria-expanded={fullRanking}>{fullRanking ? "Recolher" : "Ver todos"}</button></div>
          {individuals.length ? <RankingTable rows={individuals} limit={fullRanking ? undefined : 6} /> : <p className="natal-empty">Nenhuma partida registrada nesta temporada.</p>}
        </section>

        <section className="natal-preseason" aria-labelledby="natal-preseason-heading">
          <span className="natal-preseason-year" aria-hidden="true">2027</span>
          <div className="natal-preseason-copy">
            <span className="natal-preseason-date"><CalendarDays size={18} /> A partir de {preseasonDate}</span>
            <h2 id="natal-preseason-heading">Pré-season 2027</h2>
            <p>O título fica.<br /><strong>A disputa recomeça.</strong></p>
            <span className="natal-preseason-status">{preseasonGames.length ? `${preseasonGames.length} partidas de aquecimento` : "Mesa pronta para o próximo capítulo."}</span>
            <button className="natal-control" onClick={onNewGame}>Registrar partida <ArrowRight size={18} /></button>
          </div>
          <div className="natal-preseason-decoration" aria-hidden="true"><Gift /><DominoTile left={2} right={6} /></div>
        </section>
        <footer className="natal-footer"><Snowflake size={20} /><p>Um ano de grandes partidas. E o melhor ainda vem aí.<span>Feliz Natal, mesa.</span></p><Snowflake size={20} /></footer>
      </div>
    </div>
  );
}
