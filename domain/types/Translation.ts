import type { Engine } from "./Engine";

type Translation = {
  engine: Engine;
  sourceText: string;
  translatedText: string;
};

export type { Translation };
