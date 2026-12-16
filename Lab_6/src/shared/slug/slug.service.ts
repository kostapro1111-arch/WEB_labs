import { Injectable } from '@nestjs/common';

/** Транслітерація українського алфавіту (спрощено за правилами КМУ 2010). */
const UA_TO_LATIN: Record<string, string> = {
  а: 'a', б: 'b', в: 'v', г: 'h', ґ: 'g', д: 'd', е: 'e', є: 'ie', ж: 'zh',
  з: 'z', и: 'y', і: 'i', ї: 'i', й: 'i', к: 'k', л: 'l', м: 'm', н: 'n',
  о: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f', х: 'kh', ц: 'ts',
  ч: 'ch', ш: 'sh', щ: 'shch', ь: '', ю: 'iu', я: 'ia',
  // літери, поширені в російських назвах
  ё: 'e', ы: 'y', э: 'e', ъ: '',
};

@Injectable()
export class SlugService {
  /**
   * "Pro Laptop 16" -> "pro-laptop-16"
   * "Основи Git та GitHub" -> "osnovy-git-ta-github"
   */
  generateSlug(title: string): string {
    // кожна кирилична літера замінюється на латинський відповідник
    const transliterated = title
      .toLowerCase()
      .replace(/[\u0400-\u04FF]/g, (char) => UA_TO_LATIN[char] ?? '');

    return transliterated
      .replace(/[ʼ’'`]/g, '') // апострофи видаляються
      .replace(/[^a-z0-9]+/g, '-') // усе, крім латиниці й цифр -> дефіс
      .replace(/^-+|-+$/g, ''); // обрізаємо дефіси по краях
  }
}
