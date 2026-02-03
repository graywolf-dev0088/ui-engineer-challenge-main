import type { Translation } from "domain/types/Translation";

type FunTranslationsSuccessDto = {
  total: number;
};

type FunTranslationsContentsDto = {
  translated: string;
  text: string;
  translation: string;
};

export type FunTranslationsTranslationDto = {
  success: FunTranslationsSuccessDto;
  contents: FunTranslationsContentsDto;
};

const fromDto = (dto: FunTranslationsTranslationDto): Translation => {
  // The API returns the engine name as `contents.translation` (e.g. "yoda", "pirate")
  return {
    engine: dto.contents.translation as Translation["engine"],
    sourceText: dto.contents.text,
    translatedText: dto.contents.translated,
  };
};

export { fromDto };
