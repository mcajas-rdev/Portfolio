/** Shared ids linking the inventory slots (tabs) to the item sheet (tabpanel). */
export const RPG_PANEL_ID = 'rpg-item-panel';

export function rpgSlotId(hobbyId: string): string {
  return `rpg-slot-${hobbyId}`;
}
