import { TrimPipe } from './trim.pipe.js';

describe('TrimPipe', () => {
  const pipe = new TrimPipe();
  const body = { type: 'body' } as const;

  it('обрізає пробіли в окремому рядку', () => {
    expect(pipe.transform('  привіт  ', body)).toBe('привіт');
  });

  it('обрізає рядкові поля об’єкта, інші типи не чіпає', () => {
    expect(
      pipe.transform({ title: '  Курс  ', price: 100, active: true }, body),
    ).toEqual({ title: 'Курс', price: 100, active: true });
  });

  it('рекурсивно обходить вкладені об’єкти та масиви', () => {
    expect(
      pipe.transform({ a: { b: '  x ' }, tags: [' one ', ' two'] }, body),
    ).toEqual({ a: { b: 'x' }, tags: ['one', 'two'] });
  });

  it('не мутує вхідний об’єкт', () => {
    const input = { title: '  Курс  ' };
    pipe.transform(input, body);
    expect(input.title).toBe('  Курс  ');
  });

  it('повертає null та undefined без змін', () => {
    expect(pipe.transform(null, body)).toBeNull();
    expect(pipe.transform(undefined, body)).toBeUndefined();
  });

  it('не обробляє custom-параметри', () => {
    expect(pipe.transform('  x  ', { type: 'custom' })).toBe('  x  ');
  });
});
