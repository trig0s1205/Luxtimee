import { wholesaleTokenFromPath } from '~/utils/wholesale-route';

export default defineNuxtRouteMiddleware((to) => {
  if (!wholesaleTokenFromPath(to.path)) {
    return navigateTo('/mayoristas');
  }
});
