/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The inputs the Health Reference library takes from the app it is shown in.
 * PART 2 — FOR AI / DEVELOPERS: Standalone prop contract for the `healthReference` plugin package.
 * The contract needs no imports, so the package keeps no runtime dependency on host code.
 */

export interface HealthReferencePanelProps {
  speciesName: string;
  initialSection?: 'all' | 'wikis' | 'pdfs';
  onStatusNotice?: (msg: string) => void;
}

export interface HealthReferenceModalProps {
  speciesName: string;
  initialSection?: 'all' | 'wikis' | 'pdfs';
  onStatusNotice?: (msg: string) => void;
  onClose: () => void;
}
