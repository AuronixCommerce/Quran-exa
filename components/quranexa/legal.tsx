import {UrduLegal} from "./legal-ur";
import Link from "next/link";
import type { Locale } from "@/lib/quranexa/types";

type Section = { title: string; paragraphs: string[] };
const privacy: Section[] = [
  { title: "1. Who we are and what this policy covers", paragraphs: [
    "Quran -EXA is an Islamic educational and Quran study platform operated by Auronix Commerce LLC. It provides Quran reading and translations, Hadith, Tafsir, duas, Kalmas, search and source-grounded AI explanations. This Privacy Policy describes the information we collect when you use Quran -EXA, including its website, guest features and account services.",
    "You can read and explore public materials without creating an account. Sign-in is optional and enables synchronization of your personal library and conversations."
  ]},
  { title: "2. Information we collect", paragraphs: [
    "Account information: your email address, display name, account identifier, email verification status, sign-in provider, profile picture if supplied, and account creation and last sign-in information. For email/password registration, authentication and password handling are performed by Firebase Authentication; we do not ask for your Google password.",
    "Study information: saved verses and bookmarks, reading history and progress, language and appearance preferences, account profile settings, chat titles, questions, responses, and attached source references. You may also submit feedback, reports or correction suggestions.",
    "Technical information: session and authentication identifiers, guest quota identifiers, request timestamps, and limited network or device information used to operate and secure the service. Our hosting and authentication providers may process IP addresses, browser information and diagnostic logs as part of delivering their services."
  ]},
  { title: "3. Sign in with Google and Google user data", paragraphs: [
    "If you choose Google Sign-In, Google and Firebase Authentication provide basic account identity information needed to authenticate you, including an account identifier, email address, display name, verification status and profile picture when available and authorized. Quran -EXA uses this information to create or recognize your account, maintain secure sign-in, display your profile and synchronize your saved study content. A limited administrative account directory also records identity and sign-in information for account management.",
    "We request only the basic identity permissions needed for sign-in. Quran -EXA does not request access to Gmail messages, Google Drive files, Google Photos libraries, contacts, Google Calendar or other unrelated Google services. Signing in with Google does not grant Quran -EXA access to your Google password, and does not save your conversations into Google Drive.",
    "Google user data is handled through Firebase Authentication and the account systems described in this policy. We do not sell it, use it for targeted advertising, or send Google account identifiers, email addresses, authentication tokens or profile information to the AI service as part of normal AI requests. Quran -EXA's use of Google API information complies with the Google API Services User Data Policy, including applicable Limited Use requirements."
  ]},
  { title: "4. How we use information", paragraphs: [
    "We process information to provide reading, search, translation, audio and AI features; authenticate your account; maintain saved items and preferences; respond to support requests; investigate reports; protect the service against abuse; and maintain essential operational records. We do not use your Google identity to create advertising profiles.",
    "Where relevant law requires a legal basis, we process necessary account and service information to provide the requested service, protect security and legitimate operational interests, comply with applicable legal duties, or act on your consent where required. You may choose not to sign in or not to use optional features."
  ]},
  { title: "5. AI questions, search and religious privacy", paragraphs: [
    "When you use Ask Quran -EXA, your question, chosen language and selected source excerpts are sent to Auronix Intelligence, which may use AI infrastructure and model providers to generate an educational answer. Your first question may also be sent to generate a short chat title. The integration does not forward your account authentication token or stored chat history. Questions themselves may contain personal information if you choose to include it.",
    "Do not include passwords, financial information, private health information, confidential personal details or another person's private information in AI questions. Religious questions and reading habits can be sensitive; please share only what is necessary. AI outputs can be inaccurate and should not be treated as definitive religious rulings.",
    "Optional online Quran lookup sends a predefined Quran topic to Al Quran Cloud rather than your complete question or identity. Additional translation resources and recitation audio may be provided by external services, including Quran Foundation and Islamic Network, when those features are used. These services receive the technical requests needed for their functionality."
  ]},
  { title: "6. Storage, cookies and guest use", paragraphs: [
    "Guest conversations and preferences are retained in your browser's local storage. A signed, essential guest cookie (quranexa_guest) records a visitor identifier and remaining message allowance for up to one year. Clearing website data can remove guest content and preferences. Firebase also uses browser storage to maintain authentication sessions.",
    "When signed in, conversations are stored in the Quran -EXA chat database; bookmarks, reading history, profile details and preferences are stored in a separate Firebase user database. Existing accounts may continue to use their earlier account project. Guest conversations may synchronize to your signed-in account when you sign in.",
    "Account-directory entries and administrative review records use encrypted storage in the application. Authentication verification, user-scoped database paths and access controls restrict access. We use HTTPS and server-side credential handling, but no internet service or storage system can guarantee absolute security."
  ]},
  { title: "7. Who receives information", paragraphs: [
    "We use Google Firebase for authentication, account storage and database services; Vercel for hosting and technical delivery; Auronix Intelligence for AI processing; and source and audio providers for the features described above. These providers process the information necessary to perform their roles under their applicable policies.",
    "Authorized staff may access account administration, support and review records as needed to investigate a request, maintain security or correct errors. We may disclose information when legally required, to prevent harm or fraud, or to protect legal rights. We do not sell Google user data or share it with data brokers or advertisers."
  ]},
  { title: "8. Retention and deletion", paragraphs: [
    "Account content remains associated with your account while it is needed to provide synchronization or until you remove it or request deletion. You can remove saved items and conversations through the relevant controls. Guest data remains in your browser until removed or cleared. Essential guest cookies expire as described above.",
    "To request account deletion, access, correction or export of your personal information, contact business@auronixcommerce.com from your account email and identify Quran -EXA in the subject. We may verify your identity before processing a request. We will address requests in accordance with applicable law, subject to narrowly necessary security, legal, backup or operational retention. Deleting a chat or signing out is not the same as deleting your entire account.",
    "You can revoke Google Sign-In access through your Google Account's third-party connections settings at myaccount.google.com/connections. Revoking access prevents future authorized sign-in through that connection but does not automatically erase data already stored in Quran -EXA; send an account deletion request if desired."
  ]},
  { title: "9. Your choices and privacy rights", paragraphs: [
    "You may use public study features as a guest, decline optional features, edit your preferences and profile, remove saved items, sign out, and clear local site data. Depending on your jurisdiction, you may have rights to access, correct, delete, restrict processing, object or receive a portable copy of personal data and to complain to your local privacy authority.",
    "Quran -EXA is intended for general educational use, not for collecting information about children. Children who cannot lawfully consent to an account should use the service under the guidance and consent of a parent or guardian where required. Contact us if you believe a child's personal information was collected improperly."
  ]},
  { title: "10. International processing and security", paragraphs: [
    "Quran -EXA and its infrastructure may process information in the United States and other locations where its service providers operate. Where legally required, we will apply appropriate safeguards for international transfers. If we discover a security incident affecting personal information, we will investigate and take action in accordance with applicable law."
  ]},
  { title: "11. Changes and contact", paragraphs: [
    "We may update this policy when our features, providers or legal obligations change. Material changes will be disclosed through the service or another appropriate notice. If we seek additional Google data beyond the permissions described here, we will update this policy and request any necessary new authorization before access.",
    "For privacy, account deletion, security or Google Sign-In questions, email business@auronixcommerce.com. Please include Quran -EXA in your subject line."
  ]}
];
const terms: Section[] = [
  { title: "1. Acceptance and operator", paragraphs: [
    "These Terms of Service govern your use of Quran -EXA, operated by Auronix Commerce LLC. Quran -EXA provides online Islamic educational resources, Quran reading, Hadith, Tafsir, duas, Kalmas, search and AI-assisted explanations. By using the service, you agree to these Terms. If you do not agree, please do not use the service.",
    "Our Privacy Policy explains how information is handled. Google Sign-In and third-party services may also be subject to their own terms and policies."
  ]},
  { title: "2. Eligibility and your account", paragraphs: [
    "Public study features are available without creating an account. To use account features, provide accurate information, safeguard your credentials and secure your device. You are responsible for activity under your account except where caused by a breach beyond your reasonable control. Report unauthorized access promptly.",
    "If you are below the age required to consent to online services where you live, a parent or guardian must provide any legally required permission and supervision. Do not impersonate another person or access an account that is not yours."
  ]},
  { title: "3. Educational purpose and religious guidance", paragraphs: [
    "Quran -EXA supports learning and reflection. It is not a substitute for qualified Islamic scholars, authoritative source editions, or professional medical, legal, financial or mental-health advice. The platform does not issue binding fatwas or guarantee any particular religious interpretation.",
    "Translations, Tafsir and Hadith editions may reflect different scholarly approaches. References and grades are tied to the displayed sources. Technical validation cannot establish scholarly correctness. Consult a qualified scholar for personal religious rulings and verify important passages against original, reliable editions."
  ]},
  { title: "4. AI-generated explanations", paragraphs: [
    "Ask Quran -EXA retrieves source passages and generates educational explanations through Auronix Intelligence. We attempt to validate citations and distinguish explanations from original scripture, but generated content can contain errors, omissions or misinterpretations. Verify citations and do not rely on generated answers as your sole basis for significant decisions.",
    "Do not submit private third-party information or highly sensitive personal information. Features may return no answer where reliable evidence is insufficient, and may be unavailable because of technical limits, maintenance or service-provider availability. No unlimited AI access or guaranteed response time is promised."
  ]},
  { title: "5. Acceptable use", paragraphs: [
    "Use Quran -EXA lawfully and respectfully. Do not compromise security, impersonate others, harass users or staff, transmit malware, attempt to bypass quotas or access controls, abuse automated endpoints, scrape in a manner that disrupts the service, or submit unlawful content. Do not present fabricated citations or modified scripture as authentic.",
    "Do not use the service to promote violence, hatred, exploitation, fraud or other unlawful activity. We may restrict or suspend access where reasonably necessary to prevent abuse, meet legal requirements, address security issues or enforce these Terms."
  ]},
  { title: "6. Content, sources and intellectual property", paragraphs: [
    "Original sacred texts and third-party translations, Hadith collections, Tafsir editions, audio and other source materials retain their respective rights, attribution and license conditions. Quran -EXA does not claim ownership of the Quran or of third-party source editions. Consult the Source Policy and original providers for applicable attribution and reuse terms.",
    "Quran -EXA's original interface, software, branding, and original explanatory materials are protected by applicable rights. You may use the available features for personal educational purposes subject to the source-specific licenses and these Terms. Copying public religious source material does not remove applicable attribution or edition requirements.",
    "You retain applicable rights in your own questions and submissions. You grant Quran -EXA permission to process them as needed to operate the requested features and address feedback, as described in the Privacy Policy."
  ]},
  { title: "7. Availability, accounts and changes", paragraphs: [
    "The service may be modified, maintained, interrupted or discontinued, including features that depend on Firebase, hosting or model providers. Usage limits may apply and may change to maintain fair access. We do not guarantee uninterrupted availability, permanent storage or compatibility with every device.",
    "You may stop using the service, sign out, delete saved items or request account deletion. If you experience authentication or data synchronization difficulties, contact support. We will take reasonable steps to preserve account integrity when changing account systems, but users should keep independent copies of important study notes."
  ]},
  { title: "8. Third-party services and links", paragraphs: [
    "Some features rely on external services, including Google/Firebase, AI infrastructure, hosting, source databases and audio providers. External websites and services have their own terms, privacy practices and availability. A citation or link does not imply endorsement or affiliation. Quran -EXA is not affiliated with or endorsed by Google."
  ]},
  { title: "9. Disclaimers and liability", paragraphs: [
    "To the extent permitted by applicable law, Quran -EXA is provided on an as-available basis without warranties of uninterrupted operation, universal accuracy or suitability for every purpose. Nothing here excludes mandatory consumer rights, or liability that cannot lawfully be excluded or limited.",
    "To the extent permitted by law, we are not responsible for loss arising from misuse of the service, reliance on unverified AI content, unauthorized access resulting from compromised user credentials, or third-party outages. Please report defects and inaccurate citations so they can be investigated."
  ]},
  { title: "10. Termination, disputes and legal rights", paragraphs: [
    "We may suspend access when necessary to address serious abuse, protect the service or comply with law. You may stop using Quran -EXA at any time. Provisions intended to survive termination, including intellectual property and applicable limitation provisions, continue as permitted by law.",
    "We encourage you to contact us first to resolve disputes. Applicable mandatory consumer and privacy laws and the jurisdiction rights available to you remain unaffected."
  ]},
  { title: "11. Updates and contact", paragraphs: [
    "We may amend these Terms as the platform develops. Material changes will be communicated through an appropriate notice, and any further consent required by applicable law will be requested. Review the effective date for the current version.",
    "For questions, support, accessibility issues or source correction requests, email business@auronixcommerce.com and include Quran -EXA in the subject."
  ]}
];

export function LegalPage({kind,locale}:{kind:"privacy"|"terms";locale:Locale}) {
  if(locale==="ur")return <UrduLegal kind={kind}/>;
  const isPrivacy=kind==="privacy";
  const sections=isPrivacy?privacy:terms;
  const title=isPrivacy?"Privacy Policy":"Terms of Service";
  const intro=locale==="ar"?"النص القانوني الكامل متاح باللغة الإنجليزية أدناه.":"";
  return <article className="prose-panel legal-document" lang="en" dir="ltr">
    <header className="legal-heading">
      <p className="eyebrow">Quran -EXA · Legal &amp; Trust</p>
      <h1>{title}</h1>
      <p className="legal-date">Effective and last updated: December 31, 2026</p>
      {intro&&<p lang={locale} dir="rtl">{intro}</p>}
      <nav className="legal-links" aria-label="Legal pages">
        <Link href={`/${locale}`}>Home</Link><Link href={`/${locale}/${isPrivacy?"terms":"privacy"}`}>{isPrivacy?"Terms of Service":"Privacy Policy"}</Link><Link href={`/${locale}/sources`}>Source Policy</Link>
      </nav>
    </header>
    <nav className="legal-index" aria-label="Contents"><strong>Contents</strong><ol>{sections.map((s,i)=><li key={s.title}><a href={`#section-${i+1}`}>{s.title.replace(/^\d+\. /,"")}</a></li>)}</ol></nav>
    {sections.map((s,i)=><section id={`section-${i+1}`} key={s.title}><h2>{s.title}</h2>{s.paragraphs.map((p,j)=><p key={j}>{p}</p>)}
      {isPrivacy&&i===2&&<p><a href="https://developers.google.com/terms/api-services-user-data-policy" target="_blank" rel="noreferrer">Google API Services User Data Policy</a> · <a href="https://policies.google.com/privacy" target="_blank" rel="noreferrer">Google Privacy Policy</a></p>}
      {isPrivacy&&i===7&&<p><a href="https://myaccount.google.com/connections" target="_blank" rel="noreferrer">Manage Google Account connections</a></p>}
    </section>)}
    <aside className="legal-contact"><h2>Contact Quran -EXA</h2><p>Auronix Commerce LLC</p><a href="mailto:business@auronixcommerce.com?subject=Quran%20-EXA%20Support">business@auronixcommerce.com</a></aside>
  </article>;
}
