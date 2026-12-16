import { SlugService } from './slug.service.js';

describe('SlugService', () => {
  const service = new SlugService();

  it('замінює пробіли дефісами та переводить у нижній регістр', () => {
    expect(service.generateSlug('Pro Laptop 16')).toBe('pro-laptop-16');
  });

  it('транслітерує українську назву', () => {
    expect(service.generateSlug('Основи Git та GitHub')).toBe(
      'osnovy-git-ta-github',
    );
    expect(service.generateSlug('Їжак щедрий')).toBe('izhak-shchedryi');
  });

  it('прибирає спецсимволи та зайві дефіси', () => {
    expect(service.generateSlug('  Node.js: просунуті патерни!  ')).toBe(
      'node-js-prosunuti-paterny',
    );
  });

  it('повертає порожній рядок, якщо немає літер і цифр', () => {
    expect(service.generateSlug('!!!')).toBe('');
  });
});
