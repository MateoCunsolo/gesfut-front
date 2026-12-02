import { passwordRules } from './change-password-rules';

describe('passwordRules', () => {
  it('sin nada escrito no tilda ninguna regla', () => {
    expect(passwordRules('', '', '')).toEqual({ minLength: false, different: false, match: false });
    expect(passwordRules(null, undefined, null)).toEqual({ minLength: false, different: false, match: false });
  });

  it('tilda el largo recien con 8 caracteres', () => {
    expect(passwordRules('', '1234567', '').minLength).toBeFalse();
    expect(passwordRules('', '12345678', '').minLength).toBeTrue();
  });

  it('«distinta» requiere contraseña actual cargada y que no sea igual', () => {
    expect(passwordRules('', 'abcdefgh', '').different).toBeFalse();
    expect(passwordRules('abcdefgh', 'abcdefgh', '').different).toBeFalse();
    expect(passwordRules('abcdefgh', 'abcdefgi', '').different).toBeTrue();
  });

  it('«coinciden» requiere repetir lo mismo que la nueva', () => {
    expect(passwordRules('', 'abcdefgh', '').match).toBeFalse();
    expect(passwordRules('', 'abcdefgh', 'abcdefgx').match).toBeFalse();
    expect(passwordRules('', 'abcdefgh', 'abcdefgh').match).toBeTrue();
  });
});
