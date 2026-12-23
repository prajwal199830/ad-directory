import { useMemo, useState } from "react";
import {
  AlertTriangle,
  Anchor,
  BadgeCheck,
  CheckCircle2,
  ChevronDown,
  Eraser,
  FileWarning,
  Lightbulb,
  Link2,
  Lock,
  Mail,
  Moon,
  ScanSearch,
  ShieldAlert,
  ShieldCheck,
  Sun,
  Type,
} from "lucide-react";

/* ---------------------------------- types --------------------------------- */

type Reason = { title: string; detail: string; points: number };

type Analysis = {
  score: number;
  verdict: string;
  band: 0 | 1 | 2 | 3;
  words: number;
  links: number;
  reasons: Reason[];
  suspicious: string[];
  advice: string[];
};

type EmailInput = { sender: string; subject: string; message: string };

/* --------------------------------- samples -------------------------------- */

const SPAM_SAMPLE: EmailInput = {
  sender: "paypal-security-alert88412@paypal-verify-account.xyz",
  subject: "URGENT!!! FINAL WARNING: Your PayPal Account Suspended - Verify NOW!!!",
  message: `Dear Customer,

CONGRATULATIONS WINNER!!! Your account has been SUSPENDED due to suspicious activity. You have also won a prize of $5,000.00!!!

You must verify your account within 24 hours or it will be closed permanently. Click here immediately and confirm your password and OTP code to claim your prize: https://bit.ly/claim-prize-now

Act now! This is your final warning. Failure to complete KYC verification will result in legal action. Open the attached file and send us your bank account and credit card details to receive your free money.

Claim now before it is too late!!!`,
};

const SAFE_SAMPLE: EmailInput = {
  sender: "sarah.chen@northwindstudio.com",
  subject: "Project meeting moved to Thursday",
  message: `Hi Alex,

I hope you are doing well. I wanted to let you know that our project meeting has been moved from Wednesday afternoon to Thursday at 10 in the morning, because the design team needs a little more time to finish the updated mockups.

The agenda stays the same. We will review the homepage layout, talk through the feedback from last week, and agree on the next steps for the launch. I have added the notes from our last session to the shared folder here: https://northwindstudio.com/projects/launch-notes

Please let me know if the new time still works for you, or if we should find another slot later in the week.

Thanks very much,
Sarah`,
};

/* ------------------------------- analysis --------------------------------- */

const SPAM_PHRASES: Array<[string, number]> = [
  ["verify your account", 12],
  ["account suspended", 12],
  ["within 24 hours", 10],
  ["final warning", 10],
  ["confirm your identity", 10],
  ["update your payment", 10],
  ["click here", 9],
  ["act now", 9],
  ["claim now", 9],
  ["free money", 10],
  ["you have won", 10],
  ["you won", 9],
  ["winner", 8],
  ["prize", 7],
  ["lottery", 9],
  ["gift card", 8],
  ["wire transfer", 9],
  ["bank account", 7],
  ["credit card", 7],
  ["social security", 9],
  ["password", 8],
  ["otp", 9],
  ["kyc", 8],
  ["urgent", 7],
  ["immediately", 5],
  ["limited time", 7],
  ["congratulations", 6],
  ["guaranteed", 6],
  ["risk-free", 7],
  ["no obligation", 6],
  ["buy now", 6],
  ["special offer", 5],
  ["legal action", 7],
  ["closed permanently", 8],
  ["suspicious activity", 6],
  ["verify now", 9],
  ["claim your", 6],
  ["bitcoin", 6],
  ["inheritance", 8],
  ["million dollars", 9],
  ["double your", 8],
  ["work from home", 5],
  ["dear customer", 6],
  ["dear user", 6],
];

const URGENCY_WORDS = [
  "urgent", "immediately", "act now", "within 24 hours", "final warning",
  "limited time", "expires", "deadline", "hurry", "before it is too late",
  "right away", "as soon as possible",
];

const SENSITIVE_WORDS = [
  "password", "otp", "one-time code", "pin code", "credit card",
  "card number", "bank account", "social security", "cvv", "kyc",
  "date of birth", "mother's maiden",
];

const RISKY_LINK_HOSTS = [
  "bit.ly", "tinyurl", "t.co/", "goo.gl", "rb.gy", "cutt.ly", "shorturl",
  "is.gd", "ow.ly", "buff.ly", "rebrand.ly", "s.id", "bl.ink",
];

const RISKY_TLDS = [".xyz", ".top", ".click", ".buzz", ".zip", ".mov", ".online", ".site", ".live", ".info"];

const FREE_MAILBOXES = [
  "gmail.com", "yahoo.com", "yahoo.co.uk", "hotmail.com", "outlook.com",
  "live.com", "aol.com", "icloud.com", "protonmail.com", "gmx.com", "mail.com", "yandex.com",
];

const BRANDS: Array<{ name: string; slug: string; domain: string }> = [
  { name: "PayPal", slug: "paypal", domain: "paypal.com" },
  { name: "Amazon", slug: "amazon", domain: "amazon.com" },
  { name: "Apple", slug: "apple", domain: "apple.com" },
  { name: "Microsoft", slug: "microsoft", domain: "microsoft.com" },
  { name: "Google", slug: "google", domain: "google.com" },
  { name: "Netflix", slug: "netflix", domain: "netflix.com" },
  { name: "Facebook", slug: "facebook", domain: "facebook.com" },
  { name: "Instagram", slug: "instagram", domain: "instagram.com" },
  { name: "Chase", slug: "chase", domain: "chase.com" },
  { name: "HSBC", slug: "hsbc", domain: "hsbc.com" },
  { name: "Barclays", slug: "barclays", domain: "barclays.co.uk" },
  { name: "DHL", slug: "dhl", domain: "dhl.com" },
  { name: "FedEx", slug: "fedex", domain: "fedex.com" },
  { name: "eBay", slug: "ebay", domain: "ebay.com" },
  { name: "Binance", slug: "binance", domain: "binance.com" },
  { name: "Coinbase", slug: "coinbase", domain: "coinbase.com" },
];

function analyzeEmail(input: EmailInput): Analysis {
  const sender = input.sender.trim();
  const subject = input.subject.trim();
  const message = input.message.trim();
  const full = `${subject}\n${message}`;
  const lower = full.toLowerCase();
  const lowerAll = `${sender}\n${lower}`;

  const reasons: Reason[] = [];
  const add = (title: string, detail: string, points: number) => {
    if (points > 0) reasons.push({ title, detail, points });
  };

  /* suspicious phrases */
  const sortedPhrases = [...SPAM_PHRASES].sort((a, b) => b[0].length - a[0].length);
  const found: Array<[string, number]> = [];
  for (const [phrase, points] of sortedPhrases) {
    const pattern = new RegExp(`\\b${phrase.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i");
    if (!pattern.test(lower)) continue;
    if (found.some(([f]) => f.includes(phrase))) continue;
    found.push([phrase, points]);
  }
  const phrasePoints = Math.min(42, found.reduce((sum, [, p]) => sum + p, 0));
  if (found.length > 0) {
    add(
      `${found.length} suspicious phrase${found.length === 1 ? "" : "s"} found`,
      `Wording like “${found.slice(0, 3).map(([f]) => f).join("”, “")}” is common in spam and phishing emails.`,
      phrasePoints,
    );
  }

  /* links */
  const linkMatches =
    full.match(/https?:\/\/[^\s<>"')]+|www\.[^\s<>"')]+/gi) ?? [];
  const links = linkMatches.length;
  if (links >= 4) add("Many links in the email", `The message contains ${links} links. Spam often pushes lots of links at once.`, 13);
  else if (links >= 2) add("Several links in the email", `The message contains ${links} links. Check where each one really goes before clicking.`, 8);
  else if (links === 1) add("Contains a link", "There is 1 link in the message. Hover or long-press it to see the real destination first.", 3);

  const linksLower = linkMatches.join(" ").toLowerCase();
  const shortener = RISKY_LINK_HOSTS.find((h) => linksLower.includes(h));
  if (shortener) {
    add("Shortened link hides its destination", `A link uses “${shortener.replace("/", "")}”, so you cannot see where it really leads. Scammers use shorteners to hide fake sites.`, 18);
  }
  const riskyTldInLink = RISKY_TLDS.find((t) => linksLower.includes(t));
  if (riskyTldInLink && !shortener) {
    add("Link uses a risky domain ending", `A link ends in “${riskyTldInLink}”, a cheap domain ending that is heavily used for throwaway scam sites.`, 13);
  }

  /* capitals + exclamation */
  const letters = full.replace(/[^A-Za-z]/g, "");
  const upper = full.replace(/[^A-Z]/g, "").length;
  const capsRatio = letters.length > 20 ? upper / letters.length : 0;
  const capsWords = (full.match(/\b[A-Z]{4,}\b/g) ?? []).length;
  if (capsRatio > 0.28 || capsWords >= 6) {
    add("A lot of SHOUTING in capital letters", `${Math.round(capsRatio * 100)}% of the letters are capitals. Legitimate senders rarely shout through a whole email.`, 12);
  } else if (capsRatio > 0.14 || capsWords >= 3) {
    add("Several words in full capitals", "Capitalised words are used to grab attention and create pressure.", 6);
  }

  const bangs = (full.match(/!/g) ?? []).length;
  if (bangs >= 6) add("Exclamation marks everywhere", `There are ${bangs} exclamation marks. Heavy punctuation is a classic pressure tactic.`, 10);
  else if (bangs >= 3) add("Repeated exclamation marks", `There are ${bangs} exclamation marks, more than a normal email usually has.`, 6);
  else if (bangs >= 2) add("A couple of exclamation marks", "Mild on its own, but it adds to the overall pressure.", 2);

  /* money */
  const money = full.match(/[$€£]\s?\d[\d,.]*|\d[\d,.]*\s?(dollars|usd|euros|pounds)\b/gi) ?? [];
  if (money.length >= 2) add("Money amounts mentioned repeatedly", `Amounts like ${money.slice(0, 2).join(" and ")} appear in the text. Promises or threats about money are a top scam hook.`, 12);
  else if (money.length === 1) add("A money amount is mentioned", `The email mentions ${money[0]}. Be extra careful when money is the hook.`, 7);

  /* urgency pressure */
  const urgencyHits = URGENCY_WORDS.filter((w) => lower.includes(w));
  if (urgencyHits.length >= 3) {
    add("Strong urgency pressure", `Phrases like “${urgencyHits.slice(0, 3).join("”, “")}” rush you so you act before thinking.`, 12);
  } else if (urgencyHits.length === 2) {
    add("Urgency pressure", `“${urgencyHits.join("” and “")}” push you to act fast instead of checking first.`, 7);
  }

  /* sensitive information */
  const sensitiveHits = SENSITIVE_WORDS.filter((w) => lower.includes(w));
  if (sensitiveHits.length >= 2) {
    add("Asks for sensitive information", `It mentions ${sensitiveHits.slice(0, 3).join(", ")}. Real companies do not ask for these by email.`, 15);
  } else if (sensitiveHits.length === 1) {
    add("Mentions sensitive information", `It mentions “${sensitiveHits[0]}”. Never share codes or credentials from an email link.`, 9);
  }

  /* attachment */
  if (/\b(attached|attachment|open the file|download the file)\b/i.test(lower) || /\.(zip|exe|scr|docm|xlsm|iso|jar)\b/i.test(lower)) {
    add("Attachment mentioned", "Unexpected attachments can carry malware. Do not open one you were not expecting, even if it looks like an invoice or document.", 10);
  }

  /* generic greeting */
  if (/\bdear (customer|user|member|client|sir\/madam|sir or madam|account holder|valued customer)\b/i.test(message)) {
    add("Generic greeting", "“Dear Customer”-style greetings mean the sender probably does not know your name — a sign of a mass-sent scam.", 8);
  }

  /* sender checks */
  const senderLower = sender.toLowerCase();
  const validSender = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(sender);
  let domain = "";
  let local = "";
  if (sender && !validSender) {
    add("Sender address looks invalid", `“${sender}” is not a normal email address format, which is suspicious by itself.`, 15);
  } else if (validSender) {
    [local, domain] = senderLower.split("@");
    const digits = (local.match(/\d/g) ?? []).length;
    if (digits >= 5) add("Many numbers in the sender name", `The part before @ contains ${digits} digits. Throwaway scam accounts often look like that.`, 10);
    else if (digits >= 3) add("Several numbers in the sender name", `The part before @ contains ${digits} digits, which is unusual for a real company address.`, 5);

    const labels = domain.split(".");
    const hyphens = (domain.match(/-/g) ?? []).length;
    if (hyphens >= 2 || labels.length >= 4 || domain.length > 26) {
      add("Complex sender domain", `“${domain}” is long and complicated. Real companies usually send from a short, clean domain.`, 11);
    } else if (hyphens === 1) {
      add("Hyphen in the sender domain", `“${domain}” contains a hyphen — often used to imitate a real brand domain.`, 5);
    }

    const senderTld = RISKY_TLDS.find((t) => domain.endsWith(t));
    if (senderTld) {
      add("Sender uses a risky domain ending", `The sender domain ends in “${senderTld}”, a cheap ending heavily used by throwaway scam sites.`, 13);
    }
  } else if (!sender && (subject || message)) {
    add("No sender address given", "Without the sender address, one of the strongest checks is missing. Paste it in for a fuller result.", 4);
  }

  /* brand impersonation */
  const brand = BRANDS.find(
    (b) => new RegExp(`\\b${b.slug}\\b`, "i").test(lower) || senderLower.includes(b.slug),
  );
  if (brand && domain) {
    const official = domain === brand.domain || domain.endsWith(`.${brand.domain}`);
    if (!official && FREE_MAILBOXES.includes(domain)) {
      add(
        `${brand.name} mentioned, but sender is a free mailbox`,
        `The email talks about ${brand.name}, yet it was sent from ${domain}. A real ${brand.name} email would come from ${brand.domain}.`,
        18,
      );
    } else if (!official && domain.includes(brand.slug)) {
      add(
        `Sender domain imitates ${brand.name}`,
        `“${domain}” contains the ${brand.name} name but is not ${brand.domain}. Look-alike domains are a hallmark of phishing.`,
        18,
      );
    } else if (!official && new RegExp(`\\b${brand.slug}\\b`, "i").test(lower)) {
      add(
        `${brand.name} mentioned, sender domain does not match`,
        `The email mentions ${brand.name}, but the sender domain is “${domain}”, not ${brand.domain}.`,
        10,
      );
    }
  }

  /* short email with a link */
  const words = message ? message.split(/\s+/).filter(Boolean).length : 0;
  if (words > 0 && words < 40 && links >= 1) {
    add("Very short email with a link", `Only ${words} words and already a link to click. Short “click this” emails are a common trap.`, 10);
  }

  if (subject && subject === subject.toUpperCase() && /[A-Z]{6,}/.test(subject)) {
    add("Subject line is all capitals", "An all-caps subject is designed to panic you into opening the email.", 6);
  }

  const raw = reasons.reduce((sum, r) => sum + r.points, 0);
  const score = Math.max(0, Math.min(100, raw));
  const band: Analysis["band"] = score >= 75 ? 3 : score >= 50 ? 2 : score >= 25 ? 1 : 0;
  const verdict = ["Low Risk", "Be Careful", "Likely Spam", "Very High Risk"][band];

  const advice: Record<number, string[]> = {
    0: [
      "No strong warning signs were found, but stay alert — this check cannot guarantee an email is safe.",
      "If anything still feels off, contact the sender through a number or website you already trust.",
      "Keep your spam filter on and report anything suspicious so it learns.",
    ],
    1: [
      "Do not rush. Read the sender address letter by letter and compare it with earlier real emails.",
      "Avoid clicking links — type the company's website address into your browser yourself instead.",
      "If it asks for money, codes, or personal details, stop and verify through an official channel.",
    ],
    2: [
      "Treat this as spam: do not click links, open attachments, or reply.",
      "If it claims to be from a company you use, open their app or official website directly to check.",
      "Mark it as spam or phishing in your mailbox, then delete it.",
    ],
    3: [
      "Do not click anything, do not reply, and do not open any attachment.",
      "Mark it as phishing/spam and delete it. Never enter a password or code from this email.",
      "If you already clicked or shared details, change that password now and contact your bank if money or card details were involved.",
    ],
  };

  void lowerAll;
  return {
    score,
    verdict,
    band,
    words,
    links,
    reasons: [...reasons].sort((a, b) => b.points - a.points),
    suspicious: found.map(([f]) => f),
    advice: advice[band],
  };
}

/* ---------------------------------- bands --------------------------------- */

const BAND_STYLE = [
  { color: "var(--good)", bg: "var(--good-bg)", label: "0–24 · Low risk" },
  { color: "var(--warn)", bg: "var(--warn-bg)", label: "25–49 · Be careful" },
  { color: "var(--bad)", bg: "var(--bad-bg)", label: "50–74 · Likely spam" },
  { color: "var(--danger)", bg: "var(--danger-bg)", label: "75–100 · Very high risk" },
];

const FAQS = [
  {
    q: "How does this spam checker work?",
    a: "It scans the sender address, subject, and message for patterns that spam and phishing emails commonly use: pressure phrases like “final warning”, shortened or risky links, requests for passwords or codes, look-alike sender domains, heavy capitals, money hooks, and more. Each warning sign adds points, and the total becomes your score out of 100.",
  },
  {
    q: "Can it confirm an email is 100% safe?",
    a: "No tool can. A low score means few warning signs were found — it is not a guarantee. Scammers copy real emails closely, and a genuine email can occasionally look suspicious. Always check the sender address yourself, and when money or account access is involved, contact the company through its official app or website.",
  },
  {
    q: "Is what I paste private?",
    a: "Yes. The check runs entirely in your browser on this page. The sender, subject, and message you paste are not sent to a server, not stored, and disappear when you clear the form or close the tab. Even so, avoid pasting real passwords or codes anywhere — you never need them for this check.",
  },
  {
    q: "What does the score mean?",
    a: "0–24 is low risk, 25–49 means be careful and verify before acting, 50–74 is likely spam, and 75–100 is very high risk. The score is a guide, not a verdict from your email provider — use the list of reasons under the score to see exactly what pushed it up.",
  },
];

/* ----------------------------------- app ---------------------------------- */

export default function App() {
  const [dark, setDark] = useState(false);
  const [input, setInput] = useState<EmailInput>({ sender: "", subject: "", message: "" });
  const [result, setResult] = useState<Analysis | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [checkedKey, setCheckedKey] = useState(0);

  const band = result ? BAND_STYLE[result.band] : null;

  const runCheck = (value: EmailInput) => {
    if (!value.sender.trim() && !value.subject.trim() && !value.message.trim()) {
      setNotice("Paste a sender, subject, or message first — or try one of the samples.");
      setResult(null);
      return;
    }
    setNotice(null);
    setResult(analyzeEmail(value));
    setCheckedKey((k) => k + 1);
  };

  const loadSample = (sample: EmailInput) => {
    setInput(sample);
    runCheck(sample);
  };

  const clearAll = () => {
    setInput({ sender: "", subject: "", message: "" });
    setResult(null);
    setNotice(null);
  };

  const gauge = useMemo(() => {
    const r = 54;
    const c = 2 * Math.PI * r;
    const filled = result ? (result.score / 100) * c : 0;
    return { r, c, offset: c - filled };
  }, [result]);

  const inputClass =
    "w-full min-w-0 rounded-2xl border border-[var(--line)] bg-[var(--input-bg)] px-4 py-3 text-[15px] text-[var(--ink)] placeholder:text-[var(--faint)] outline-none transition focus:border-[var(--accent)] focus:ring-4 focus:ring-indigo-500/15";

  return (
    <div
      data-safe-area-inset-root="true"
      className={`${dark ? "theme-dark" : ""} min-h-screen overflow-x-clip bg-[var(--bg)] text-[var(--ink)] transition-colors`}
      style={{ boxSizing: "border-box", paddingTop: "var(--safe-area-inset-top)" }}
    >
      {/* header */}
      <header
        data-safe-area-sticky-top="true"
        className="sticky z-30 border-b border-[var(--line)] bg-[var(--surface)]/85 backdrop-blur-md"
        style={{ top: "var(--safe-area-inset-top)" }}
      >
        <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-purple-600 text-white shadow-md shadow-indigo-600/30">
              <Anchor className="h-5 w-5" aria-hidden />
            </span>
            <span className="font-display truncate text-[17px] font-bold">The Tools Harbor</span>
          </div>
          <button
            type="button"
            onClick={() => setDark((d) => !d)}
            aria-pressed={dark}
            className="flex shrink-0 items-center gap-2 rounded-full border border-[var(--line)] bg-[var(--surface-2)] px-3.5 py-2 text-sm font-semibold text-[var(--ink)] transition hover:border-[var(--accent)]"
          >
            {dark ? <Sun className="h-4 w-4" aria-hidden /> : <Moon className="h-4 w-4" aria-hidden />}
            {dark ? "Light mode" : "Dark mode"}
          </button>
        </div>
      </header>

      <main className="hero-glow">
        <div className="mx-auto w-full max-w-6xl px-4 pb-16 sm:px-6">
          {/* hero */}
          <section className="mx-auto max-w-3xl pb-8 pt-10 text-center sm:pt-14">
            <span className="inline-flex items-center gap-2 rounded-full border border-[var(--line)] bg-[var(--surface)] px-3.5 py-1.5 text-[13px] font-semibold text-[var(--muted)]">
              <ShieldCheck className="h-4 w-4 text-[var(--accent)]" aria-hidden />
              Free spam &amp; phishing check
            </span>
            <h1 className="font-display mt-5 text-[clamp(2.1rem,7vw,3.6rem)] font-extrabold leading-[1.05]">
              Email <span className="gradient-text">Spam Checker</span>
            </h1>
            <p className="mx-auto mt-4 max-w-xl text-[16px] leading-relaxed text-[var(--muted)] sm:text-[17px]">
              Got an email that feels off? Paste it below and get a spam score
              with the exact warning signs behind it — before you click anything.
            </p>
            <p className="mx-auto mt-4 flex max-w-xl items-start justify-center gap-2 text-left text-sm leading-relaxed text-[var(--muted)] sm:items-center sm:text-center">
              <Lock className="mt-0.5 h-4 w-4 shrink-0 text-[var(--good)] sm:mt-0" aria-hidden />
              <span>
                Private by design: checking happens entirely in your browser.
                Nothing you paste is sent or stored anywhere.
              </span>
            </p>
          </section>

          {/* tool */}
          <div className="grid items-start gap-5 lg:grid-cols-[1.05fr_0.95fr]">
            {/* inputs */}
            <section
              aria-label="Email to check"
              className="card-shadow min-w-0 rounded-[24px] border border-[var(--line)] bg-[var(--surface)] p-5 sm:p-6"
            >
              <div className="space-y-4">
                <div>
                  <label htmlFor="sender" className="mb-1.5 block text-sm font-bold">
                    Sender email
                  </label>
                  <input
                    id="sender"
                    type="text"
                    inputMode="email"
                    autoComplete="off"
                    placeholder="e.g. support@company.com"
                    value={input.sender}
                    onChange={(e) => setInput({ ...input, sender: e.target.value })}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label htmlFor="subject" className="mb-1.5 block text-sm font-bold">
                    Email subject
                  </label>
                  <input
                    id="subject"
                    type="text"
                    autoComplete="off"
                    placeholder="Paste the subject line"
                    value={input.subject}
                    onChange={(e) => setInput({ ...input, subject: e.target.value })}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label htmlFor="message" className="mb-1.5 block text-sm font-bold">
                    Email message
                  </label>
                  <textarea
                    id="message"
                    rows={9}
                    placeholder="Paste the full message here, including any links…"
                    value={input.message}
                    onChange={(e) => setInput({ ...input, message: e.target.value })}
                    className={`${inputClass} resize-y leading-relaxed`}
                  />
                </div>
              </div>

              {notice && (
                <p
                  role="status"
                  className="rise-in mt-4 flex items-start gap-2 rounded-2xl px-4 py-3 text-sm font-medium"
                  style={{ background: "var(--warn-bg)", color: "var(--warn)" }}
                >
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
                  <span className="[overflow-wrap:anywhere]">{notice}</span>
                </p>
              )}

              <button
                type="button"
                onClick={() => runCheck(input)}
                className="mt-5 flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 px-5 py-3.5 text-[16px] font-bold text-white shadow-lg shadow-indigo-600/30 transition hover:brightness-110 active:scale-[0.99]"
              >
                <ScanSearch className="h-5 w-5" aria-hidden />
                Check Spam Score
              </button>

              <div className="mt-3 grid grid-cols-1 gap-2.5 min-[480px]:grid-cols-3">
                <button
                  type="button"
                  onClick={() => loadSample(SPAM_SAMPLE)}
                  className="flex items-center justify-center gap-1.5 rounded-2xl border px-3 py-2.5 text-sm font-bold transition hover:brightness-105"
                  style={{ background: "var(--danger-bg)", color: "var(--danger)", borderColor: "var(--line)" }}
                >
                  <ShieldAlert className="h-4 w-4 shrink-0" aria-hidden />
                  Try Spam Sample
                </button>
                <button
                  type="button"
                  onClick={() => loadSample(SAFE_SAMPLE)}
                  className="flex items-center justify-center gap-1.5 rounded-2xl border px-3 py-2.5 text-sm font-bold transition hover:brightness-105"
                  style={{ background: "var(--good-bg)", color: "var(--good)", borderColor: "var(--line)" }}
                >
                  <BadgeCheck className="h-4 w-4 shrink-0" aria-hidden />
                  Try Safe Sample
                </button>
                <button
                  type="button"
                  onClick={clearAll}
                  className="flex items-center justify-center gap-1.5 rounded-2xl border border-[var(--line)] bg-[var(--surface-2)] px-3 py-2.5 text-sm font-bold text-[var(--muted)] transition hover:text-[var(--ink)]"
                >
                  <Eraser className="h-4 w-4 shrink-0" aria-hidden />
                  Clear
                </button>
              </div>
            </section>

            {/* result */}
            <section
              aria-label="Spam check result"
              aria-live="polite"
              className="card-shadow min-w-0 rounded-[24px] border border-[var(--line)] bg-[var(--surface)] p-5 sm:p-6 lg:sticky lg:top-[calc(var(--safe-area-inset-top)+84px)]"
            >
              {!result ? (
                <div className="flex flex-col items-center px-2 py-8 text-center">
                  <span className="flex h-16 w-16 items-center justify-center rounded-full bg-[var(--surface-3)] text-[var(--accent)]">
                    <Mail className="h-8 w-8" aria-hidden />
                  </span>
                  <h2 className="font-display mt-4 text-xl font-bold">Your score will appear here</h2>
                  <p className="mt-2 max-w-sm text-sm leading-relaxed text-[var(--muted)]">
                    Paste an email and press Check Spam Score, or load a sample
                    to see how a risky and a safe email compare.
                  </p>
                  <div className="mt-6 grid w-full grid-cols-2 gap-2 text-left">
                    {BAND_STYLE.map((b) => (
                      <span
                        key={b.label}
                        className="rounded-xl px-3 py-2 text-[13px] font-bold"
                        style={{ background: b.bg, color: b.color }}
                      >
                        {b.label}
                      </span>
                    ))}
                  </div>
                </div>
              ) : (
                <div key={checkedKey} className="rise-in">
                  <div className="flex flex-wrap items-center gap-5">
                    {/* circular score */}
                    <div className="relative mx-auto h-[140px] w-[140px] shrink-0 min-[480px]:mx-0">
                      <svg viewBox="0 0 140 140" className="h-full w-full -rotate-90" role="img" aria-label={`Spam score ${result.score} out of 100`}>
                        <circle cx="70" cy="70" r={gauge.r} fill="none" stroke="var(--surface-3)" strokeWidth="13" />
                        <circle
                          cx="70"
                          cy="70"
                          r={gauge.r}
                          fill="none"
                          stroke={band?.color}
                          strokeWidth="13"
                          strokeLinecap="round"
                          strokeDasharray={gauge.c}
                          strokeDashoffset={gauge.offset}
                          className="gauge-ring"
                        />
                      </svg>
                      <div className="absolute inset-0 flex flex-col items-center justify-center">
                        <span className="font-display text-[42px] font-extrabold leading-none" style={{ color: band?.color }}>
                          {result.score}
                        </span>
                        <span className="mt-1 text-[12px] font-bold uppercase tracking-wide text-[var(--faint)]">
                          of 100
                        </span>
                      </div>
                    </div>

                    <div className="min-w-[180px] flex-1 text-center min-[480px]:text-left">
                      <p className="text-[12px] font-bold uppercase tracking-widest text-[var(--faint)]">
                        Spam score
                      </p>
                      <h2 className="font-display mt-1 text-[clamp(1.5rem,5vw,2rem)] font-extrabold leading-tight" style={{ color: band?.color }}>
                        {result.verdict}
                      </h2>
                      <p className="mt-1.5 text-sm leading-relaxed text-[var(--muted)]">
                        {result.band === 0 && "Few warning signs found. Still check the sender before trusting it."}
                        {result.band === 1 && "Some warning signs. Verify the sender before clicking or replying."}
                        {result.band === 2 && "Several strong warning signs. Treat this email as spam."}
                        {result.band === 3 && "This has the hallmarks of a scam. Do not click, reply, or pay."}
                      </p>
                    </div>
                  </div>

                  {/* meter */}
                  <div className="mt-6">
                    <div className="relative h-3 rounded-full bg-gradient-to-r from-emerald-500 via-amber-400 via-50% to-red-600">
                      <span
                        className="meter-marker absolute top-1/2 h-6 w-6 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] bg-[var(--surface)] shadow-md"
                        style={{ left: `${result.score}%`, borderColor: band?.color }}
                        aria-hidden
                      />
                    </div>
                    <div className="mt-2 flex justify-between text-[11px] font-bold text-[var(--faint)]">
                      <span>0 Safe</span>
                      <span>25</span>
                      <span>50</span>
                      <span>75</span>
                      <span>100 Spam</span>
                    </div>
                  </div>

                  {/* stats */}
                  <div className="mt-5 grid grid-cols-3 gap-2.5">
                    {[
                      { icon: Type, value: result.words, label: "Words" },
                      { icon: Link2, value: result.links, label: "Links" },
                      { icon: FileWarning, value: result.reasons.length, label: "Risk signs" },
                    ].map(({ icon: Icon, value, label }) => (
                      <div key={label} className="min-w-0 rounded-2xl bg-[var(--surface-2)] px-3 py-3 text-center">
                        <Icon className="mx-auto h-4 w-4 text-[var(--accent)]" aria-hidden />
                        <p className="font-display mt-1 text-xl font-extrabold leading-none">{value}</p>
                        <p className="mt-1 text-[12px] font-semibold text-[var(--muted)]">{label}</p>
                      </div>
                    ))}
                  </div>

                  {/* reasons */}
                  <h3 className="font-display mt-6 text-[16px] font-bold">
                    {result.reasons.length > 0 ? "Why this score?" : "No warning signs found"}
                  </h3>
                  {result.reasons.length > 0 ? (
                    <ul className="mt-3 space-y-2.5">
                      {result.reasons.map((reason) => (
                        <li
                          key={reason.title}
                          className="flex items-start gap-3 rounded-2xl border border-[var(--line)] bg-[var(--surface-2)] px-4 py-3"
                        >
                          <AlertTriangle className="mt-0.5 h-4.5 w-4.5 h-[18px] w-[18px] shrink-0" style={{ color: band?.color }} aria-hidden />
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-bold [overflow-wrap:anywhere]">{reason.title}</p>
                            <p className="mt-0.5 text-[13px] leading-relaxed text-[var(--muted)] [overflow-wrap:anywhere]">
                              {reason.detail}
                            </p>
                          </div>
                          <span
                            className="shrink-0 rounded-full px-2 py-0.5 text-[12px] font-extrabold"
                            style={{ background: band?.bg, color: band?.color }}
                          >
                            +{reason.points}
                          </span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-2 flex items-start gap-2 text-sm leading-relaxed text-[var(--muted)]">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" style={{ color: "var(--good)" }} aria-hidden />
                      The sender, subject, and message show none of the usual spam patterns.
                    </p>
                  )}

                  {/* suspicious words */}
                  {result.suspicious.length > 0 && (
                    <>
                      <h3 className="font-display mt-6 text-[16px] font-bold">Suspicious words found</h3>
                      <div className="mt-3 flex flex-wrap gap-2">
                        {result.suspicious.map((word) => (
                          <span
                            key={word}
                            className="max-w-full rounded-full px-3 py-1.5 text-[13px] font-bold [overflow-wrap:anywhere]"
                            style={{ background: band?.bg, color: band?.color }}
                          >
                            {word}
                          </span>
                        ))}
                      </div>
                    </>
                  )}

                  {/* advice */}
                  <div className="mt-6 rounded-2xl border border-[var(--line)] bg-[var(--surface-2)] px-4 py-4">
                    <h3 className="font-display flex items-center gap-2 text-[16px] font-bold">
                      <Lightbulb className="h-5 w-5 text-[var(--accent)]" aria-hidden />
                      What to do
                    </h3>
                    <ul className="mt-2.5 space-y-2">
                      {result.advice.map((tip) => (
                        <li key={tip} className="flex items-start gap-2 text-sm leading-relaxed text-[var(--muted)]">
                          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" style={{ color: band?.color }} aria-hidden />
                          <span className="min-w-0 [overflow-wrap:anywhere]">{tip}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              )}
            </section>
          </div>

          {/* FAQ */}
          <section aria-label="Frequently asked questions" className="mx-auto mt-14 max-w-3xl">
            <h2 className="font-display text-center text-[clamp(1.5rem,5vw,2rem)] font-extrabold">
              Questions, answered
            </h2>
            <div className="mt-6 space-y-3">
              {FAQS.map((faq, i) => {
                const open = openFaq === i;
                return (
                  <div
                    key={faq.q}
                    className="card-shadow overflow-hidden rounded-[20px] border border-[var(--line)] bg-[var(--surface)]"
                  >
                    <button
                      type="button"
                      onClick={() => setOpenFaq(open ? null : i)}
                      aria-expanded={open}
                      className="flex w-full items-center justify-between gap-3 px-5 py-4 text-left"
                    >
                      <span className="min-w-0 text-[15px] font-bold [overflow-wrap:anywhere]">{faq.q}</span>
                      <ChevronDown
                        className={`h-5 w-5 shrink-0 text-[var(--accent)] transition-transform ${open ? "rotate-180" : ""}`}
                        aria-hidden
                      />
                    </button>
                    {open && (
                      <p className="rise-in px-5 pb-5 text-sm leading-relaxed text-[var(--muted)]">
                        {faq.a}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
            <p className="mt-8 text-center text-[13px] text-[var(--faint)]">
              The Tools Harbor · Email Spam Checker — a guide, not a guarantee.
              When in doubt, verify through the company&apos;s official app or website.
            </p>
          </section>
        </div>
      </main>
    </div>
  );
}
