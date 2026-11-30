// Newsletter core: magnets, tokens and Resend delivery. The subscriber list
// lives in our Postgres (lib/db/schema.ts:subscribers) - Resend is only the
// SMTP replacement. All copy is site content: no em-dashes in prose.
import { randomBytes } from "crypto";
import { SITE_TITLE, SITE_URL } from "../constants";

export const SIGNUP_SOURCES = [
  "recipe-slodkie",
  "recipe-slone",
  "kalkulator",
  "cook-mode",
  "stopka",
] as const;
export type SignupSource = (typeof SIGNUP_SOURCES)[number];

// Lead magnets: PDFs live on the media volume (Caddy serves /pobrane/* - the
// files are composed from our own recipes via /ebook/<key> printed to PDF).
export const MAGNETS: Record<
  string,
  { title: string; file: string } | { title: string; file: null }
> = {
  slodkie: {
    title: "Fit słodycze bez pieczenia: 10 przepisów",
    file: "/pobrane/fit-slodycze-bez-pieczenia.pdf",
  },
  slone: {
    title: "Szybkie fit posiłki: 10 przepisów",
    file: "/pobrane/szybkie-fit-posilki.pdf",
  },
  planer: { title: "Lista oczekujących Planera", file: null },
};

export function magnetForSource(source: SignupSource): string | null {
  if (source === "recipe-slodkie") return "slodkie";
  if (source === "recipe-slone") return "slone";
  if (source === "kalkulator") return "planer";
  return null;
}

export function newToken(): string {
  return randomBytes(24).toString("hex");
}

// Gmail ignores dots in the local part, which spambots exploit to slip the same
// address past the unique email index ("pi.l.o.t.phil" vs "pilotphil"). Store
// the canonical form so the dedupe holds; delivery is unaffected.
export function normalizeEmail(email: string): string {
  const at = email.lastIndexOf("@");
  const local = email.slice(0, at);
  const domain = email.slice(at + 1);
  if (domain === "gmail.com" || domain === "googlemail.com") {
    return `${local.split(".").join("")}@${domain}`;
  }
  return email;
}

export function confirmUrl(token: string) {
  return `${SITE_URL}/api/newsletter/potwierdz?t=${token}`;
}
export function unsubscribeUrl(token: string) {
  return `${SITE_URL}/api/newsletter/wypisz?t=${token}`;
}

const FROM = process.env.NEWSLETTER_FROM || `Roksana | ${SITE_TITLE} <roksana@dietanaluzie.pl>`;

type Mail = { to: string; subject: string; html: string; unsubToken?: string };

async function resendRequest(path: string, body: unknown) {
  const key = process.env.RESEND_API_KEY;
  if (!key) throw new Error("Brak RESEND_API_KEY");
  const res = await fetch(`https://api.resend.com${path}`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`Resend ${res.status}: ${(await res.text()).slice(0, 300)}`);
  return res.json();
}

// HTML-only mail scores worse with spam filters; a multipart text/plain
// alternative is expected of legitimate senders. Crude conversion is enough.
export function htmlToText(html: string): string {
  return html
    .replace(/<style[\s\S]*?<\/style>/gi, "")
    .replace(/<[^>]+display:\s*none[^>]*>[\s\S]*?<\/[a-z]+>/gi, "")
    .replace(/<a[^>]*href="([^"]*)"[^>]*>([\s\S]*?)<\/a>/gi, "$2 ($1)")
    .replace(/<(?:br|\/p|\/td|\/tr|\/h[1-6]|\/li)[^>]*>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function toPayload(m: Mail) {
  return {
    from: FROM,
    to: [m.to],
    subject: m.subject,
    html: m.html,
    text: htmlToText(m.html),
    ...(m.unsubToken
      ? {
          headers: {
            "List-Unsubscribe": `<${unsubscribeUrl(m.unsubToken)}>`,
            "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
          },
        }
      : {}),
  };
}

export async function sendMail(m: Mail) {
  return resendRequest("/emails", toPayload(m));
}

// Resend batch endpoint accepts up to 100 mails per call. Returns the Resend
// mail id per recipient (same order as `mails`) so the caller can persist them
// - webhook events only carry that id, it is the join key for open/click stats.
export async function sendBatch(mails: Mail[]): Promise<(string | null)[]> {
  const ids: (string | null)[] = [];
  for (let i = 0; i < mails.length; i += 100) {
    const chunk = mails.slice(i, i + 100);
    const json = await resendRequest("/emails/batch", chunk.map(toPayload));
    const data: { id?: string }[] = Array.isArray(json?.data) ? json.data : [];
    for (let j = 0; j < chunk.length; j++) ids.push(data[j]?.id ?? null);
  }
  return ids;
}

// ── mail templates ───────────────────────────────────────────────────────────

export function escapeHtml(s: string) {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

// Mail palette = the website's design tokens (Apple greys + brand orange),
// so a mail looks like it came from the same place as the site.
export const FONT_STACK = `font-family:-apple-system,BlinkMacSystemFont,'SF Pro Text',Inter,'Segoe UI',Roboto,Arial,sans-serif;`;

export const MAIL = {
  bg: "#F5F5F7",
  card: "#FFFFFF",
  text: "#1D1D1F",
  muted: "#6E6E73",
  faint: "#86868B",
  hairline: "#E3E3E8",
  surface: "#F5F5F7",
  brand: "#C94A0A",
  brandText: "#A33B0B",
  brandSoft: "#FFF7F1",
};

// Table-based 600px shell (email clients have no flex/grid), site palette,
// hidden preheader (the line shown next to the subject in the inbox
// list - a proven open-rate lever) and a spam-compliant footer.
export function mailShell(inner: string, unsubToken?: string, preheader?: string) {
  const footer = unsubToken
    ? `<tr><td style="padding:20px 28px 28px;text-align:center;">
         <p style="margin:0;font-size:12px;line-height:1.6;color:${MAIL.faint};${FONT_STACK}">
           Dostajesz tę wiadomość, bo zapisałaś(-eś) się na ${escapeHtml(SITE_TITLE)} (dietanaluzie.pl).<br/>
           <a href="${unsubscribeUrl(unsubToken)}" style="color:${MAIL.faint};">Wypisz się</a> · odpowiedz na tego maila, jeśli masz pytanie
         </p>
       </td></tr>`
    : "";
  const pre = preheader
    ? `<div style="display:none;max-height:0;overflow:hidden;mso-hide:all;">${escapeHtml(preheader)}&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;</div>`
    : "";
  return `<!doctype html>
<html lang="pl">
<head>
<meta charset="utf-8"/>
<meta name="viewport" content="width=device-width, initial-scale=1"/>
<style>
  @media only screen and (max-width: 620px) {
    .container { width: 100% !important; border-radius: 0 !important; }
    .px { padding-left: 20px !important; padding-right: 20px !important; }
  }
</style>
</head>
<body style="margin:0;padding:0;background:${MAIL.bg};">
${pre}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${MAIL.bg};">
<tr><td align="center" style="padding:24px 8px;">
  <table role="presentation" class="container" width="600" cellpadding="0" cellspacing="0" style="width:600px;max-width:600px;background:${MAIL.card};border-radius:24px;overflow:hidden;">
    <tr><td class="px" style="padding:32px 32px 0;">
      <div style="${FONT_STACK}font-size:20px;font-weight:600;letter-spacing:-0.4px;color:${MAIL.text};">dieta na luzie</div>
      <div style="${FONT_STACK}font-size:13px;color:${MAIL.faint};margin-top:2px;">Jak jeść i nie zwariować?</div>
      <div style="height:1px;background:${MAIL.hairline};margin-top:22px;line-height:1px;font-size:1px;">&nbsp;</div>
    </td></tr>
    <tr><td class="px" style="padding:24px 32px 8px;${FONT_STACK}color:${MAIL.text};font-size:16px;line-height:1.6;">
      ${inner}
    </td></tr>
    ${footer}
  </table>
</td></tr>
</table>
</body></html>`;
}

// Bulletproof button: padded table cell with bgcolor renders everywhere
// (a styled <a> alone collapses in Outlook)
export function mailButton(href: string, label: string, bg = MAIL.text, color = "#ffffff") {
  return `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:0;">
    <tr><td bgcolor="${bg}" style="border-radius:999px;">
      <a href="${href}" style="display:inline-block;padding:14px 28px;${FONT_STACK}font-size:16px;font-weight:600;color:${color};text-decoration:none;border-radius:999px;">${escapeHtml(label)}</a>
    </td></tr>
  </table>`;
}

const button = (href: string, label: string) => mailButton(href, label);
// The one main action of a mail, in brand orange (same as .btn-primary)
export const mailButtonPrimary = (href: string, label: string) => mailButton(href, label, MAIL.brand, "#ffffff");

export function confirmMail(token: string, magnet: string | null) {
  const m = magnet ? MAGNETS[magnet] : null;
  const promise = m?.file
    ? `Po potwierdzeniu od razu dostaniesz PDF „${escapeHtml(m.title)}".`
    : m
      ? "Po potwierdzeniu jesteś na liście. Dam znać, gdy Planer ruszy."
      : "Po potwierdzeniu będziesz dostawać nowe przepisy i sezonowe pomysły.";
  return {
    subject: "Potwierdź zapis do Diety na luzie",
    html: mailShell(
      `
      <p style="margin:0 0 16px;font-size:16px;line-height:1.6;">Cześć! Jeden klik i gotowe:</p>
      <div style="margin:0 0 20px;">${mailButtonPrimary(confirmUrl(token), "Potwierdzam zapis")}</div>
      <p style="margin:0 0 8px;color:${MAIL.muted};font-size:15px;line-height:1.6;">${promise}</p>
      <p style="margin:0 0 20px;color:${MAIL.faint};font-size:13px;">Jeśli to nie Ty, po prostu zignoruj tę wiadomość.</p>
    `,
      undefined,
      "Jeden klik i prezent jest Twój"
    ),
  };
}

export function welcomeMail(token: string, magnet: string | null) {
  const m = magnet ? MAGNETS[magnet] : null;
  const magnetBlock = m?.file
    ? `<p style="margin:0 0 8px;font-size:16px;">Twój prezent czeka:</p>
       <div style="margin:0 0 20px;">${mailButtonPrimary(`${SITE_URL}${m.file}`, "Pobieram PDF")}</div>`
    : m
      ? `<p style="margin:0 0 20px;font-size:16px;">Jesteś na liście oczekujących Planera. Odezwę się, gdy będzie gotowy do testów.</p>`
      : "";
  return {
    subject: m?.file ? `Twój PDF: ${m.title}` : "Witaj w Diecie na luzie!",
    html: mailShell(
      `
      <p style="margin:0 0 16px;font-size:16px;line-height:1.6;">Dzięki za zapis! To ja, Roksana.</p>
      ${magnetBlock}
      <p style="margin:0 0 8px;color:${MAIL.muted};font-size:15px;line-height:1.6;">Co jakiś czas wyślę Ci nowe przepisy z moich rolek, sezonowe pomysły i rzeczy, których nie wrzucam nigdzie indziej.</p>
      <p style="margin:0 0 20px;color:${MAIL.muted};font-size:15px;">Na start zajrzyj po inspiracje: <a href="${SITE_URL}/kategoria/przepisy/" style="color:${MAIL.brandText};font-weight:600;text-decoration:none;">wszystkie przepisy ›</a></p>
    `,
      token,
      m?.file ? "Twój PDF jest w środku" : "Miło Cię widzieć!"
    ),
  };
}
