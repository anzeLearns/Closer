import { en } from "./en";
import { sl } from "./sl";
import type { Language } from "../types/game";
export const copy = (language: Language) => (language === "sl" ? sl : en);
