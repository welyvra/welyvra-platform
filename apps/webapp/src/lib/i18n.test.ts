import { describe, expect, it } from 'vitest';
import { isLocale, translate, translateValue } from './i18n';

describe('translate', () => {
  it('returns the English text or its Spanish translation', () => {
    expect(translate('en', 'Deposits')).toBe('Deposits');
    expect(translate('es', 'Deposits')).toBe('Depósitos');
  });
  it('fills placeholders, including zero', () => {
    expect(translate('en', '{count} matched', { count: 0 })).toBe('0 matched');
    expect(translate('es', '{date} · by {actor}', { date: 'x', actor: 'demo' })).toBe(
      'x · por demo',
    );
  });
  it('inserts values literally and only once', () => {
    expect(translate('en', 'by {actor}', { actor: '$& {actor}' })).toBe('by $& {actor}');
  });
});

describe('translateValue', () => {
  it('translates known API values and leaves unknown ones unchanged', () => {
    expect(translateValue('es', 'open')).toBe('abierto');
    expect(translateValue('es', 'new_status')).toBe('new_status');
    expect(translateValue('es', 'toString')).toBe('toString');
  });
});

describe('isLocale', () => {
  it('accepts only supported locales', () => {
    expect(isLocale('es')).toBe(true);
    expect(isLocale('fr')).toBe(false);
    expect(isLocale(undefined)).toBe(false);
  });
});
