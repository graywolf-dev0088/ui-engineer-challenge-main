import type { FunTranslationsTranslationDto } from "io/codec/fun-translation";

const piratify = (text: string) => {
  const t = text.trim();
  if (!t) return "Arrr!";
  return (
    t
      .replace(/\bmy\b/gi, "me")
      .replace(/\bfriend\b/gi, "matey")
      .replace(/\bis\b/gi, "be") + " Arrr!"
  );
};

class PirateTranslationRepo {
  async translate(text: string): Promise<FunTranslationsTranslationDto> {
    // Real API (rate-limited); kept here for reference:
    // const response = await fetch("https://api.funtranslations.com/translate/pirate.json", {
    //   method: "POST",
    //   headers: { "content-type": "application/json" },
    //   body: JSON.stringify({ text }),
    // });
    // return (await response.json()) as FunTranslationsTranslationDto;

    const base = (await import(
      "../mocks/api.funtranslations.com_translate_pirate.json.json"
    )) as FunTranslationsTranslationDto;

    return {
      ...base,
      contents: {
        ...base.contents,
        text,
        translated: piratify(text),
        translation: "pirate",
      },
    };
  }
}

export default PirateTranslationRepo;

