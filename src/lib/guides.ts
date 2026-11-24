export type GuideSection = {
  heading: string;
  paragraphs: string[];
  bullets?: string[];
};

export type GuideArticle = {
  slug: string;
  title: string;
  description: string;
  category: string;
  readTime: string;
  publishedAt: string;
  updatedAt: string;
  author: string;
  intro: string;
  sections: GuideSection[];
  relatedLinks: Array<{ label: string; to: string }>;
};

export const GUIDES: readonly GuideArticle[] = [
  {
    slug: "how-to-share-large-files-online",
    title: "How to Share Large Files Online Without Losing Quality",
    description: "Learn how to upload large videos, photos, and documents to the cloud and share them using a single link without email attachment limits or chat compression.",
    category: "File Sharing Tutorials",
    readTime: "4 min read",
    publishedAt: "2026-11-24",
    updatedAt: "2026-11-24",
    author: "Tanyora Team",
    intro: "Email attachments usually cap out at 25 MB, and messaging apps heavily compress videos and photos. Sharing a cloud link lets you send the original file once and keep full control over who can access it.",
    sections: [
      {
        heading: "Why direct cloud links beat chat attachments",
        paragraphs: [
          "When you upload a video or high-resolution photo to a cloud library, the file stays stored in its original format. Instead of sending the same heavy file to ten different chats, you generate one clean link.",
        ],
        bullets: [
          "Preserve original video and image quality without chat re-encoding.",
          "Share videos, photos, audio, documents, and archives up to 1 TB per file.",
          "Update or remove access from your dashboard without resending anything.",
        ],
      },
      {
        heading: "Step-by-step: sharing a file on Tanyora",
        paragraphs: [
          "Create a free Tanyora account on the web dashboard or Android app, upload your file to My Files, and generate a share link. Before sending the link, choose an expiration window that matches your needs — 1 hour, 24 hours, 7 days, 30 days, or never expires.",
          "Recipients open shared links in the Tanyora Android app, where videos support custom playback controls including 2x and 3x speed and 10-second skips.",
        ],
      },
      {
        heading: "Keep shared files safe and organized",
        paragraphs: [
          "Give files clear names before sharing so recipients know what they are opening. Only upload content you own or have permission to distribute; Tanyora runs automated safety checks and enforces strict acceptable-use rules.",
        ],
      },
    ],
    relatedLinks: [
      { label: "Explore Online File Sharing", to: "/file-sharing" },
      { label: "Explore Cloud Storage", to: "/cloud-storage" },
      { label: "Browse All Guides", to: "/guides" },
    ],
  },
  {
    slug: "expiring-file-links-guide",
    title: "Using Expiring File Links to Control Access Over Time",
    description: "A practical guide to setting time limits on shared cloud links — 1 hour, 24 hours, 7 days, or 30 days — so your files stay available only as long as intended.",
    category: "Online Privacy & Security",
    readTime: "3 min read",
    publishedAt: "2026-11-24",
    updatedAt: "2026-11-24",
    author: "Tanyora Team",
    intro: "Not every shared file needs to stay accessible forever. Setting an expiration timer ensures time-sensitive deliveries, client previews, or event media automatically stop opening once the window closes.",
    sections: [
      {
        heading: "Choosing the right link expiry window",
        paragraphs: [
          "Match your expiry duration to how recipients actually use the file:",
        ],
        bullets: [
          "1 hour or 24 hours — quick handoffs, temporary drafts, or one-time reviews.",
          "7 days — group sharing, project milestones, or weekly community posts.",
          "30 days — longer campaigns or study resources that people revisit.",
          "Never expires — evergreen libraries you want available until you manually delete them.",
        ],
      },
      {
        heading: "Revoking access before expiry",
        paragraphs: [
          "Plans change. You can delete a file or remove sharing directly from your Tanyora dashboard at any time. Once deleted, the share link stops serving the file.",
        ],
      },
      {
        heading: "Safety checks and private storage",
        paragraphs: [
          "Uploaded files are stored privately and delivered through guarded access checks rather than open public directory listings. Every share link rechecks file safety and expiry status before opening.",
        ],
      },
    ],
    relatedLinks: [
      { label: "Learn about Online File Sharing", to: "/file-sharing" },
      { label: "Read Tanyora Security & Disclosure", to: "/security" },
    ],
  },
  {
    slug: "creator-earnings-guide",
    title: "How the Tanyora Website Creator Program Works",
    description: "Understand eligible views, the $4 per 1,000 counted views rate, 24-hour view cooldowns, 10% referral commissions, and weekly $10 payouts on the Tanyora website.",
    category: "Creator Resources",
    readTime: "4 min read",
    publishedAt: "2026-11-24",
    updatedAt: "2026-11-24",
    author: "Tanyora Team",
    intro: "Creators who share original or permitted content on Tanyora can track eligible views and request payouts directly from the website dashboard. Here is how counting, referrals, and withdrawals work in plain terms.",
    sections: [
      {
        heading: "Transparent view counting and rate",
        paragraphs: [
          "Eligible creator-counted views earn $4.00 per 1,000 views on the website. To keep traffic clean and protect ad partners from invalid activity, Tanyora enforces one counted view per signed-in viewer per file within a rolling 24-hour window, and discloses the active counted-view percentage in your dashboard.",
        ],
      },
      {
        heading: "10% referral commission (no signup bonus)",
        paragraphs: [
          "Every website account includes a unique short referral link at tanyora.com/r/your-code. When creators you invite earn from eligible views, you receive a 10% referral commission on their eligible view earnings. There is no flat signup bonus.",
        ],
      },
      {
        heading: "Weekly payouts with $10 minimum withdrawal",
        paragraphs: [
          "Once your available balance reaches $10, request a withdrawal from the website Withdraw page using UPI, PayPal, Bank Transfer, or USDT. Requests are reviewed and processed weekly. Creator earnings, referrals, and payouts are website-only; the Android app focuses strictly on cloud storage and file sharing.",
        ],
      },
    ],
    relatedLinks: [
      { label: "View the Creator Program Page", to: "/creator-program" },
      { label: "Read Website Creator & Financial Policy", to: "/website-financial-policy" },
    ],
  },
  {
    slug: "telegram-bot-file-uploads",
    title: "Managing Tanyora Uploads & Links With Official Telegram Bots",
    description: "Connect your permanent Tanyora API key once to use official Telegram bots for account summaries, fast video uploads up to 20 MB, and share-link conversion.",
    category: "Productivity",
    readTime: "3 min read",
    publishedAt: "2026-11-24",
    updatedAt: "2026-11-24",
    author: "Tanyora Team",
    intro: "If you already manage communities or files inside Telegram, Tanyora's website Bot API lets you connect your account once and work across all official Tanyora bots without switching tabs.",
    sections: [
      {
        heading: "Connect once with your permanent API key",
        paragraphs: [
          "Open Bot Info in your Tanyora website dashboard, copy your permanent 15-letter API key, and send /api <your-key> to an official Tanyora bot. One connection covers all four official bots.",
        ],
      },
      {
        heading: "What each official bot handles",
        paragraphs: [
          "Each bot focuses on one fast workflow:",
        ],
        bullets: [
          "Profile Bot — check your file count, storage used, counted views, referrals, and balance with /profile.",
          "Video Uploader Bot — send supported videos up to 20 MB with live upload progress, speed, and ETA; once your share link is ready, the original video message is cleaned up from chat.",
          "OC Link Converter Bot — paste an eligible Tanyora share link to add a converted copy to your own library.",
          "TeraBox Converter Bot — paste any HTTPS TeraBox video link (up to 100 MB) to import it into My Files and get a ready-to-share Tanyora link after safety checks.",
        ],
      },
      {
        heading: "Need larger uploads?",
        paragraphs: [
          "Telegram's bot upload flow supports videos up to 20 MB. For larger videos, archives, or documents up to 1 TB, upload directly through the Tanyora web dashboard or Android app.",
        ],
      },
    ],
    relatedLinks: [
      { label: "Join Official Tanyora Channels", to: "/channels" },
      { label: "Explore the Creator Program", to: "/creator-program" },
    ],
  },
];

export function getGuideBySlug(slug: string): GuideArticle | undefined {
  return GUIDES.find((g) => g.slug === slug);
}