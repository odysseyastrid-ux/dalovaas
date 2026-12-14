// Best-guess reading of a forwarded client email (HomeStars, Facebook, a client's own email...).
// Pure functions, so the tests can import them. It only SUGGESTS: the owner confirms in the dashboard.

export type Guess = {
  name: string;
  email: string;
  phone: string;
  address: string;
  origin: string;
  service: string;
  amount: number | null;
};

const OWN_EMAIL = /@(magicstickclean\.|resend\.|homestars\.|.*\.resend\.app)|^(no-?reply|noreply|notifications?|mailer-daemon)@|^(magicstickclean|odysseyastrid)@gmail\.com$/i;
const OWN_PHONE = "3438437761";

export function htmlToText(html: string): string {
  return html
    .replace(/<(script|style)[\s\S]*?<\/\1>/gi, " ")
    .replace(/<br\s*\/?>|<\/(p|div|tr|li|h[1-6])>/gi, "\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&#39;|&apos;/g, "'").replace(/&quot;/g, '"')
    .replace(/[ \t]+/g, " ").split("\n").map((l) => l.trim()).filter(Boolean).join("\n");
}

export function guessClient(subject: string, text: string, fromEmail = ""): Guess {
  const body = `${subject}\n${text}`;
  const lower = body.toLowerCase();

  const emails = [...body.matchAll(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g)].map((m) => m[0]);
  const email = emails.find((e) => !OWN_EMAIL.test(e) && e.toLowerCase() !== fromEmail.toLowerCase()) ?? "";

  let phone = "";
  for (const m of body.matchAll(/(?:\+?1[\s.-]?)?\(?(\d{3})\)?[\s.-]?(\d{3})[\s.-]?(\d{4})/g)) {
    const digits = `${m[1]}${m[2]}${m[3]}`;
    if (digits !== OWN_PHONE) { phone = `${m[1]}-${m[2]}-${m[3]}`; break; }
  }

  const label = (names: string, max = 80) => {
    const m = body.match(new RegExp(`(?:^|\\n)\\s*(?:${names})\\s*[:\\-]\\s*([^\\n<]{2,${max}})`, "i"));
    return m ? m[1].trim() : "";
  };
  let name = label("name|nom|client|customer|homeowner|contact", 60);
  if (!name) {
    const hi = body.match(/(?:^|\n)\s*(?:hi|hello|bonjour)[, ]+([A-Z][\p{L}'-]+(?: [A-Z][\p{L}'-]+)?)/u);
    if (hi) name = hi[1];
  }
  let address = label("address|adresse|location|lieu|service address", 120);
  if (!address) {
    const postal = body.match(/(?:^|\n)([^\n]{0,80}\b[A-Z]\d[A-Z] ?\d[A-Z]\d\b[^\n]{0,20})/);
    if (postal) address = postal[1].trim();
  }

  const origin = lower.includes("homestars") ? "HomeStars" : lower.includes("facebook") ? "Facebook" : lower.includes("kijiji") ? "Kijiji" : "Other";
  const service = /deep|profondeur|grand m[ée]nage/.test(lower) ? "Deep Cleaning"
    : /move[- ]?(in|out)|d[ée]m[ée]nagement/.test(lower) ? "Move-In / Move-Out Cleaning"
    : /airbnb|short[- ]term/.test(lower) ? "Airbnb / Rental Turnover"
    : /office|bureau|commercial/.test(lower) ? "Commercial / Office Cleaning"
    : "Standard Cleaning";
  const amt = body.match(/\$\s?(\d{2,4}(?:[.,]\d{2})?)/);
  const amount = amt ? Number(amt[1].replace(",", ".")) : null;

  return { name, email, phone, address, origin, service, amount };
}
