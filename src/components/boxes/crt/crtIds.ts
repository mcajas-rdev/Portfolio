/** DOM ids shared by the hologram tablist and the project inspector panel. */
export const CRT_PANEL_ID = 'crt-project-panel';

export function holoTabId(projectId: string): string {
  return `crt-holo-${projectId}`;
}
