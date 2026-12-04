import type { HandbookOut } from "./generated/help_center";
import type { PrerequisiteScreenOut, ScreenViewOut } from "./generated/facility_profile";

type Handbook = {
  shared_screens: Array<{ id: string }>;
  workspaces: Array<{ screens: Array<{ id: string }> }>;
};
type Views = { views: { screens: Array<{ screen_id: string; view: string }> } };

export type FacilityDestination = { id: string; title: string; window?: string };

export function handbookWindow(outline: HandbookOut | undefined, id: string, current: string | null) {
  const windows = outline?.workspaces.filter(window => window.screens.some(screen => screen.id === id));
  return windows?.find(window => window.code === current)?.code ?? windows?.[0]?.code ??
    (outline?.shared_screens.some(screen => screen.id === id) ? current ?? undefined : undefined);
}

export function serviceSetupDestinations(
  views: ScreenViewOut[],
  service: string,
  outline: HandbookOut | undefined,
  current: string | null,
  titleFor: (id: string) => string,
): FacilityDestination[] {
  return views.filter(view => view.role === "setup" && view.services.some(name => name === service))
    .map(({ screen_id: id }) => ({
      id,
      title: titleFor(id),
      window: handbookWindow(outline, id, current),
    }));
}

export function prerequisiteDestinations(
  screens: PrerequisiteScreenOut[],
  outline: HandbookOut | undefined,
  current: string | null,
): FacilityDestination[] {
  const first = screens.find(screen => handbookWindow(outline, screen.screen_id, current));
  return screens.map(({ screen_id: id, title }) => ({
    id,
    title,
    window: first?.screen_id === id ? handbookWindow(outline, id, current) : undefined,
  }));
}

// The server's every_employee flag describes My Workspace independently of roles.
export function directWorkspace<T extends { every_employee: boolean }>(available: T[]): T | undefined {
  const primary = available.filter(w => !w.every_employee);
  return primary.length === 1 ? primary[0] : primary.length === 0 && available.length === 1 ? available[0] : undefined;
}
export function handbookPermits(
  handbook: Handbook | undefined,
  id: string,
): boolean {
  return (
    !!handbook &&
    [
      ...handbook.shared_screens,
      ...handbook.workspaces.flatMap((w) => w.screens),
    ].some((s) => s.id === id)
  );
}
// Delivery inventory prevents advertising unfinished catalogue pages; the server
// handbook and establishment views remain the permission/service authorities.
export function screenNavigation(
  preferred: string[],
  handbook: Handbook | undefined,
  establishment: Views | undefined,
  delivered: readonly string[],
  ready: boolean,
): string[] {
  if (!ready || !handbook || !establishment) return [];
  const allowed = [
    ...handbook.shared_screens,
    ...handbook.workspaces.flatMap((w) => w.screens),
  ].map((s) => s.id);
  const publicPages = new Set([
    "connect_server",
    "login",
    "help_center",
    "badge_station_kiosk",
  ]);
  return [...new Set([...preferred, ...allowed])].filter((id) => {
    if (publicPages.has(id) || !delivered.includes(id) || !allowed.includes(id))
      return false;
    const view = establishment.views.screens.find(
      (s) => s.screen_id === id,
    )?.view;
    if (["er_register","er_statistics","er_statistics_owner","lab_quality","radiology_quality","diagnostics_quality","owner_diagnostics","diagnostic_correlation","surgical_statistics","surgical_statistics_owner","report_infection_ward","ssi_surveillance"].includes(id))
      return view === "full" || view === "open_work" || view === "records";
    if (view === "hidden") return false;
    return view !== "setup";
  });
}
