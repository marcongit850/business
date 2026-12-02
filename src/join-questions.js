export const HELP_WAYS = [
  "Attend member meetings",
  "Speak at public meetings when needed",
  "Share my professional expertise",
  "Help recruit members",
  "Just stay informed",
];

export const JOIN_ANSWER_KEYS = [
  "involvement_why",
  "group_focus",
  "hear_about",
  "holds_office",
  "office_details",
  "help_ways",
  "private_group_understood",
  "guidelines_agreed",
  "guidelines_agreed_at",
];

export const JOIN_ANSWER_LABELS = {
  involvement_why: "Why do you want to be involved with this group?",
  group_focus: "What would you most like the group to focus on or do?",
  hear_about: "How did you hear about us? If someone referred you, who?",
  holds_office: "Do you currently hold elected office or serve on a county board, committee, or advisory council?",
  office_details: "If yes, which one?",
  help_ways: "How would you like to help?",
  private_group_understood: "Private group acknowledgment",
  guidelines_agreed: "Member Guidelines agreement",
  guidelines_agreed_at: "Agreement time",
};

export const FIELD_LIMIT = 4000;
const REQUIRED_ERROR = "Please fill in all required fields with a valid email.";

export const PRIVATE_GROUP_LABEL = "I understand this is a private, independent group and is not affiliated with Walton County government or any county agency.";
export const PRIVATE_GROUP_ERROR = "Please check the box to confirm you understand this is a private, independent group and is not affiliated with Walton County government or any county agency.";

export const AGREEMENT_LABEL = "I agree to keep member discussions, member information, and shared materials confidential, and not to share or post them publicly, including on social media or in Facebook groups, without the network's permission. I have read the Member Guidelines and understand membership is free and can be ended if they are not followed.";

export const BUSINESS_SITE = {
  name: "Walton County Business Leaders",
  origin: "https://waltonleaders.org",
  joinTitle: "Request membership · Walton County Business Leaders",
  joinDescription: "Request membership in Walton County Business Leaders. Membership is free and applications are reviewed before anyone is added.",
  credit: "Walton County Business Leaders · Walton County, Florida",
  supportLine: "We are here to support business owners and the community, not to seek publicity or recognition.",
  joinButton: "Request membership",
};

export const BUILDERS_SITE = {
  name: "Walton County Builders Network",
  origin: "https://waltonbuildersnetwork.org",
  joinTitle: "Request membership · Walton County Builders Network",
  joinDescription: "Request membership in the Walton County Builders Network. Membership is free and applications are reviewed before anyone is added.",
  credit: "Walton County Builders Network · Walton County, Florida",
  supportLine: "We are here to support builders and the community, not to seek publicity or recognition.",
  joinButton: "Request membership",
};

export const TOURISM_SITE = {
  name: "Walton County Tourism Network",
  origin: "https://waltontourism.org",
  joinTitle: "Request membership · Walton County Tourism Network",
  joinDescription: "Request membership in the Walton County Tourism Network. Membership is free, for tourism supporters and tourism-dependent businesses, and an administrator reviews each application.",
  credit: "Walton County Tourism Network · Walton County, Florida",
  supportLine: "We are here to support tourism businesses and the community, not to seek publicity or recognition.",
  joinButton: "Request membership",
};

export function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function trimText(value) {
  return String(value ?? "").replace(/\r\n/g, "\n").trim();
}

export function trimLine(value) {
  return String(value ?? "").replace(/[\r\n]+/g, " ").trim();
}

function valuesOf(source, key) {
  if (source && typeof source.getAll === "function") {
    return source.getAll(key);
  }
  if (source && typeof source.get === "function") {
    const value = source.get(key);
    return value == null ? [] : [value];
  }
  const value = source?.[key];
  if (value == null || value === "") return [];
  if (Array.isArray(value)) return value;
  return String(value).split("\n");
}

function firstOf(source, key) {
  const values = valuesOf(source, key);
  return values.length ? values[0] : "";
}

export function selectedHelpWays(source) {
  const picked = new Set(valuesOf(source, "help_ways").map((value) => trimLine(value)));
  return HELP_WAYS.filter((option) => picked.has(option));
}

function isIsoTimestamp(value) {
  if (typeof value !== "string" || !value) return false;
  const time = Date.parse(value);
  return Number.isFinite(time) && new Date(time).toISOString() === value;
}

export function readJoinAnswers(source, { agreedAt } = {}) {
  const holdsOffice = trimLine(firstOf(source, "holds_office"));
  const agreed = trimLine(firstOf(source, "guidelines_agreed"));
  const privateGroup = trimLine(firstOf(source, "private_group_understood"));
  const existingTime = trimLine(firstOf(source, "guidelines_agreed_at"));
  const agreedAtValue = agreed === "Yes"
    ? (isIsoTimestamp(existingTime) ? existingTime : isIsoTimestamp(agreedAt) ? agreedAt : new Date().toISOString())
    : "";
  return {
    involvement_why: trimText(firstOf(source, "involvement_why")),
    group_focus: trimText(firstOf(source, "group_focus")),
    hear_about: trimText(firstOf(source, "hear_about")),
    holds_office: holdsOffice,
    office_details: holdsOffice === "Yes" ? trimText(firstOf(source, "office_details")) : "",
    help_ways: selectedHelpWays(source).join("\n"),
    private_group_understood: privateGroup,
    guidelines_agreed: agreed,
    guidelines_agreed_at: agreedAtValue,
  };
}

export function joinAnswersError(answers) {
  if (!answers?.involvement_why || !answers.group_focus || !answers.hear_about) return REQUIRED_ERROR;
  if (answers.holds_office !== "Yes" && answers.holds_office !== "No") return REQUIRED_ERROR;
  if (answers.holds_office === "Yes" && !answers.office_details) return REQUIRED_ERROR;
  if (answers.private_group_understood !== "Yes") return PRIVATE_GROUP_ERROR;
  if (answers.guidelines_agreed !== "Yes" || !isIsoTimestamp(answers.guidelines_agreed_at)) return REQUIRED_ERROR;
  for (const key of JOIN_ANSWER_KEYS) {
    if (String(answers[key] || "").length > FIELD_LIMIT) return REQUIRED_ERROR;
  }
  return "";
}

export function validateJoinAnswers(source, options) {
  const value = readJoinAnswers(source, options);
  const error = joinAnswersError(value);
  if (error) return { error };
  return { value };
}

export function joinAnswersEmailLines(answers) {
  const help = answers.help_ways || "(not provided)";
  const office = answers.holds_office === "Yes"
    ? `Yes. ${answers.office_details}`
    : answers.holds_office || "(not provided)";
  return [
    "Why they want to be involved:",
    answers.involvement_why,
    "",
    "What they would most like the group to focus on or do:",
    answers.group_focus,
    "",
    "How they heard about us:",
    answers.hear_about,
    "",
    "Holds elected office or serves on a county board, committee, or advisory council: " + office,
    "How they would like to help: " + help,
    "Private group acknowledgment: " + answers.private_group_understood,
    "Member Guidelines agreement: " + answers.guidelines_agreed,
    "Agreement time: " + answers.guidelines_agreed_at,
  ];
}

export const JOIN_QUESTIONS_HTML = `          <label>Why do you want to be involved with this group?
            <textarea name="involvement_why" rows="4" required></textarea>
          </label>
          <label>What would you most like the group to focus on or do?
            <textarea name="group_focus" rows="4" required></textarea>
          </label>
          <label>How did you hear about us? If someone referred you, who?
            <input type="text" name="hear_about" required>
          </label>
          <fieldset class="choice-group">
            <legend>Do you currently hold elected office or serve on a county board, committee, or advisory council? If yes, which one?</legend>
            <div class="choice-list choice-list-inline">
              <label><input type="radio" name="holds_office" value="Yes" required> Yes</label>
              <label><input type="radio" name="holds_office" value="No" required> No</label>
            </div>
            <label class="office-details" data-office-details>
              If yes, which one?
              <input type="text" name="office_details">
            </label>
          </fieldset>
          <fieldset class="choice-group">
            <legend>How would you like to help? <span class="optional">(optional)</span></legend>
            <div class="choice-list">
              <label><input type="checkbox" name="help_ways" value="Attend member meetings"> Attend member meetings</label>
              <label><input type="checkbox" name="help_ways" value="Speak at public meetings when needed"> Speak at public meetings when needed</label>
              <label><input type="checkbox" name="help_ways" value="Share my professional expertise"> Share my professional expertise</label>
              <label><input type="checkbox" name="help_ways" value="Help recruit members"> Help recruit members</label>
              <label><input type="checkbox" name="help_ways" value="Just stay informed"> Just stay informed</label>
            </div>
          </fieldset>
          <label class="agreement">
            <input type="checkbox" name="guidelines_agreed" value="Yes" required>
            <span>I agree to keep member discussions, member information, and shared materials confidential, and not to share or post them publicly, including on social media or in Facebook groups, without the network's permission. I have read the <a href="/member-guidelines" target="_blank" rel="noopener noreferrer">Member Guidelines</a> and understand membership is free and can be ended if they are not followed.</span>
          </label>
          <label class="agreement agreement-private">
            <input type="checkbox" name="private_group_understood" value="Yes" required>
            <span>${PRIVATE_GROUP_LABEL}</span>
          </label>`;

export const JOIN_QUESTIONS_CSS = `
      .apply-form input[type="checkbox"],
      .apply-form input[type="radio"] {
        width: auto;
        padding: 0;
        border: none;
        background: transparent;
        flex: none;
        accent-color: #001840;
      }
      .apply-form .choice-group {
        margin: 0;
        padding: 0;
        border: none;
        display: grid;
        gap: 10px;
      }
      .apply-form .choice-group legend {
        padding: 0;
        font-size: 13px;
        font-weight: 600;
        letter-spacing: 0.04em;
      }
      .apply-form .choice-group .optional {
        font-weight: 400;
        letter-spacing: 0;
      }
      .apply-form .choice-list {
        display: grid;
        gap: 8px;
      }
      .apply-form .choice-list-inline {
        grid-template-columns: repeat(2, max-content);
        gap: 12px 24px;
      }
      .apply-form .choice-list label,
      .apply-form .agreement {
        display: flex;
        align-items: flex-start;
        gap: 10px;
        font-size: 15px;
        font-weight: 500;
        letter-spacing: 0;
        line-height: 1.45;
      }
      .apply-form .agreement { font-weight: 400; }
      .apply-form .agreement-private {
        align-items: center;
        gap: 14px;
        font-size: 18px;
        font-weight: 600;
        line-height: 1.4;
      }
      .apply-form .agreement-private input[type="checkbox"] {
        width: 30px;
        height: 30px;
        min-width: 30px;
      }
      .apply-form .agreement a {
        color: inherit;
        text-decoration: underline;
        text-underline-offset: 2px;
      }
      .apply-form .office-details[hidden] { display: none; }
`;

export const JOIN_QUESTIONS_SCRIPT = `<script>
(function () {
  var form = document.querySelector("form.apply-form");
  if (!form) return;
  var details = form.querySelector("[data-office-details]");
  var input = details && details.querySelector("input");
  function sync() {
    var yes = form.querySelector('input[name="holds_office"][value="Yes"]');
    var on = !!(yes && yes.checked);
    if (details) details.hidden = !on;
    if (input) {
      input.required = on;
      if (!on) input.value = "";
    }
  }
  form.addEventListener("change", sync);
  sync();
})();
</script>`;

export const FOOTER_GUIDELINES_CSS = `
      .footer-meta { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 18px; }
      .footer-guidelines { color: inherit; text-decoration: underline; text-underline-offset: 3px; }
      .footer-guidelines:hover,
      .footer-guidelines:focus-visible { color: #d0a040; }
`;

const GUIDELINES_CSS = `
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
      .article-copy .prose a {
        text-decoration: underline;
        text-decoration-color: var(--gold);
        text-decoration-thickness: 2px;
        text-underline-offset: 3px;
      }
      .guidelines-cta { margin-top: 36px; }
      @media (min-width: 801px) {
        .article-copy > .eyebrow {
          letter-spacing: 2.4px;
          font-size: 12px;
        }
        .article-copy .prose p { font-size: 19px; }
        .article-copy .prose h2 { font-size: 32px; }
      }
      @media (max-width: 360px) {
        .article-copy h1 { font-size: 28px; }
        .article-copy .prose h2 { font-size: 24px; }
        .article-copy .prose p { font-size: 17px; }
      }
`;

export function guidelinesIntro(site) {
  return [
    `${site.name} is a free independent professional coalition. ${site.supportLine}`,
    "These guidelines are how we work together. Please read them before you apply.",
  ];
}

export function guidelinesSections() {
  return [
    {
      heading: "Keep member conversations private",
      paragraphs: [
        "Member discussions, member information, and materials we share with you are confidential. Do not share or post them publicly, including on social media or in Facebook groups, without the network's permission.",
      ],
    },
    {
      heading: "We do not do public drama",
      paragraphs: [
        "We will not comment publicly in Facebook groups, stir up drama, or make personal attacks, and we ask members not to do that in the network's name either. If you speak in public as a member of this group, stay respectful, and do not present your personal views as the network's position.",
      ],
    },
    {
      heading: "Respectful conduct",
      paragraphs: [
        "Treat other members, public officials, and the community with respect. Disagreement is fine. Personal attacks and grandstanding are not.",
      ],
    },
    {
      heading: "We speak with one voice",
      paragraphs: [
        "When the network takes a position, we speak with one voice and only through agreed channels. Do not issue public statements on the network's behalf on your own.",
      ],
    },
    {
      heading: "Membership is free, and it can end",
      paragraphs: [
        "Membership is free. It can be ended if these guidelines are not followed.",
        "If you have a question about these guidelines, use the contact form or reply to a network email.",
      ],
    },
  ];
}

export function renderGuidelinesBody(site) {
  const intro = guidelinesIntro(site).map((paragraph) => `<p>${escapeHtml(paragraph)}</p>`).join("\n            ");
  const sections = guidelinesSections().map((section) => {
    const paragraphs = section.paragraphs.map((paragraph) => `<p>${escapeHtml(paragraph)}</p>`).join("\n            ");
    return `<h2>${escapeHtml(section.heading)}</h2>\n            ${paragraphs}`;
  }).join("\n            ");
  return `${intro}
            ${sections}`;
}

export function guidelinesHasForbiddenCopy(text) {
  return /[\u2013\u2014]/.test(text) || /\bnon-?profit\b/i.test(text);
}

export function renderGuidelinesMain(site) {
  const copy = [site.name, site.supportLine, ...guidelinesIntro(site), ...guidelinesSections().flatMap((section) => [section.heading, ...section.paragraphs])].join("\n");
  if (guidelinesHasForbiddenCopy(copy)) throw new Error("guidelines copy is not allowed");
  return `<article class="container apply">
        <div class="apply-copy article-copy">
          <p class="eyebrow">Member Guidelines</p>
          <h1>Member Guidelines</h1>
          <div class="prose">
            ${renderGuidelinesBody(site)}
          </div>
          <p class="guidelines-cta"><a class="button" href="/join">${escapeHtml(site.joinButton || "Request membership")}</a></p>
        </div>
      </article>`;
}

function count(haystack, needle) {
  return haystack.split(needle).length - 1;
}

export function renderMemberGuidelinesPage(joinHtml, site) {
  const canonical = `${site.origin}/member-guidelines`;
  const title = `Member Guidelines · ${site.name}`;
  const description = `How members of ${site.name} work together, including confidentiality, conduct, and how the network speaks.`;
  let page = String(joinHtml ?? "");
  if (count(page, site.joinTitle) !== 3) throw new Error("join title shell changed");
  if (count(page, site.joinDescription) !== 3) throw new Error("join description shell changed");
  if (count(page, `${site.origin}/join`) !== 2) throw new Error("join canonical shell changed");
  if (count(page, 'href="#apply"') !== 1) throw new Error("join skip link changed");
  if (count(page, '<main id="apply">') !== 1) throw new Error("join main changed");
  if (count(page, "</style>") !== 1) throw new Error("join style shell changed");
  if (guidelinesHasForbiddenCopy(title) || guidelinesHasForbiddenCopy(description)) {
    throw new Error("guidelines copy is not allowed");
  }

  const main = `<main id="member-guidelines">
      ${renderGuidelinesMain(site)}
    </main>`;

  page = page.split(site.joinTitle).join(escapeHtml(title));
  page = page.split(site.joinDescription).join(escapeHtml(description));
  page = page.split(`${site.origin}/join`).join(canonical);
  page = page.replace(/<main id="apply">[\s\S]*?<\/main>/, main);
  page = page.replace('href="#apply"', 'href="#member-guidelines"');
  page = page.replace("</style>", `${GUIDELINES_CSS}    </style>`);
  return page;
}

export function applyJoinQuestions(html) {
  let page = String(html ?? "");
  if (page.includes('name="involvement_why"')) return page;
  const button = '<button class="button" type="submit">Submit application</button>';
  if (!page.includes(button)) throw new Error("join submit button missing");
  page = page.replace(button, `${JOIN_QUESTIONS_HTML}\n          ${button}`);
  if (count(page, "</style>") !== 1) throw new Error("join style shell changed");
  page = page.replace("</style>", `${JOIN_QUESTIONS_CSS}    </style>`);
  if (!page.includes("</body>")) throw new Error("join body missing");
  page = page.replace("</body>", `${JOIN_QUESTIONS_SCRIPT}</body>`);
  return page;
}

export function withGuidelinesFooter(html, site) {
  const page = String(html ?? "");
  const marker = `<span>${site.credit}</span>`;
  if (!page.includes(marker)) return page;
  if (page.includes('class="footer-guidelines"')) return page;
  const linked = page.replaceAll(
    marker,
    `<span class="footer-meta"><span>${site.credit}</span> <a class="footer-guidelines" href="/member-guidelines">Member Guidelines</a></span>`,
  );
  if (count(page, "</style>") !== 1) return linked;
  return linked.replace("</style>", `${FOOTER_GUIDELINES_CSS}    </style>`);
}

export function sampleJoinAnswers(overrides = {}) {
  return {
    involvement_why: "I want to help local owners stay informed.",
    group_focus: "County decisions that affect our businesses.",
    hear_about: "A colleague invited me.",
    holds_office: "No",
    office_details: "",
    help_ways: "Just stay informed",
    private_group_understood: "Yes",
    guidelines_agreed: "Yes",
    guidelines_agreed_at: "2026-11-29T17:00:00.000Z",
    ...overrides,
  };
}

export function sampleJoinFormFields(overrides = {}) {
  const answers = sampleJoinAnswers(overrides);
  delete answers.guidelines_agreed_at;
  if (answers.holds_office !== "Yes") delete answers.office_details;
  return answers;
}
