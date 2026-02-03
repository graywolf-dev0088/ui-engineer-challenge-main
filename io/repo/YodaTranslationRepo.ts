import type { FunTranslationsTranslationDto } from "io/codec/fun-translation";

const yodify = (text: string) => {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length <= 3) return `${text.trim()}, hmm.`;
  return `${words.slice(1).join(" ")} ${words[0]}, hmm.`;
};

class YodaTranslationRepo {
  async translate(text: string): Promise<FunTranslationsTranslationDto> {
    // Real API (rate-limited); kept here for reference:
    // const response = await fetch("https://api.funtranslations.com/translate/yoda.json", {
    //   method: "POST",
    //   headers: { "content-type": "application/json" },
    //   body: JSON.stringify({ text }),
    // });
    // return (await response.json()) as FunTranslationsTranslationDto;

    const base = (await import(
      "../mocks/api.funtranslations.com_translate_yoda.json.json"
    )) as FunTranslationsTranslationDto;

    return {
      ...base,
      contents: {
        ...base.contents,
        text,
        translated: yodify(text),
        translation: "yoda",
      },
    };
  }
}

export default YodaTranslationRepo;
