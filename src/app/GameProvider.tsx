import {
  createContext,
  useContext,
  useReducer,
  type Dispatch,
  type ReactNode,
} from "react";
import { gameReducer, type GameAction } from "./gameReducer";
import { createSession } from "../engine/session";
import type { SessionState } from "../types/game";
const GameContext = createContext<{
  state: SessionState;
  dispatch: Dispatch<GameAction>;
} | null>(null);
export function GameProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(gameReducer, createSession("en"));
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
