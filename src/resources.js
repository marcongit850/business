import resourcesData from "./resources-data.json" with { type: "json" };

export const RESOURCES = resourcesData;
export const RESOURCES_URL = "https://waltonleaders.org/resources.json";

const FORBIDDEN = /[\u2013\u2014]|Gulf of Mexico|howtheyspendmytaxes/i;

export function resourcesJson() {
  return JSON.stringify(RESOURCES);
}

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function telHref(phone) {
  const digits = String(phone ?? "").replace(/\D/g, "");
  if (digits.length === 10) return `tel:+1${digits}`;
  if (digits.length === 11 && digits.startsWith("1")) return `tel:+${digits}`;
  return "";
}

function linkList(links) {
  return `<ul class="resource-links">
    ${links.map((link) => `<li>
      <a class="resource-link" href="${escapeHtml(link.url)}">
        <strong>${escapeHtml(link.label)}</strong>
        ${link.detail ? `<span>${escapeHtml(link.detail)}</span>` : ""}
      </a>
    </li>`).join("\n    ")}
  </ul>`;
}

function sourceLine(sources) {
  if (!sources?.length) return "";
  const bits = sources.map((source) => `<a href="${escapeHtml(source.url)}">${escapeHtml(source.label)}</a>`);
  return `<p class="resource-source">Source: ${bits.join("; ")}</p>`;
}

function personCard(person) {
  const role = [person.district, person.role].filter(Boolean).join(", ");
  const phone = person.phone
    ? `<p><a href="${escapeHtml(telHref(person.phone))}">${escapeHtml(person.phone)}</a></p>`
    : "";
  const email = person.email
    ? `<p><a href="mailto:${escapeHtml(person.email)}">${escapeHtml(person.email)}</a></p>`
    : "";
  const office = person.office ? `<p>${escapeHtml(person.office)}</p>` : "";
  const seat = person.role && !person.district ? `<p>${escapeHtml(person.role)}</p>` : "";
  const term = person.term ? `<p>Term: ${escapeHtml(person.term)}</p>` : "";
  return `<article class="person-card">
    <h3>${escapeHtml(person.name)}</h3>
    ${role && person.district ? `<p class="person-role">${escapeHtml(role)}</p>` : ""}
    ${seat}
    ${office}
    ${phone}
    ${email}
    ${term}
  </article>`;
}

function memberList(members) {
  if (!members?.length) return "";
  return `<div class="person-grid">${members.map(personCard).join("\n")}</div>`;
}

function meetingTypes(types) {
  return types.map((type) => `<article class="meeting-type">
    <h3>${escapeHtml(type.name)}</h3>
    <p>${escapeHtml(type.summary)}</p>
    <p class="resource-source"><a href="${escapeHtml(type.sourceUrl)}">${escapeHtml(type.sourceLabel || "County source")}</a></p>
  </article>`).join("\n");
}

export function renderResourcesArticle(data = RESOURCES) {
  const meetings = data.meetings;
  const budget = data.budget;
  const commissioners = data.commissioners;
  const boards = data.boards;
  const later = data.comingLater;
  const district = commissioners.districtThree;

  const boardHtml = boards.items.map((board) => {
    const unnamed = board.unnamedSeats?.length
      ? `<p>The county lists these seats by role and does not publish a person's name for them: ${escapeHtml(board.unnamedSeats.join("; "))}.</p>`
      : "";
    const alternate = board.alternateRoster
      ? `<div class="roster-note">
          <h4>Second county list</h4>
          <p>${escapeHtml(board.alternateRoster.label)}</p>
          ${memberList(board.alternateRoster.members)}
        </div>`
      : "";
    return `<article class="board-block" id="${escapeHtml(board.name).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}">
      <h3>${escapeHtml(board.name)}</h3>
      ${board.nameNote ? `<p class="name-note">${escapeHtml(board.nameNote)}</p>` : ""}
      <p>${escapeHtml(board.summary)}</p>
      <h4>People the county lists</h4>
      ${board.members?.length ? memberList(board.members) : `<p>The county does not list current members by name.</p>`}
      ${unnamed}
      ${alternate}
      ${sourceLine(board.sources)}
    </article>`;
  }).join("\n");

  const laterHtml = later.items.map((item) => `<article class="later-card">
    <p class="eyebrow">Coming later</p>
    <h3>${escapeHtml(item.title)}</h3>
    <p>${escapeHtml(item.note)}</p>
  </article>`).join("\n");

  const html = `<style>
    #resources .resources-page { max-width: 72rem; }
    #resources .resources-page h1 {
      margin: 12px 0 16px;
      font-size: 44px;
      line-height: 1.08;
    }
    #resources .resources-lede,
    #resources .resources-page p {
      font-size: 19px;
      line-height: 1.55;
    }
    #resources .resources-page h2 {
      margin: 40px 0 12px;
      padding-top: 28px;
      border-top: 2px solid var(--gold, #d0a040);
      font-size: 34px;
      line-height: 1.15;
    }
    #resources .resources-page h3 {
      margin: 22px 0 8px;
      font-size: 26px;
      line-height: 1.2;
    }
    #resources .resources-page h4 {
      margin: 18px 0 8px;
      font-size: 20px;
    }
    #resources .jump-links {
      display: flex;
      flex-wrap: wrap;
      gap: 10px 18px;
      margin: 22px 0 8px;
      padding: 0;
      list-style: none;
    }
    #resources .jump-links a {
      font-size: 18px;
      font-weight: 700;
      text-decoration: underline;
      text-decoration-color: var(--gold, #d0a040);
      text-decoration-thickness: 2px;
      text-underline-offset: 3px;
    }
    #resources .resource-links {
      display: grid;
      gap: 14px;
      margin: 18px 0 8px;
      padding: 0;
      list-style: none;
    }
    #resources .resource-link {
      display: block;
      padding: 18px 20px;
      background: #fff;
      border: 1px solid #d9d8ce;
      border-top: 4px solid var(--gold, #d0a040);
      color: var(--navy, #001840);
      text-decoration: none;
    }
    #resources .resource-link:hover,
    #resources .resource-link:focus-visible {
      border-color: var(--navy, #001840);
    }
    #resources .resource-link strong {
      display: block;
      font-size: 20px;
      line-height: 1.3;
    }
    #resources .resource-link span {
      display: block;
      margin-top: 6px;
      font-size: 17px;
      line-height: 1.45;
    }
    #resources .person-grid {
      display: grid;
      gap: 14px;
      margin-top: 14px;
    }
    #resources .person-card,
    #resources .meeting-type,
    #resources .district-note,
    #resources .later-card,
    #resources .roster-note {
      padding: 18px 20px;
      background: #fff;
      border: 1px solid #d9d8ce;
    }
    #resources .person-card h3,
    #resources .later-card h3 { margin-top: 0; }
    #resources .person-card p,
    #resources .district-note p,
    #resources .meeting-type p,
    #resources .roster-note p { margin: 8px 0 0; }
    #resources .person-role { font-weight: 700; }
    #resources .person-card a,
    #resources .resource-source a {
      font-weight: 700;
      text-decoration: underline;
      text-decoration-color: var(--gold, #d0a040);
      text-decoration-thickness: 2px;
      text-underline-offset: 3px;
    }
    #resources .resource-source {
      margin-top: 12px;
      font-size: 16px;
      line-height: 1.45;
    }
    #resources .district-note,
    #resources .roster-note {
      margin-top: 16px;
      background: #fbf8f1;
    }
    #resources .name-note { font-weight: 700; }
    #resources .later-grid {
      display: grid;
      gap: 14px;
    }
    #resources .later-card {
      background: rgba(208, 160, 64, 0.14);
      border-top: 4px solid var(--gold, #d0a040);
    }
    #resources .later-card .eyebrow { margin-bottom: 8px; }
    @media (min-width: 800px) {
      #resources .resources-page h1 { font-size: 56px; }
      #resources .person-grid,
      #resources .later-grid { grid-template-columns: 1fr 1fr; }
      #resources .resource-links { grid-template-columns: 1fr 1fr; }
    }
    @media (max-width: 380px) {
      #resources .resources-page h1 { font-size: 34px; }
      #resources .resources-page h2 { font-size: 28px; }
    }
  </style>
  <article class="container apply">
    <div class="apply-copy resources-page">
      <p class="eyebrow">Public county information</p>
      <h1>Resources</h1>
      <p class="resources-lede">${escapeHtml(data.intro)}</p>
      <p>${escapeHtml(data.checkedLine)}</p>
      <ul class="jump-links">
        <li><a href="#meetings">Meetings and agendas</a></li>
        <li><a href="#budget">County budget</a></li>
        <li><a href="#commissioners">Commissioners</a></li>
        <li><a href="#boards">Boards and committees</a></li>
        <li><a href="#coming-later">Coming later</a></li>
      </ul>

      <section id="meetings">
        <h2>${escapeHtml(meetings.heading)}</h2>
        <p>${escapeHtml(meetings.intro)}</p>
        ${linkList(meetings.links)}
        <h3>Meeting types the county names</h3>
        ${meetingTypes(meetings.types)}
        <h3>Other public meeting types on the county list</h3>
        ${meetingTypes(meetings.otherTypes)}
      </section>

      <section id="budget">
        <h2>${escapeHtml(budget.heading)}</h2>
        <p>${escapeHtml(budget.summary)}</p>
        ${linkList([{ label: budget.label, url: budget.url, detail: "Official Walton County budget publications." }])}
      </section>

      <section id="commissioners">
        <h2>${escapeHtml(commissioners.heading)}</h2>
        <p>${escapeHtml(commissioners.intro)}</p>
        <div class="person-grid">
          ${commissioners.people.map(personCard).join("\n")}
        </div>
        <div class="district-note">
          <h3>${escapeHtml(district.heading)}</h3>
          <p>${escapeHtml(district.office)}</p>
          <p><a href="${escapeHtml(telHref(district.phone))}">${escapeHtml(district.phone)}</a></p>
          ${district.paragraphs.map((paragraph) => `<p>${escapeHtml(paragraph)}</p>`).join("\n")}
          ${sourceLine(district.sources)}
        </div>
        ${sourceLine(commissioners.sources)}
      </section>

      <section id="boards">
        <h2>${escapeHtml(boards.heading)}</h2>
        <p>${escapeHtml(boards.intro)}</p>
        ${boardHtml}
      </section>

      <section id="coming-later">
        <h2>${escapeHtml(later.heading)}</h2>
        <p>${escapeHtml(later.intro)}</p>
        <div class="later-grid">${laterHtml}</div>
      </section>
    </div>
  </article>`;

  if (FORBIDDEN.test(html)) throw new Error("resources copy is not allowed");
  return html;
}

function count(haystack, needle) {
  return haystack.split(needle).length - 1;
}

export function renderResourcesPage(joinHtml, site, data = RESOURCES) {
  const title = `Resources · ${site.name}`;
  const description = "Official Walton County meeting, budget, commissioner, and board contacts, in one public list.";
  let page = String(joinHtml ?? "");
  if (count(page, site.joinTitle) !== 3) throw new Error("join title shell changed");
  if (count(page, site.joinDescription) !== 3) throw new Error("join description shell changed");
  if (count(page, `${site.origin}/join`) !== 2) throw new Error("join canonical shell changed");
  if (count(page, 'href="#apply"') !== 1) throw new Error("join skip link changed");
  if (count(page, '<main id="apply">') !== 1) throw new Error("join main changed");
  if (FORBIDDEN.test(title) || FORBIDDEN.test(description)) throw new Error("resources copy is not allowed");

  const main = `<main id="resources">
      ${renderResourcesArticle(data)}
    </main>`;
  page = page.split(site.joinTitle).join(escapeHtml(title));
  page = page.split(site.joinDescription).join(escapeHtml(description));
  page = page.split(`${site.origin}/join`).join(`${site.origin}/resources`);
  page = page.replace(/<main id="apply">[\s\S]*?<\/main>/, main);
  page = page.replace('href="#apply"', 'href="#resources"');
  return page;
}

export function withResourcesNav(html) {
  const page = String(html ?? "");
  if (page.includes('href="/resources"')) return page;
  return page.replace(
    /(<a href="(?:\/)?#issues">Issues<\/a>)/g,
    '$1\n            <a href="/resources">Resources</a>',
  );
}

// Business publishes src/resources-data.json at RESOURCES_URL.
// Builders and Tourism fetch that URL. This bundled copy is used only when the live file is unavailable.
export async function loadSharedResources(fetchImpl = fetch) {
  const cacheKey = new Request(RESOURCES_URL);
  try {
    if (typeof caches !== "undefined" && caches.default) {
      const hit = await caches.default.match(cacheKey);
      if (hit) {
        const cached = await hit.json();
        if (cached?.kind === "walton-county-resources" && Array.isArray(cached.commissioners?.people)) return cached;
      }
    }
  } catch {
    // A missing cache should not block the page.
  }
  try {
    const response = await fetchImpl(RESOURCES_URL, {
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(4000),
    });
    if (!response.ok) return RESOURCES;
    const data = await response.json();
    if (!data || data.kind !== "walton-county-resources" || !Array.isArray(data.commissioners?.people)) {
      return RESOURCES;
    }
    try {
      if (typeof caches !== "undefined" && caches.default) {
        await caches.default.put(cacheKey, new Response(JSON.stringify(data), {
          headers: { "Content-Type": "application/json", "Cache-Control": "public, max-age=3600" },
        }));
      }
    } catch {
      // Caching is optional.
    }
    return data;
  } catch {
    return RESOURCES;
  }
}
