export function sessionCookie(token: string, isDevelopment: boolean): string {
  const secure = isDevelopment ? '' : '; Secure';
  return `beacon_session=${token}; HttpOnly; SameSite=Strict; Path=/; Max-Age=900${secure}`;
}

export function clearedSessionCookie(isDevelopment: boolean): string {
  const secure = isDevelopment ? '' : '; Secure';
  return `beacon_session=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0${secure}`;
}
