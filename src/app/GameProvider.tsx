import {
  createContext,
  useLayoutEffect,
  useContext,
  useReducer,
  type Dispatch,
  type ReactNode,
} from "react";
import { gameReducer, type GameAction } from "./gameReducer";
import { createSession, loadSession, saveSession } from "../engine/session";
import type { SessionState } from "../types/game";
const GameContext = createContext<{
  state: SessionState;
  dispatch: Dispatch<GameAction>;
} | null>(null);
export function GameProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(gameReducer, undefined, () => {
    const seed =
      globalThis.crypto?.getRandomValues(new Uint32Array(1))[0] ??
      Date.now() >>> 0;
    const fallback = createSession("sl", seed);
    try {
      return loadSession(localStorage, fallback);
    } catch {
      return fallback;
    }
  });
  useLayoutEffect(() => {
    try {
      saveSession(localStorage, state);
    } catch {
      /* Private browsing can block storage. */
    }
  }, [state]);
  return (
    <GameContext.Provider value={{ state, dispatch }}>
      {children}
    </GameContext.Provider>
  );
}
export function useGame() {
  const game = useContext(GameContext);
  if (!game) throw new Error("GameProvider required");
  return game;
}
