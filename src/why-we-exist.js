import { escapeHtml, renderMarkdown } from "./text.js";

export const WHY_TITLE = "Because running a business is hard enough without having to constantly watch what local government is doing.";
export const WHY_DOCUMENT_TITLE = "Our Why · Walton County Business Leaders";
export const WHY_DESCRIPTION = WHY_TITLE;
export const WHY_CANONICAL = "https://waltonleaders.org/our-why";
export const WHY_EYEBROW = "OUR WHY";

export const WHY_ARTICLE_MARKDOWN = [
  "# Who's Looking Out for Your Business?",
  "",
  "Every day, thousands of business owners throughout Walton County get up and go to work. They employ people, serve customers, pay taxes, support local charities, and contribute to the community we all call home.",
  "",
  "They're busy doing what business owners do: running their businesses.",
  "",
  "Meanwhile, local government is making decisions that can directly affect their livelihoods.",
  "",
  "New business regulations. Increased fees. Changes to zoning and permitting. Restrictions on property use. Tax increases. New reporting requirements.",
  "",
  "Sometimes these changes happen gradually. Sometimes they're introduced, discussed, and voted on before the average business owner even knows they're being considered.",
  "",
  "**And by the time they find out, it may be too late to do anything about it.**",
  "",
  "That's the problem we're here to address.",
  "",
  "# Why We Created Walton County Business Leaders",
  "",
  "There are numerous organizations in Walton County that actively advocate for their interests. They organize, attend government meetings, communicate with elected officials, and work to influence public policy.",
  "",
  "There's nothing wrong with that. It's how communities participate in local government.",
  "",
  "But who is consistently looking out for the interests of our local business owners?",
  "",
  "Who is paying attention when a new fee is proposed? When a regulation could increase operating costs? When a policy threatens an entire industry?",
  "",
  "Individual business owners often don't have the time, resources, or connections to stay on top of every issue.",
  "",
  "**We believe they deserve a voice, too.**",
  "",
  "Walton County Business Leaders was created to help bring business owners together, monitor issues affecting the local business environment, share information, and encourage meaningful participation in government decisions.",
  "",
  "We're not here to oppose everything government does. We're here to encourage thoughtful policies that support economic opportunity, responsible spending, reasonable regulations, and a thriving business community.",
  "",
  "# Why Our Organizers Are Not Publicly Identified",
  "",
  "We understand that some people are curious about who started this organization. That's a reasonable question.",
  "",
  "The answer is simple: This network was started by local business owners who care deeply about Walton County but have no interest in becoming public figures.",
  "",
  "We've all seen how quickly local issues can turn into personal attacks, social media arguments, and unnecessary controversy.",
  "",
  "Business owners have employees, customers, business relationships, and families to consider. Not everyone wants to become the subject of online criticism simply because they support a particular policy or believe something should change.",
  "",
  "For that reason, our organizers have chosen to remain behind the scenes for the time being.",
  "",
  "**We're not looking for recognition. We're looking for results.**",
  "",
  "We don't intend to use anonymous accounts to attack individuals, argue in Facebook comment sections, or publish personal accusations.",
  "",
  "That's not our purpose.",
  "",
  "Our purpose is to organize, inform, communicate, and advocate for the interests of local businesses.",
  "",
  "We recognize that credibility must be earned. We believe that comes through accurate information, responsible actions, openness about the issues we address, and the results we achieve.",
  "",
  "We also respect that some people may want to know more about the organization before deciding to participate.",
  "",
  "# What We Hope to Accomplish",
  "",
  "We want to create an environment where business owners don't have to face important local government issues alone.",
  "",
  "An environment where they can learn about proposed changes before they're approved.",
  "",
  "Where they can share concerns with others who face similar challenges.",
  "",
  "Where the business community has an opportunity to communicate directly with decision-makers.",
  "",
  "And where reasonable solutions can be discussed before policies negatively affect the people responsible for creating jobs and supporting our economy.",
  "",
  "We're interested in real participation, not online popularity.",
  "",
  "# We're Here Because We Care",
  "",
  "We live here. We work here. We invest here. We raise our families here.",
  "",
  "**We LOVE Walton County.**",
  "",
  "We want to see it remain a place where entrepreneurs can succeed, businesses can grow, people can find meaningful employment, and families can prosper.",
  "",
  "We're not asking everyone to agree with us.",
  "",
  "We're simply asking that the people whose livelihoods are affected by government decisions have an opportunity to be informed and heard.",
  "",
  "**Because a stronger Walton County starts with a stronger voice for its business community.**",
].join("\n");

export const WHY_CTA_HEADING = "GET INVOLVED";
export const WHY_CTA_PARAGRAPHS = [
  "You don't need to attend every commission meeting or follow every proposed ordinance to make a difference.",
  "Join Walton County Business Leaders, stay informed, and help make sure local business owners have a seat at the table.",
];
export const WHY_CTA_TAGLINE = "Your business. Your community. Your voice.";
export const WHY_CTA_BUTTON = "Join Walton County Business Leaders";

export function emphasizePullQuotes(html) {
  return String(html ?? "").replace(
    /<p><strong>([^<]+)<\/strong><\/p>/g,
    '<p class="pull-quote"><strong>$1</strong></p>',
  );
}

export function renderWhyArticleBody(markdown = WHY_ARTICLE_MARKDOWN) {
  return emphasizePullQuotes(renderMarkdown(markdown));
}

export function renderWhyCta() {
  const paragraphs = WHY_CTA_PARAGRAPHS.map((line) => `<p>${escapeHtml(line)}</p>`).join("\n          ");
  return `<div class="article-cta-block">
          <h2>${escapeHtml(WHY_CTA_HEADING)}</h2>
          ${paragraphs}
          <p class="cta-tagline"><strong>${escapeHtml(WHY_CTA_TAGLINE)}</strong></p>
          <p class="article-cta"><a class="button" href="/join">${escapeHtml(WHY_CTA_BUTTON)}</a></p>
        </div>`;
}

const ARTICLE_CSS = `
      .article-copy > .eyebrow {
        font-size: 10px;
        letter-spacing: 1.6px;
        line-height: 1.5;
        font-weight: 600;
        text-transform: uppercase;
      }
      .article-copy > .eyebrow::before {
        content: "";
        display: inline-block;
        width: 34px;
        height: 2px;
        background: var(--gold);
        vertical-align: middle;
        margin-right: 15px;
      }
      .article-copy h1 {
        line-height: 1.12;
        text-wrap: balance;
        overflow-wrap: break-word;
      }
      .article-copy .prose h2 {
        margin: 36px 0 16px;
        font-size: 28px;
        line-height: 1.2;
        text-wrap: balance;
        overflow-wrap: break-word;
      }
      .article-copy .prose p {
        margin: 0 0 18px;
        font-size: 18px;
        line-height: 1.6;
      }
      .article-copy .prose .pull-quote {
        margin: 28px 0;
        padding: 2px 0 2px 18px;
        border-left: 3px solid var(--gold);
        font-size: 1.06em;
        line-height: 1.45;
      }
      .article-copy .prose ul {
        margin: 0 0 22px;
        padding: 0 0 0 1.2em;
      }
      .article-copy .prose li {
        margin: 0 0 10px;
        font-size: 18px;
        line-height: 1.6;
      }
      .article-copy .prose a {
        text-decoration: underline;
        text-decoration-color: var(--gold);
        text-decoration-thickness: 2px;
        text-underline-offset: 3px;
      }
      .article-cta-block {
        margin-top: 44px;
        padding-top: 32px;
        border-top: 2px solid var(--gold);
      }
      .article-cta-block h2 {
        margin: 0 0 16px;
        font-size: 28px;
        letter-spacing: 0.04em;
      }
      .article-cta-block .cta-tagline {
        margin: 8px 0 0;
        font-size: 1.05em;
      }
      .article-cta { margin: 28px 0 0; }
      @media (min-width: 801px) {
        .article-copy > .eyebrow {
          letter-spacing: 2.4px;
          font-size: 12px;
        }
        .article-copy .prose p,
        .article-copy .prose li { font-size: 19px; }
        .article-copy .prose h2,
        .article-cta-block h2 { font-size: 32px; }
      }
      @media (max-width: 360px) {
        .article-copy h1 { font-size: 28px; }
        .article-copy .prose h2,
        .article-cta-block h2 { font-size: 24px; }
        .article-copy .prose p,
        .article-copy .prose li { font-size: 17px; }
      }
`;

function count(haystack, needle) {
  return haystack.split(needle).length - 1;
}

export function renderWhyWeExistPage(joinHtml) {
  const joinTitle = "Request membership · Walton County Business Leaders";
  const joinDescription =
    "Request membership in Walton County Business Leaders. Membership is free and applications are reviewed before anyone is added.";
  let page = String(joinHtml ?? "");
  if (count(page, joinTitle) !== 3) throw new Error("join title shell changed");
  if (count(page, joinDescription) !== 3) throw new Error("join description shell changed");
  if (count(page, "https://waltonleaders.org/join") !== 2) throw new Error("join canonical shell changed");
  if (count(page, 'href="#apply"') !== 1) throw new Error("join skip link changed");
  if (count(page, '<main id="apply">') !== 1) throw new Error("join main changed");
  if (count(page, "</style>") !== 1) throw new Error("join style shell changed");

  const body = renderWhyArticleBody();
  if (!body.includes("Who&#39;s Looking Out for Your Business?")) throw new Error("article heading missing");
  if (body.includes("waltoncountybusinessleaders.org")) throw new Error("unexpected organization domain");
  if (body.includes("www.waltonleaders.org")) throw new Error("redundant site url should be omitted");
  if (/[—–]/.test(body) || /[—–]/.test(WHY_TITLE) || /[—–]/.test(WHY_DESCRIPTION) || /[—–]/.test(WHY_DOCUMENT_TITLE)) {
    throw new Error("article copy contains an em or en dash");
  }

  const main = `<main id="our-why">
      <article class="container apply">
        <div class="apply-copy article-copy">
          <p class="eyebrow">${WHY_EYEBROW}</p>
          <h1>${escapeHtml(WHY_TITLE)}</h1>
          <div class="prose">
            ${body}
          </div>
          ${renderWhyCta()}
        </div>
      </article>
    </main>`;

  page = page.split(joinTitle).join(escapeHtml(WHY_DOCUMENT_TITLE));
  page = page.split(joinDescription).join(escapeHtml(WHY_DESCRIPTION));
  page = page.split("https://waltonleaders.org/join").join(WHY_CANONICAL);
  page = page.replace(/<main id="apply">[\s\S]*?<\/main>/, main);
  page = page.replace('href="#apply"', 'href="#our-why"');
  page = page.replace("</style>", `${ARTICLE_CSS}    </style>`);
  return page;
}
