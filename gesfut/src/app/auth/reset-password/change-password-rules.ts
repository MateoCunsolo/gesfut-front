/** Reglas que se tildan en vivo en «Cambiar contraseña» (desktop). Solo informan: la validacion real sigue en el formulario. */
export interface PasswordRules { minLength: boolean; different: boolean; match: boolean; }

export const PASSWORD_MIN_LENGTH = 8;

/** `oldPassword` vacio (o sin sesion) no tilda «Distinta»; `repeat` vacio no tilda «Coinciden». */
export function passwordRules(oldPassword: string | null | undefined, next: string | null | undefined, repeat: string | null | undefined): PasswordRules {
  const o = oldPassword ?? '';
  const n = next ?? '';
  const r = repeat ?? '';
  return {
    minLength: n.length >= PASSWORD_MIN_LENGTH,
    different: !!n && !!o && n !== o,
    match: !!n && !!r && n === r,
  };
}
