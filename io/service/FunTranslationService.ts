import type { Engine } from "domain/types/Engine";
import type { Translation } from "domain/types/Translation";
import { fromDto } from "io/codec/fun-translation";
import PirateTranslationRepo from "io/repo/PirateTranslationRepo";
import YodaTranslationRepo from "io/repo/YodaTranslationRepo";
import { InMemoryCacheService } from "io/service/CacheService";

interface FunTranslationService {
  getTranslation(engine: Engine, text: string): Promise<Translation>;
}

class DefaultFunTranslationService implements FunTranslationService {
  private yodaRepo: YodaTranslationRepo;
  private pirateRepo: PirateTranslationRepo;

  constructor(args: { yodaRepo: YodaTranslationRepo; pirateRepo: PirateTranslationRepo }) {
    this.yodaRepo = args.yodaRepo;
    this.pirateRepo = args.pirateRepo;
  }

  async getTranslation(engine: Engine, text: string) {
    const dto =
      engine === "pirate"
        ? await this.pirateRepo.translate(text)
        : await this.yodaRepo.translate(text);

    return fromDto(dto);
  }
}

class CachedFunTranslationService implements FunTranslationService {
  private inner: FunTranslationService;
  private cache: InMemoryCacheService;

  constructor(inner: FunTranslationService, cache: InMemoryCacheService) {
    this.inner = inner;
    this.cache = cache;
  }

  async getTranslation(engine: Engine, text: string) {
    const key = `${engine}:${text}`;
    const cached = this.cache.get(key);
    if (cached) {
      return JSON.parse(cached) as Translation;
    }

    const translation = await this.inner.getTranslation(engine, text);
    this.cache.set(key, JSON.stringify(translation));
    return translation;
  }
}

const createDefaultFunTranslationService = () => {
  const service = new DefaultFunTranslationService({
    yodaRepo: new YodaTranslationRepo(),
    pirateRepo: new PirateTranslationRepo(),
  });

  return service;
};

const createCachedFunTranslationService = () => {
  // In-memory cache (per server process). Good enough to mitigate API usage in this coding challenge.
  const cache = new InMemoryCacheService();
  const inner = createDefaultFunTranslationService();
  return new CachedFunTranslationService(inner, cache);
};

export { DefaultFunTranslationService, createCachedFunTranslationService, createDefaultFunTranslationService };
