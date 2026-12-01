export interface ModuleExitRouter {
  replace?: (href: '/(tabs)/materi') => void;
  navigate?: (href: '/(tabs)/materi') => void;
  push: (href: '/(tabs)/materi') => void;
}

export function exitToModuleList(router: ModuleExitRouter): void {
  if (typeof router.replace === 'function') {
    router.replace('/(tabs)/materi');
  } else if (typeof router.navigate === 'function') {
    router.navigate('/(tabs)/materi');
  } else {
    router.push('/(tabs)/materi');
  }
}
