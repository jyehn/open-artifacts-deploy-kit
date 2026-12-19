// deployment.yaml settings to the application's environment variables (the names and meanings of
// packages/host/README.md, "Settings", upstream). A setting left out is not set, so the upstream default applies.
import type { DeploymentConfig } from './config.ts';
import type { Origins } from './origins.ts';

export function applicationVars(settings: DeploymentConfig['settings'], origins: Origins, sameSite?: boolean | 'full'): Record<string, string> {
  const vars: Record<string, string> = {
    OA_APP_ORIGIN: origins.app,
    OA_CONTENT_ORIGIN: origins.content,
    OA_PUBLIC_ACCESS: String(settings.publicAccess),
  };
  if (sameSite === 'full') vars.OA_CONTENT_SAME_SITE = 'full';
  else if (sameSite === true) vars.OA_CONTENT_SAME_SITE = 'true';
  if (settings.guests !== undefined) vars.OA_GUESTS = String(settings.guests);
  if (settings.sharePeople !== undefined) vars.OA_SHARE_PEOPLE = settings.sharePeople;
  if (settings.ownerName !== undefined) vars.OA_OWNER_NAME = settings.ownerName;
  if (settings.owners !== undefined && settings.owners.length > 0) vars.OA_OWNERS = settings.owners.join(',');
  if (settings.signup !== undefined) vars.OA_SIGNUP = settings.signup;
  if (settings.linkMaxRole !== undefined) vars.OA_LINK_MAX_ROLE = settings.linkMaxRole;
  if (settings.trashDays !== undefined) vars.OA_TRASH_DAYS = String(settings.trashDays);
  if (settings.siteName !== undefined) vars.OA_SITE_NAME = settings.siteName;
  if (settings.siteIcon !== undefined) vars.OA_SITE_ICON = settings.siteIcon;
  return vars;
}

// The application refuses to start with a site name or icon it cannot use, and then every request to the Worker fails.
// These checks repeat its rules (packages/host/src/core/config.ts in openartifactsai/open-artifacts): it trims both
// values first and reads a blank one as unset, which in deployment.yaml is a mistake rather than a way to unset it.
const MAX_SITE_NAME_LENGTH = 80;
const CONTROL_CHARACTER = /[\u0000-\u001f\u007f]/;

/**
 * Problems with `settings.siteName` (OA_SITE_NAME), as messages (empty: none): one line of at most 80 characters. The
 * length is counted as the application counts it, in UTF-16 code units, so a name with emoji can pass the schema's
 * `maxLength` (code points) and still be refused here.
 */
export function checkSiteName(name: string): string[] {
  const where = 'settings.siteName';
  const text = name.trim();
  if (text === '') return [`${where}: must not be blank (leave it out to keep the default)`];
  if (CONTROL_CHARACTER.test(text)) return [`${where}: must be one line of text, without control characters`];
  if (text.length > MAX_SITE_NAME_LENGTH) return [`${where}: must be at most ${MAX_SITE_NAME_LENGTH} characters as the application counts them (most emoji count as two)`];
  return [];
}

/** Problems with `settings.siteIcon` (OA_SITE_ICON), as messages (empty: none): an https URL with no user name or password. */
export function checkSiteIcon(icon: string): string[] {
  const where = 'settings.siteIcon';
  let url: URL;
  try {
    url = new URL(icon.trim());
  } catch {
    return [`${where}: "${icon}" is not a URL; use the https address of a picture, such as https://example.com/icon.png`];
  }
  // Checked first, so that a password in the address is not repeated in the message below.
  if (url.username || url.password) return [`${where}: must not have a user name or password in it`];
  if (url.protocol !== 'https:') return [`${where}: must be an https address, such as https://example.com/icon.png, not ${icon}`];
  return [];
}
