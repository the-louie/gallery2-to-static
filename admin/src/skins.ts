/**
 * Loads the public site's skin registry (`/skins.json`) so the album form can offer a skin dropdown.
 * Skins are authored by the operator on prod; the admin only reads names + descriptions to assign one.
 *
 * @module admin/src/skins
 */

import { PUBLIC_SITE } from "./config";

export interface SkinOption {
  name: string;
  displayName: string;
  description?: string;
}

/** Fetch + validate the skin options; returns [] on any failure (dropdown then just offers "none"). */
export async function loadSkinOptions(): Promise<SkinOption[]> {
  try {
    const res = await fetch(`${PUBLIC_SITE}/skins.json`);
    if (!res.ok) return [];
    const data: unknown = await res.json();
    const skins = (data as { skins?: unknown }).skins;
    if (!Array.isArray(skins)) return [];
    const out: SkinOption[] = [];
    const seen = new Set<string>();
    for (const s of skins) {
      if (typeof s !== "object" || s === null) continue;
      const o = s as Record<string, unknown>;
      const name = typeof o.name === "string" ? o.name.trim() : "";
      if (!name || seen.has(name)) continue;
      seen.add(name);
      out.push({
        name,
        displayName:
          typeof o.displayName === "string" && o.displayName.trim()
            ? o.displayName
            : name,
        description:
          typeof o.description === "string" ? o.description : undefined,
      });
    }
    return out;
  } catch {
    return [];
  }
}
