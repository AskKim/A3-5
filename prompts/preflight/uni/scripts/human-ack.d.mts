/**
 * Types for `human-ack.mjs`. The gate imports `collectItems` and `renderOwnerChecksRegion` from the
 * script itself, so the register's owner-check labels have exactly one renderer and one source.
 */
export interface HumanAckItem {
  id: string;
  text: string;
  step_id: string;
  file: string;
}

export function collectItems(steps?: unknown[]): HumanAckItem[];
export function renderOwnerChecksRegion(items?: HumanAckItem[]): string;
export function writeOwnerChecksRegion(items?: HumanAckItem[]): boolean;
export function renderDoc(items?: HumanAckItem[], signoffs?: unknown): string;
export function readSignoffs(): { schema_version: number; signoffs: Record<string, unknown> };
export function manifestSteps(): unknown[];
