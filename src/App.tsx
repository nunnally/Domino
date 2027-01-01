import { lazy, Suspense, useCallback, useEffect, useState } from "react";

import { AppShell, type PageId } from "./components/AppShell";

import { GameForm } from "./features/games/GameForm";
import { PinGate } from "./features/games/PinGate";

import { Dashboard } from "./features/rankings/Dashboard";
import { HeadToHeadPage } from "./features/rankings/HeadToHeadPage";
import { RankingsPage } from "./features/rankings/RankingsPage";

import { HistoryPage } from "./features/history/HistoryPage";
import { PlayersPage } from "./features/players/PlayersPage";
import { PlayerComparePage } from "./features/players/PlayerComparePage";
import { PlayerProfilePage } from "./features/players/PlayerProfilePage";
import { HouseRulesPage } from "./features/regimento/HouseRulesPage";
import { NewYearWelcome } from "./features/new-year/NewYearWelcome";

import { createRepository, type DominoRepository } from "./lib/repository";

import type { Game, PeriodFilter, Player } from "./lib/types";

const ChristmasPage = lazy(() => import("./features/christmas/ChristmasPage"));

interface AppProps {
  repository?: DominoRepository;
}

const SHARED_PIN = import.meta.env.VITE_SHARED_PIN || "1234";
const SAVED_PIN_KEY = "domino-zaaaap:shared-pin:v1";

const pageIds: PageId[] = [
  "home",
  "rankings",
  "rivalries",
  "players",
  "history",
  "new-game",
  "regimento",
  "natal",
];

const pageFromHash = (): PageId => {
  const candidate = window.location.hash.replace(/^#\/?/, "").split("?")[0].toLowerCase();

  if (candidate === "players/compare" || candidate.startsWith("players/")) {
    return "players";
  }

  return pageIds.includes(candidate as PageId) ? (candidate as PageId) : "home";
};

const playerRouteFromHash = () => {
  const candidate = window.location.hash.replace(/^#\/?/, "");
  if (candidate.startsWith("players/compare")) {
    const query = candidate.split("?")[1];
    return { type: "compare" as const, initialPlayerId: query || undefined };
  }
  if (candidate.startsWith("players/")) return { type: "profile" as const, playerId: candidate.slice("players/".length) };
  return { type: "list" as const };
};

export function App({ repository: suppliedRepository }: AppProps) {
  const [repository, setRepository] = useState<DominoRepository | null>(
    suppliedRepository ?? null,
  );

  const [players, setPlayers] = useState<Player[]>([]);
  const [games, setGames] = useState<Game[]>([]);

  const [page, setPage] = useState<PageId>(pageFromHash);
  const [playerRoute, setPlayerRoute] = useState(playerRouteFromHash);

  const [period, setPeriod] = useState<PeriodFilter>("all");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [unlocked, setUnlocked] = useState(() => {
    try {
      return localStorage.getItem(SAVED_PIN_KEY) === SHARED_PIN;
    } catch {
      return false;
    }
  });

  const loadData = useCallback(async (activeRepository: DominoRepository) => {
    setLoading(true);
    setError("");

    try {
      const [nextPlayers, nextGames] = await Promise.all([
        activeRepository.listPlayers(),
        activeRepository.listGames(),
      ]);

      setPlayers(nextPlayers);
      setGames(nextGames);
    } catch {
      setError("Não conseguimos carregar a mesa. Tente novamente.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    const boot = async () => {
      const activeRepository = suppliedRepository ?? (await createRepository());

      if (cancelled) {
        return;
      }

      setRepository(activeRepository);

      await loadData(activeRepository);
    };

    void boot();

    return () => {
      cancelled = true;
    };
  }, [loadData, suppliedRepository]);

  useEffect(() => {
    const syncPage = () => {
      setPage(pageFromHash());
      setPlayerRoute(playerRouteFromHash());
    };

    window.addEventListener("hashchange", syncPage);

    return () => {
      window.removeEventListener("hashchange", syncPage);
    };
  }, []);

  const navigate = (nextPage: PageId) => {
    setPage(nextPage);

    window.location.hash = nextPage === "home" ? "" : nextPage;

    window.scrollTo?.({
      top: 0,
      behavior: "smooth",
    });
  };

  const navigateHash = (hash: string) => {
    window.location.hash = hash;
    setPage(pageFromHash());
    setPlayerRoute(playerRouteFromHash());
    window.scrollTo?.({ top: 0, behavior: "smooth" });
  };

  const unlock = (pin: string) => {
    try {
      localStorage.setItem(SAVED_PIN_KEY, pin);
    } catch {
      // O desbloqueio continua válido nesta sessão mesmo se o storage estiver indisponível.
    }
    setUnlocked(true);
  };

  const addGame = async (draft: import("./lib/validation").GameDraft) => {
    if (!repository) {
      throw new Error("Repositório indisponível");
    }

    const now = new Date().toISOString();

    await repository.addGame({
      ...draft,
      id: crypto.randomUUID(),
      createdAt: now,
    });

    await loadData(repository);

    navigate("home");
  };

const addPlayer = async (
  name: string,
  photoUrl: string,
  catchphrase: string,
) => {
  if (!repository) {
    throw new Error("Repositório indisponível");
  }

  const avatarSeed = encodeURIComponent(
    name
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, ""),
  );

  await repository.addPlayer({
    id: crypto.randomUUID(),

    name,

    photoUrl:
      photoUrl ||
      `https://api.dicebear.com/10.x/thumbs/svg?seed=${avatarSeed}`,

    ...(catchphrase.trim()
      ? { catchphrase: catchphrase.trim() }
      : {}),

    active: true,

    createdAt: new Date().toISOString(),
  });

  await loadData(repository);
};

const updatePlayer = async (
  player: Player,
  changes: Partial<
    Pick<Player, "name" | "photoUrl" | "catchphrase" | "active">
  >,
) => {
  if (!repository) {
    throw new Error("Repositório indisponível");
  }

  await repository.updatePlayer(player.id, changes);

  await loadData(repository);
};

  return (
    <AppShell activePage={page} onNavigate={navigate} theme={page === "natal" ? "christmas" : undefined}>
      <NewYearWelcome />
      {loading && (
        <div className="page-wrap loading-grid" aria-label="Carregando ranking">
          <span />
          <span />
          <span />
        </div>
      )}

      {error && (
        <section className="page-wrap error-panel" role="alert">
          <strong>Ops, a rodada travou.</strong>

          <p>{error}</p>

          {repository && (
            <button
              className="button button-secondary"
              type="button"
              onClick={() => void loadData(repository)}
            >
              Tentar novamente
            </button>
          )}
        </section>
      )}

      {!loading && !error && page === "home" && (
        <Dashboard
          players={players}
          games={games}
          period={period}
          onPeriodChange={setPeriod}
          onShowRankings={() => navigate("rankings")}
          onNewGame={() => navigate("new-game")}
        />
      )}

      {!loading && !error && page === "natal" && (
        <Suspense fallback={<div className="page-wrap loading-grid" aria-label="Carregando Natal"><span /><span /><span /></div>}>
          <ChristmasPage players={players} games={games} onNewGame={() => navigate("new-game")} />
        </Suspense>
      )}

      {!loading && !error && page === "new-game" && !unlocked && (
        <PinGate
          expectedPin={SHARED_PIN}
          onUnlock={unlock}
        />
      )}

      {!loading && !error && page === "new-game" && unlocked && (
        <GameForm
          players={players}
          onSave={addGame}
          onCancel={() => navigate("home")}
        />
      )}

      {!loading && !error && page === "rankings" && (
        <RankingsPage players={players} games={games} />
      )}

      {!loading && !error && page === "rivalries" && (
        <HeadToHeadPage players={players} games={games} />
      )}

      {!loading && !error && page === "players" && (
        playerRoute.type === "profile" ? (() => {
          const player = players.find((candidate) => candidate.id === playerRoute.playerId);
          return player ? <PlayerProfilePage player={player} players={players} games={games} onBack={() => navigateHash("players")} onCompare={() => navigateHash(`players/compare?${player.id}`)} /> : <PlayersPage players={players} editable={unlocked} onAddPlayer={addPlayer} onUpdatePlayer={updatePlayer} onOpenProfile={(id) => navigateHash(`players/${id}`)} onCompare={() => navigateHash("players/compare")} />;
        })() : playerRoute.type === "compare" ? <PlayerComparePage players={players} games={games} initialPlayerIds={playerRoute.initialPlayerId ? [playerRoute.initialPlayerId] : []} onBack={() => navigateHash("players")} onOpenProfile={(id) => navigateHash(`players/${id}`)} /> : <PlayersPage players={players} editable={unlocked} onAddPlayer={addPlayer} onUpdatePlayer={updatePlayer} onOpenProfile={(id) => navigateHash(`players/${id}`)} onCompare={() => navigateHash("players/compare")} />
      )}

      {!loading && !error && page === "history" && (
        <HistoryPage players={players} games={games} />
      )}

{!loading && !error && page === "regimento" && (
  <HouseRulesPage />
)}
    </AppShell>
  );
}
