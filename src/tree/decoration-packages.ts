import type {
  DecorationPackageId,
  DecorationPackageMode,
  DecorationPackagesConfig,
  DecorationType,
  TreeSettings,
} from "../types";

export interface DecorationPackageDefinition {
  id: DecorationPackageId;
  /** Calendar months (0-11) when "auto" mode activates this package, or null if always active. */
  autoMonths: readonly number[] | null;
  decorations: readonly DecorationType[];
}

export const DECORATION_PACKAGES: readonly DecorationPackageDefinition[] = [
  {
    id: "default",
    autoMonths: null,
    decorations: ["lantern", "birdhouse"],
  },
  {
    id: "christmas",
    autoMonths: [11, 0], // December & January
    decorations: ["bauble", "garland"],
  },
];

export function isDecorationPackageActive(
  pkgId: DecorationPackageId,
  packages: Partial<DecorationPackagesConfig> | undefined,
  date = new Date(),
): boolean {
  const def = DECORATION_PACKAGES.find((p) => p.id === pkgId);
  if (!def) return false;

  const fallbackMode: DecorationPackageMode = pkgId === "default" ? "enabled" : "auto";
  const mode: DecorationPackageMode = packages?.[pkgId] ?? fallbackMode;

  if (mode === "enabled") return true;
  if (mode === "disabled") return false;
  if (def.autoMonths === null) return true;
  return def.autoMonths.includes(date.getMonth());
}

export function getActiveDecorationTypes(
  treeSettings: Pick<TreeSettings, "decorationPackages">,
  date = new Date(),
): DecorationType[] {
  const active: DecorationType[] = [];
  for (const pkg of DECORATION_PACKAGES) {
    if (isDecorationPackageActive(pkg.id, treeSettings.decorationPackages, date)) {
      active.push(...pkg.decorations);
    }
  }
  return active;
}

export function isDecorationTypeActive(
  type: DecorationType,
  treeSettings: Pick<TreeSettings, "decorationPackages">,
  date = new Date(),
): boolean {
  for (const pkg of DECORATION_PACKAGES) {
    if (pkg.decorations.includes(type)) {
      return isDecorationPackageActive(pkg.id, treeSettings.decorationPackages, date);
    }
  }
  return false;
}
