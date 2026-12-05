import { adminSessionRedirect } from '../utils/admin-session';

export default defineEventHandler((event) => {
  const target = adminSessionRedirect(
    getRequestURL(event).pathname,
    getRequestHeader(event, 'cookie'),
  );
  if (!target) return;
  return sendRedirect(event, target, 302);
});
