export function isAcpEnabled(): boolean {
  return process.env.ACP_ENABLED === 'true';
}
