/** Until full rollout, wallet-only mode is allowed on the isolated Portal. */
export function walletOnlyStage() {
  return process.env.PORTAL_STAGING === '1' && process.env.PORTAL_WALLET_ONLY === '1';
}

const entryPaths = ['/', '/login', '/register', '/onboarding'];
export function isWalletEntryPath(path: string) {
  return entryPaths.includes(path) || entryPaths.slice(1).some(prefix => path.startsWith(prefix + '/'));
}

const walletApi = new Set(['/api/game-hub/wallet-profile', '/api/game-hub/section', '/api/game-hub/feed']);
export function isWalletApiPath(path: string) {
  return walletApi.has(path);
}
