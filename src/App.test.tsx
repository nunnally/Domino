import { render, screen } from "@testing-library/react";

import { describe, expect, it } from "vitest";

import { App } from "./App";

import { createLocalRepository } from "./lib/local-repository";

import { createMemoryStorage } from "./test/memory-storage";

describe("dashboard", () => {
  it("mostra a liderança e a ação de cadastrar partida", async () => {
    render(<App repository={createLocalRepository(createMemoryStorage())} />);

    expect(
      await screen.findByRole("heading", {
        level: 2,
        name: /^césar$/i,
      }),
    ).toBeInTheDocument();

    expect(screen.getByText('Ainda não há dupla classificada neste período.')).toBeInTheDocument();
    expect(screen.getByText('Destaque provisório')).toBeInTheDocument();
    expect(screen.queryByLabelText('Líder')).not.toBeInTheDocument();

    expect(
      screen.getByRole("button", {
        name: /nova partida/i,
      }),
    ).toBeInTheDocument();
  });

  it("abre a página indicada no hash ao recarregar", async () => {
    window.location.hash = "history";

    render(<App repository={createLocalRepository(createMemoryStorage())} />);

    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: /histórico/i,
      }),
    ).toBeInTheDocument();

    window.location.hash = "";
  });

  it("abre o regimento da casa pela rota", async () => {
    window.location.hash = "regimento";

    render(<App repository={createLocalRepository(createMemoryStorage())} />);

    expect(
      await screen.findByRole("heading", {
        level: 1,
        name: /superior tribunal do dominó/i,
      }),
    ).toBeInTheDocument();

    expect(screen.getByRole("button", { name: "Regimento" })).toBeInTheDocument();
    window.location.hash = "";
  });
});
