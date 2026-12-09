#!/usr/bin/env node

/**
 * Static Build Script for Friends of the Commons
 * Reads structured CMS content from data/ and compiles it into static HTML.
 * Synchronises:
 *  - data/pages/home.json     -> index.html
 *  - data/pages/campaign.json -> campaign.html
 *  - data/pages/about.json    -> about.html
 *  - data/pages/support.json  -> support-us.html
 *  - data/pages/contact.json  -> contact.html
 *  - data/news/*.json         -> news.html + news/*.html
 *  - data/events/*.json       -> events.html
 *  - data/site-config.json    -> site-wide notice banner & membership tiers
 */

const fs = require('fs');
const path = require('path');
const { minifyAll } = require('./minify');

const rootDir = path.resolve(__dirname, '..');

// -------------------------------------------------------------
// 1. HOMEPAGE COMPILER (index.html)
// -------------------------------------------------------------
function buildHomePage() {
  const dataPath = path.join(rootDir, 'data/pages/home.json');
  const targetPath = path.join(rootDir, 'index.html');

  if (!fs.existsSync(dataPath) || !fs.existsSync(targetPath)) {
    console.warn('[Build] Notice: Skipping home page (missing file).');
    return;
  }

  const data = JSON.parse(fs.readFileSync(dataPath, 'utf8'));
  let html = fs.readFileSync(targetPath, 'utf8');

  // 1. Announcement Banner
  if (data.announcement) {
    const ann = data.announcement;
    const annPattern = /<!-- Urgent Top Announcement Bar -->[\s\S]*?<\/aside>/;
    if (annPattern.test(html)) {
      if (ann.show === false) {
        html = html.replace(annPattern, '<!-- Urgent Top Announcement Bar -->\n  <aside class="urgent-notice-bar" role="region" aria-label="Campaign Notice" style="display: none;">\n  </aside>');
      } else {
        const tag = ann.tag || 'COMMONS SALE NOTICE';
        const text = ann.text || '';
        const link = ann.link || 'campaign.html#pledge';
        const linkText = ann.link_text || 'Read bid details &amp; pledge support &rarr;';
        
        const newAnn = `<!-- Urgent Top Announcement Bar -->
  <aside class="urgent-notice-bar" role="region" aria-label="Campaign Notice">
    <div class="urgent-notice-content">
      <span class="urgent-tag">${tag}</span>
      <span class="urgent-text">${text}</span>
      <a href="${link}" class="urgent-link">${linkText}</a>
    </div>
  </aside>`;
        html = html.replace(annPattern, newAnn);
      }
    }
  }

  // 2. Hero Section
  if (data.hero) {
    const hero = data.hero;
    const heroSectionPattern = /<!-- 1\. Place & Charity First -->[\s\S]*?<section class="hero-nt hero-with-bg"[\s\S]*?<\/section>/;
    if (heroSectionPattern.test(html)) {
      const heroImg = hero.image || 'assets/images/explore.webp';
      const kicker = hero.kicker || 'Tunbridge Wells &amp; Rusthall Commons';
      const headline = hero.headline || 'Protecting our historic commons for everyone, forever.';
      const primaryCtaText = hero.primary_cta_text || 'Pledge to Buy the Commons &rarr;';
      const primaryCtaUrl = hero.primary_cta_url || 'campaign.html#pledge';
      const secondaryCtaText = hero.secondary_cta_text || 'Plan Your Visit';
      const secondaryCtaUrl = hero.secondary_cta_url || '#visit';

      const newHero = `<!-- 1. Place & Charity First -->
    <section class="hero-nt hero-with-bg" id="overview" aria-labelledby="hero-title">
      <img class="hero-bg-img" src="${heroImg}"
        alt="Two walkers and a dog crossing open grassland in front of the ancient sandstone outcrops of Tunbridge Wells Common"
        width="1024" height="433" fetchpriority="high" decoding="async">
      <div class="container hero-grid">
        <div class="hero-text-col">
          <span class="hero-kicker">${kicker}</span>
          <h1 class="hero-title" id="hero-title">${headline}</h1>
          <div class="hero-actions">
            <a href="${primaryCtaUrl}" class="btn btn-terracotta btn-lg">${primaryCtaText}</a>
            <a href="${secondaryCtaUrl}" class="btn btn-secondary btn-lg">${secondaryCtaText}</a>
          </div>
        </div>
      </div>
    </section>`;
      html = html.replace(heroSectionPattern, newHero);
    }
  }

  // 3. Mission & Purpose Section
  if (data.mission_purpose) {
    const mp = data.mission_purpose;
    const mpSectionPattern = /<!-- Mission & Purpose -->[\s\S]*?<\/section>/;
    if (mpSectionPattern.test(html)) {
      const missionHeading = mp.mission_heading || 'Our Mission';
      const missionText = mp.mission_text || 'Working with the community to preserve, enhance and enjoy the Commons.';
      const purposeHeading = mp.purpose_heading || 'Our Purpose';
      const purposeText = mp.purpose_text || 'To protect the Commons, celebrate their place in our community, and safeguard their future.';

      const newMp = `<!-- Mission & Purpose -->
    <section class="band band--parchment" aria-label="Mission and purpose">
      <div class="container">
        <div class="mission-editorial reveal-fade-up">
          <div class="mission-statement">
            <h2 class="band-kicker">${missionHeading}</h2>
            <p class="mission-statement-text">
              ${missionText}
            </p>
          </div>
          <div class="mission-statement">
            <h2 class="band-kicker">${purposeHeading}</h2>
            <p class="mission-statement-text">
              ${purposeText}
            </p>
          </div>
        </div>
      </div>
    </section>`;
      html = html.replace(mpSectionPattern, newMp);
    }
  }

  // 3b. Roles Comparison (Conservators vs Friends)
  if (data.roles_compare) {
    const rc = data.roles_compare;
    const cons = rc.conservators || {};
    const fr = rc.friends || {};
    const rolesPattern = /<!-- Conservators vs Friends -->[\s\S]*?<\/section>/;
    if (rolesPattern.test(html)) {
      const kicker = rc.kicker || 'Understanding Our Roles';
      const title = (rc.title || 'The Commons Conservators and The Friends: What&rsquo;s the difference?').replace(/’|'/g, '&rsquo;');
      const lede = rc.lede || 'Two separate organisations working together for the Commons.';

      const consTag = cons.tag || 'Since 1890';
      const consTitle = cons.title || 'The Commons Conservators';
      const consLogo = (cons.logo || '/assets/images/conservators-badge.webp').replace(/^\//, '');
      const consText = cons.text || '';
      const consLinkText = (cons.link_text || 'Visit twcommons.org &rarr;').replace(/→|&rarr;/g, '&rarr;');
      const consLinkUrl = cons.link_url || 'https://twcommons.org/';

      const frTag = fr.tag || 'Independent Charity (No. 1013975)';
      const frTitle = fr.title || 'Friends of the Commons';
      const frLogo = (fr.logo || '/assets/images/logo-alpha.webp').replace(/^\//, '');
      const frText = fr.text || '';
      const frLinkText = (fr.link_text || 'Read about our history &rarr;').replace(/→|&rarr;/g, '&rarr;');
      const frLinkUrl = fr.link_url || 'about.html';

      const newRoles = `<!-- Conservators vs Friends -->
    <section class="band band--parchment" aria-labelledby="roles-heading">
      <div class="container">
        <header class="band-header reveal-fade-up">
          <span class="band-kicker band-kicker--pill">${kicker}</span>
          <h2 class="band-title" id="roles-heading">
            ${title}
          </h2>
          <p class="band-lede">${lede}</p>
        </header>
        <div class="roles-compare reveal-stagger">
          <article class="role">
            <span class="role-tag">${consTag}</span>
            <div class="role-header-row">
              <a href="${consLinkUrl}" target="_blank" rel="noopener" class="role-logo-link"
                aria-label="Visit the Commons Conservators website at twcommons.org">
                <img src="${consLogo}" alt="${consTitle} Logo" class="role-logo"
                  width="52" height="52" loading="lazy" decoding="async">
              </a>
              <h3 class="role-title">${consTitle}</h3>
            </div>
            <p class="role-text">
              ${consText}
            </p>
            <a href="${consLinkUrl}" target="_blank" rel="noopener" class="text-link">${consLinkText}</a>
          </article>
          <article class="role role--friends">
            <span class="role-tag">${frTag}</span>
            <div class="role-header-row">
              <img src="${frLogo}" alt="${frTitle} Logo" class="role-logo" width="52"
                height="52" loading="lazy" decoding="async">
              <h3 class="role-title">${frTitle}</h3>
            </div>
            <p class="role-text">
              ${frText}
            </p>
            <a href="${frLinkUrl}" class="text-link">${frLinkText}</a>
          </article>
        </div>
      </div>
    </section>`;
      html = html.replace(rolesPattern, newRoles);
    }
  }

  // 4. Visiting Section
  if (data.visiting && Array.isArray(data.visiting.items)) {
    const v = data.visiting;
    const visitPattern = /<!-- Visit -->[\s\S]*?<section class="band band--sage" id="visit"[\s\S]*?(?=\s*<details class="nt-accordion-item visit-accordion" id="explore-rocks">)/;
    if (visitPattern.test(html)) {
      const itemsMarkup = v.items.map(it => `          <article class="visit-item">
            <h3 class="visit-item-title">${it.title}</h3>
            <p>${it.description}</p>
          </article>`).join('\n');

      const newVisit = `<!-- Visit -->
    <section class="band band--sage" id="visit" aria-labelledby="visit-heading">
      <div class="container">
        <header class="band-header reveal-fade-up">
          <span class="band-kicker">${v.kicker || 'Plan your visit'}</span>
          <h2 class="band-title" id="visit-heading">${v.heading || 'Visiting the Commons'}</h2>
        </header>

        <div class="visit-strip reveal-stagger">
${itemsMarkup}
        </div>

        <div class="action-row">
          <a href="${v.secondary_btn_url || 'explore.html#interactive-map'}" class="btn btn-secondary">${v.secondary_btn_text || 'Open Map Viewer'}</a>
        </div>`;
      html = html.replace(visitPattern, newVisit);
    }
  }

  // 5. Campaign Story Chapter
  if (data.campaign_story) {
    const cs = data.campaign_story;
    const csPattern = /<section class="band band--parchment campaign-story" id="philosophy"[\s\S]*?(?=\s*(?:<section class="container accordion-wrapper" aria-label="Campaign details">|<!-- 4\. Support chapter -->))/;
    if (csPattern.test(html)) {
      const newCs = `<section class="band band--parchment campaign-story" id="philosophy" aria-labelledby="campaign-heading">
      <div class="container">
        <header class="campaign-story-head reveal-fade-up">
          <span class="band-kicker">${cs.kicker || 'The Campaign'}</span>
          <h2 class="campaign-story-title" id="campaign-heading">${cs.title}</h2>
        </header>

        <div class="campaign-story-body reveal-fade-up">
          <div class="campaign-story-text">
            <p class="campaign-story-lede">
              <strong>The freehold of Tunbridge Wells and Rusthall Commons is currently on the open market.</strong>
              For over a century, the 1890 Tunbridge Wells Improvement Act has guaranteed public access, but ownership
              still matters. A private freeholder may have different priorities from those of the local community,
              particularly around access, land use, maintenance and the commercial use of the estate.
            </p>
            <p>
              Our philosophy is simple: this landscape belongs to everyone. We want people from near and far to walk
              beneath the towering Wellington Rocks, spot rare heathland wildlife, and feel the freedom that only
              ancient common land provides.
            </p>
            <p>
              <strong>Why community ownership matters:</strong> Community ownership would give the Friends a long-term
              opportunity to keep the freehold in charitable ownership, with decisions guided by the protection and
              enjoyment of the Commons rather than commercial interests.
            </p>
            <p>
              As a charity, the Friends are accountable to our members, trustees and the Charity Commission, with the
              protection, enhancement and public enjoyment of the Commons at the heart of our work. Over 3,000 residents
              and supporters have already pledged their backing.
            </p>
          </div>
          <blockquote class="pull-quote">
            <p>${cs.quote || 'This landscape belongs to everyone.'}</p>
            <footer class="pull-quote-credit">${cs.quote_credit || 'Over 3,000 residents and supporters have pledged their backing'}</footer>
          </blockquote>
        </div>

        <div class="cta-bar reveal-fade-up">
          <p class="cta-bar-text">${cs.cta_note || 'Reported by The Guardian, BBC News and The Telegraph.'}</p>
          <div class="action-row action-row--tight">
            <a href="${cs.primary_cta_url || 'campaign.html#pledge'}" class="btn btn-terracotta btn-lg">${cs.primary_cta_text || 'Make a Pledge'}</a>
            <a href="${cs.secondary_cta_url || 'campaign.html'}" class="btn btn-ghost-light btn-lg">${cs.secondary_cta_text || 'Read More &rarr;'}</a>
          </div>
        </div>
      </div>
    </section>`;
      html = html.replace(csPattern, newCs);
    }
  }

  // 6. Support Chapter
  if (data.support_chapter) {
    const sc = data.support_chapter;
    const scPattern = /<!-- 4\. Support chapter -->[\s\S]*?<section class="band band--forest support-chapter" id="pledge-section"[\s\S]*?(?=\s*<\/main>)/;
    if (scPattern.test(html)) {
      const newSc = `<!-- 4. Support chapter -->
    <section class="band band--forest support-chapter" id="pledge-section" aria-labelledby="support-heading">
      <div class="container">
        <header class="support-head reveal-fade-up">
          <span class="band-kicker">${sc.kicker || 'Support Our Work'}</span>
          <h2 class="band-title" id="support-heading">${sc.title}</h2>
          <p class="band-lede">
            ${sc.lede}
          </p>
        </header>
        <div class="action-row reveal-fade-up">
          <a href="${sc.primary_cta_url || 'support-us.html'}" class="btn btn-terracotta btn-lg">${sc.primary_cta_text || 'Ways to Support Us &rarr;'}</a>
          <a href="${sc.secondary_cta_url || 'campaign.html#pledge'}" class="btn btn-light btn-lg">${sc.secondary_cta_text || 'Make a Pledge &rarr;'}</a>
        </div>
      </div>
    </section>`;
      html = html.replace(scPattern, newSc);
    }
  }

  fs.writeFileSync(targetPath, html, 'utf8');
  console.log('[Build] Successfully compiled data/pages/home.json into index.html');
}

// -------------------------------------------------------------
// 2. CAMPAIGN PAGE COMPILER (campaign.html)
// -------------------------------------------------------------
function buildCampaignPage() {
  const dataPath = path.join(rootDir, 'data/pages/campaign.json');
  const targetPath = path.join(rootDir, 'campaign.html');

  if (!fs.existsSync(dataPath) || !fs.existsSync(targetPath)) {
    console.warn('[Build] Notice: Skipping campaign page (missing file).');
    return;
  }

  const data = JSON.parse(fs.readFileSync(dataPath, 'utf8'));
  let html = fs.readFileSync(targetPath, 'utf8');

  // 1. Masthead
  const kicker = data.masthead_kicker || (data.masthead && data.masthead.kicker) || 'Community Land Purchase';
  const title = data.masthead_title || (data.masthead && data.masthead.title) || 'Securing the Freehold for Everyone, Forever';
  const lead = data.masthead_lead || (data.masthead && data.masthead.lead) || '';

  const mastheadPattern = /<section class="subpage-masthead">[\s\S]*?<\/section>/;
  if (mastheadPattern.test(html)) {
    const newMasthead = `<section class="subpage-masthead">
      <div class="subpage-masthead-inner">
        <span class="masthead-kicker">${kicker}</span>
        <h1 class="masthead-title">${title}</h1>
        <p class="masthead-lead">${lead}</p>
      </div>
    </section>`;
    html = html.replace(mastheadPattern, newMasthead);
  }

  // 2. Video Spotlight
  if (data.video_spotlight) {
    const v = data.video_spotlight;
    const headline = v.headline || v.title || 'Watch the Community Movement in Action';
    const description = v.description || v.text || '';
    const videoUrl = v.video_url || 'https://www.facebook.com/plugins/video.php?height=314&href=https%3A%2F%2Fwww.facebook.com%2Freel%2F1489325402778662%2F&show_text=false&width=560&t=0';
    const fbUrl = v.fb_url || 'https://www.facebook.com/reel/1489325402778662/';

    const videoPattern = /<!-- Featured Campaign Video Spotlight -->[\s\S]*?<div class="campaign-video-spotlight reveal-fade-up"[\s\S]*?(?=\s*<div class="editorial-callout reveal-fade-up" style="margin-bottom: 3rem;">)/;
    if (videoPattern.test(html)) {
      const newVideo = `<!-- Featured Campaign Video Spotlight -->
        <div class="campaign-video-spotlight reveal-fade-up" style="margin-bottom: 2.5rem;">
          <div class="sharp-card"
            style="background: #ffffff; border: 1px solid var(--nt-border); overflow: hidden; box-shadow: var(--shadow-sm);">
            <div class="campaign-video-grid">
              <div class="video-responsive-wrap">
                <iframe
                  src="${videoUrl}"
                  width="560" height="314" style="border:none;overflow:hidden" scrolling="no" frameborder="0"
                  allowfullscreen="true"
                  allow="autoplay; clipboard-write; encrypted-media; picture-in-picture; web-share"
                  allowFullScreen="true" title="Friends of the Commons Community Video" loading="lazy">
                </iframe>
              </div>
              <div class="campaign-video-text">
                <h2
                  style="font-family: var(--font-serif); font-size: 1.6rem; color: var(--nt-green-deep); line-height: 1.25; margin-bottom: 0.75rem;">
                  ${headline}
                </h2>
                <p style="font-size: 0.95rem; line-height: 1.6; color: var(--nt-charcoal); margin-bottom: 1.5rem;">
                  ${description}
                </p>
                <div style="display: flex; gap: 0.75rem; flex-wrap: wrap; align-items: center;">
                  <a href="#pledge" class="btn btn-terracotta btn-sm">Make a Pledge &rarr;</a>
                  <a href="${fbUrl}" target="_blank" rel="noopener"
                    class="btn btn-secondary btn-sm" style="font-size: 0.85rem;">
                    Watch on Facebook ↗
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>`;
      html = html.replace(videoPattern, newVideo);
    }
  }

  // 3. Safeguards Editorial Callout
  if (data.safeguards) {
    const s = data.safeguards;
    const tag = s.tag || 'Community Safeguards';
    const heading = s.heading || 'Why community ownership matters';
    const lead = s.lead || s.left_col || '';
    const risksHeading = s.risks_heading || 'The Risks of Private Equity Acquisition';
    const risks = s.risks || [];
    const risksHtml = risks.map(r => `                <li><strong>${r.title}:</strong> ${r.description}</li>`).join('\n');
    const solution = (s.solution || s.right_col || '').replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');

    const v = s.video || {};
    const videoSrc = v.src || 'assets/videos/mike-martin.mp4';
    const videoPoster = v.poster || 'assets/images/mike-martin-poster.webp';
    const videoKicker = v.kicker || '';
    const videoTitle = v.title || 'Video Message from Mike Martin MP';
    const videoNote = v.note || 'Tunbridge Wells Borough Council (TWBC) and our local MP support the community purchase bid.';

    const isDirectVideo = videoSrc.endsWith('.mp4') || videoSrc.endsWith('.webm');
    const mediaEmbed = isDirectVideo
      ? `<video controls autoplay playsinline preload="auto" style="position: absolute; top:0; left:0; width:100%; height:100%; object-fit: cover; border-radius: 8px;">
                      <source src="${videoSrc}" type="video/mp4">
                      Your browser does not support the video tag.
                    </video>`
      : `<iframe src="${videoSrc}" allow="autoplay; fullscreen"
                      allowfullscreen loading="lazy" sandbox="allow-scripts allow-same-origin allow-presentation"
                      title="${videoTitle}" style="position: absolute; top:0; left:0; width:100%; height:100%; border:0;"></iframe>`;

    const safeguardsPattern = /<div class="editorial-callout reveal-fade-up" style="margin-bottom: 3rem;">[\s\S]*?(?=\s*<!-- Community March Photo Showcase -->)/;
    if (safeguardsPattern.test(html)) {
      const kickerMarkup = videoKicker ? `<span class="portrait-video-kicker">${videoKicker}</span>\n                  ` : '';
      const newSafeguards = `<div class="editorial-callout reveal-fade-up" style="margin-bottom: 3rem;">
          <div class="community-ownership-grid">
            <div class="community-ownership-narrative">
              <span class="editorial-tag">${tag}</span>
              <h2 class="editorial-heading">${heading}</h2>

              <p class="ownership-lead">
                ${lead}
              </p>

              <h3 class="ownership-subheading">${risksHeading}</h3>
              <ul class="ownership-risks-list">
${risksHtml}
              </ul>

              <div class="community-solution-box">
                <p>
                  <strong>The Community Solution:</strong> ${solution}
                </p>
              </div>
            </div>

            <div class="community-ownership-media">
              <aside class="portrait-video-card video-card" aria-label="Video message from Mike Martin MP">
                <div class="portrait-video-frame video-wrapper" id="mike-martin-video-frame" style="position: relative; background: url('${videoPoster}') center/cover no-repeat; display: flex; align-items: center; justify-content: center; cursor: pointer;">
                  <button type="button" class="video-facade-btn" aria-label="Play video message from Mike Martin MP" style="background: rgba(19, 57, 38, 0.2); border: none; cursor: pointer; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 0.75rem; color: #ffffff; padding: 1rem; text-align: center; width: 100%; height: 100%;">
                    <span style="width: 64px; height: 64px; border-radius: 50%; background: var(--nt-terracotta, #a8422b); display: inline-flex; align-items: center; justify-content: center; box-shadow: 0 4px 14px rgba(0,0,0,0.4);">
                      <svg width="28" height="28" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><polygon points="5 3 19 12 5 21 5 3"/></svg>
                    </span>
                    <span style="font-size: 0.95rem; font-weight: 600; text-shadow: 0 1px 3px rgba(0,0,0,0.8);">Play Video Message</span>
                  </button>
                  <template id="mike-martin-iframe-tmpl">
                    ${mediaEmbed}
                  </template>
                </div>
                <div class="portrait-video-caption">
                  ${kickerMarkup}<h3 class="portrait-video-title">${videoTitle}</h3>
                  <p class="portrait-video-note">${videoNote}</p>
                </div>
              </aside>
            </div>
          </div>
        </div>`;
      html = html.replace(safeguardsPattern, newSafeguards);
    }
  }

  // 4. Showcase Intro Header
  if (data.march_showcase) {
    const sc = data.march_showcase;
    const showcasePattern = /<!-- Community March Photo Showcase -->[\s\S]*?<div class="section-intro-header reveal-fade-up" id="community-voices">[\s\S]*?(?=\s*<div class="march-gallery-grid reveal-stagger">)/;
    if (showcasePattern.test(html)) {
      const newShowcase = `<!-- Community March Photo Showcase -->
        <div class="section-intro-header reveal-fade-up" id="community-voices">
          <span class="section-kicker">${sc.kicker || 'Town-Wide Solidarity'}</span>
          <h2 class="section-title">${sc.title || 'March for the Commons: 21 March 2026'}</h2>
          <p style="color: var(--nt-muted); margin-top: 0.5rem; font-size: 1rem;">
            ${sc.lead || ''}
          </p>
        </div>`;
      html = html.replace(showcasePattern, newShowcase);
    }
  }

  // 5. Pledge Counts Box
  if (data.pledge_counts) {
    const pc = data.pledge_counts;
    const pledgePattern = /<div class="pledge-counts-card"[\s\S]*?(?=\s*<\/div>\s*<!-- Live Tally Form Embed)/;
    if (pledgePattern.test(html)) {
      const points = pc.bullet_points || pc.points || [];
      const pointsList = points.map(pt => `<li>${pt}</li>`).join('\n                ');
      const email = pc.email_address || pc.contact_email || 'johnspbarber@gmail.com';
      const emailLead = pc.email_lead || pc.contact_note || 'Prefer to pledge by email? Contact';

      const newPledge = `<div class="pledge-counts-card"
              style="margin-top: 1.25rem; padding: 1.25rem 1.5rem; background: var(--nt-sand-bg); border: 1px solid var(--nt-border); border-left: 4px solid var(--nt-green-deep); border-radius: 6px;">
              <h3
                style="font-family: var(--font-serif); font-size: 1.25rem; color: var(--nt-green-deep); margin-bottom: 0.4rem;">
                ${pc.box_title || 'Why Every Pledge Counts'}</h3>
              <p style="color: var(--nt-charcoal); font-size: 0.95rem; line-height: 1.55; margin-bottom: 0.85rem;">
                ${pc.box_lead || pc.box_description || ''}
              </p>
              <ul class="clean-list"
                style="font-size: 0.92rem; color: var(--nt-charcoal); margin: 0 0 0.85rem 0; padding-left: 1.2rem; display: flex; flex-direction: column; gap: 0.35rem;">
                ${pointsList}
              </ul>
              <div
                style="font-size: 0.88rem; color: var(--nt-muted); border-top: 1px solid var(--nt-border-subtle); padding-top: 0.65rem;">
                ${emailLead} <a href="mailto:${email}"
                  style="color: var(--nt-green-deep); font-weight: 600; text-decoration: underline;">${email}</a>
              </div>
            </div>`;
      html = html.replace(pledgePattern, newPledge);
    }
  }

  fs.writeFileSync(targetPath, html, 'utf8');
  console.log('[Build] Successfully compiled data/pages/campaign.json into campaign.html');
}

// -------------------------------------------------------------
// 3. ABOUT PAGE COMPILER (about.html)
// -------------------------------------------------------------
function buildAboutPage() {
  const dataPath = path.join(rootDir, 'data/pages/about.json');
  const targetPath = path.join(rootDir, 'about.html');

  if (!fs.existsSync(dataPath) || !fs.existsSync(targetPath)) {
    console.warn('[Build] Notice: Skipping about page (missing file).');
    return;
  }

  const data = JSON.parse(fs.readFileSync(dataPath, 'utf8'));
  let html = fs.readFileSync(targetPath, 'utf8');

  // 1. Masthead
  const kicker = data.masthead_kicker || 'Our Heritage &amp; Mission';
  const title = data.masthead_title || 'Caring for the Commons Since 1991';
  const lead = data.masthead_lead || '';

  const mastheadPattern = /<section class="subpage-masthead">[\s\S]*?<\/section>/;
  if (mastheadPattern.test(html)) {
    const newMasthead = `<section class="subpage-masthead">
      <div class="subpage-masthead-inner">
        <span class="masthead-kicker">${kicker}</span>
        <h1 class="masthead-title">${title}</h1>
        <p class="masthead-lead">${lead}</p>
      </div>
    </section>`;
    html = html.replace(mastheadPattern, newMasthead);
  }

  // 2. Founding Purpose
  if (data.founding_purpose) {
    const fp = data.founding_purpose;
    const heading = fp.heading || fp.quote || '';
    const text = fp.text || fp.description || '';

    const fpPattern = /<!-- Mission Statement & Founding Purpose -->[\s\S]*?<\/section>/;
    if (fpPattern.test(html)) {
      const newFp = `<!-- Mission Statement & Founding Purpose -->
    <section style="padding: 3.5rem 0 2rem 0;">
      <div class="container">
        <div class="editorial-callout" style="margin-bottom: 2rem;">
          <span class="editorial-tag">${fp.tag || 'Our Founding Purpose'}</span>
          <h2 class="editorial-heading">
            ${heading}
          </h2>
          <p style="color: var(--nt-muted); font-size: 1.05rem; line-height: 1.7; margin-top: 1rem;">
            ${text}
          </p>
        </div>
      </div>
    </section>`;
      html = html.replace(fpPattern, newFp);
    }
  }

  // 3. Objectives Section Intro
  if (data.objectives) {
    const os = data.objectives;
    const osPattern = /<!-- The Charitable Objectives of the (?:Association|Charity) \(Constitutional Purposes\) -->[\s\S]*?<div class="section-intro-header reveal-fade-up">[\s\S]*?(?=\s*<div class="objects-grid reveal-stagger">)/;
    if (osPattern.test(html)) {
      const newOs = `<!-- The Charitable Objectives of the Charity (Constitutional Purposes) -->
    <section class="objects-section" id="objects">
      <div class="container">
        <div class="section-intro-header reveal-fade-up">
          <span class="section-kicker">${os.kicker || 'Charity Constitution &bull; Governance'}</span>
          <h2 class="section-title">${os.title || 'The Charitable Objectives of the Charity'}</h2>
          <p style="color: var(--nt-muted); margin-top: 0.5rem; font-size: 1.05rem; max-width: 820px;">
            ${os.intro || os.description || ''}
          </p>
        </div>`;
      html = html.replace(osPattern, newOs);
    }
  }

  fs.writeFileSync(targetPath, html, 'utf8');
  console.log('[Build] Successfully compiled data/pages/about.json into about.html');
}

// -------------------------------------------------------------
// 4. SUPPORT PAGE COMPILER (support-us.html)
// -------------------------------------------------------------
function buildSupportPage() {
  const dataPath = path.join(rootDir, 'data/pages/support.json');
  const targetPath = path.join(rootDir, 'support-us.html');

  if (!fs.existsSync(dataPath) || !fs.existsSync(targetPath)) {
    console.warn('[Build] Notice: Skipping support page (missing file).');
    return;
  }

  const data = JSON.parse(fs.readFileSync(dataPath, 'utf8'));
  let html = fs.readFileSync(targetPath, 'utf8');

  // 1. Masthead & Hero Feature Visual Banner
  const kicker = data.masthead_kicker || 'Get Involved';
  const title = data.masthead_title || 'Support Our Work';
  const lead = data.masthead_lead || '';
  const heroImg = (data.hero_image && data.hero_image.src) ? data.hero_image.src : 'assets/images/commons-high-weald-view.webp';
  const heroMobileImg = (data.hero_image && data.hero_image.mobile_src) ? data.hero_image.mobile_src : 'assets/images/commons-high-weald-view-mobile.webp';
  const heroAlt = (data.hero_image && data.hero_image.alt) ? data.hero_image.alt : 'Tunbridge Wells and Rusthall Commons scenic view';

  const mastheadPattern = /<section class="subpage-masthead">[\s\S]*?\s*(?=(?:<!-- Pillar 1: Membership -->|<section id="membership"))/i;
  if (mastheadPattern.test(html)) {
    const newMasthead = `<section class="subpage-masthead">
      <div class="subpage-masthead-inner">
        <span class="masthead-kicker">${kicker}</span>
        <h1 class="masthead-title">${title}</h1>
        <p class="masthead-lead">${lead}</p>
      </div>
    </section>

    <!-- Editorial photo anchor -->
    <div class="photo-break-fullwidth support-hero-photo">
      <picture>
        <source media="(max-width: 640px)" srcset="${heroMobileImg}" type="image/webp">
        <img src="${heroImg}" alt="${heroAlt}" width="1100" height="380" fetchpriority="high" decoding="async">
      </picture>
    </div>

    `;
    html = html.replace(mastheadPattern, newMasthead);
  }

  // 2. Offline Banking Card (BACS / Cheque)
  if (data.membership && data.membership.bacs_notice) {
    const bn = data.membership.bacs_notice;
    const bcPattern = /<div class="offline-banking-card">[\s\S]*?(?=\s*<\/div>\s*<!-- What Your Membership Supports -->)/;
    if (bcPattern.test(html)) {
      const newBc = `<div class="offline-banking-card">
            <h3>${bn.heading || 'Prefer to Join by Bank Transfer or Cheque?'}</h3>
            <p>
              ${bn.intro || 'We also welcome annual memberships paid directly via online banking, standing order, or posted cheque.'}
            </p>
            <div class="offline-banking-grid">
              <div>
                <strong>Bank Transfer (BACS / Standing Order):</strong><br>
                Bank: ${bn.bank_name || 'NatWest'}<br>
                Account Name: ${bn.account_name || 'Friends of Tunbridge Wells and Rusthall Commons'}<br>
                Sort Code: <strong>${bn.sort_code || '55-70-13'}</strong><br>
                Account Number: <strong>${bn.account_number || '01028774'}</strong><br>
                Reference: <em>${bn.reference || 'Your Surname + “MEM”'}</em>
              </div>
              <div>
                <strong>By Cheque:</strong><br>
                Payable to: <em>${bn.cheque_payable || 'Friends of Tunbridge Wells and Rusthall Commons'}</em><br>
                Please send to:<br>
                ${(bn.cheque_address || 'Chris Gurr\n45 Erskine Park Road, Rusthall\nTunbridge Wells, TN4 8UT').replace(/\n/g, '<br>\n                ')}
              </div>
            </div>

            <div
              style="margin-top: 1.5rem; padding: 1.15rem 1.25rem; background: var(--nt-sand-bg); border-left: 3px solid var(--nt-green-deep); border-radius: 4px; display: flex; flex-direction: column; gap: 0.65rem;">
              <p style="margin: 0; font-size: 0.95rem; color: var(--nt-charcoal); line-height: 1.55;">
                <strong>Paying by direct bank transfer?</strong><br>
                ${bn.callout_text || 'Please let us know your details so we can allocate your membership and register your Gift Aid.'}
              </p>
              <div>
                <a href="${bn.callout_btn_url || 'membership-details.html'}" class="btn btn-primary btn-sm">${bn.callout_btn_label || 'Submit Membership Details &rarr;'}</a>
              </div>
            </div>
          </div>`;
      html = html.replace(bcPattern, newBc);
    }
  }

  // 3. Pillar 2: Donations & Gift Aid (2-Column Grid + Standalone Legacy Banner)
  if (data.donations) {
    const d = data.donations;
    const dKicker = d.kicker || 'Charitable Giving';
    const dTitle = d.title || 'Make a Donation';
    const dIntro = d.intro || 'One-off and regular donations fund urgent storm repairs, pond restoration, and wildlife surveys. If you are a UK taxpayer, Gift Aid increases the value of your donation by 25% at no extra cost to you.';

    const og = d.online_giving || {};
    const ogKicker = og.kicker || 'Online Donation';
    const ogTitle = og.title || 'Donate Online (Card &amp; Direct Debit)';
    const ogText = og.text || 'Make an immediate, secure one-off gift via GoCardless to support urgent conservation, path restoration, and habitat care across our 256 acres.';
    const ogCustomNote = og.custom_note || 'For custom or larger donation amounts, please use a direct bank transfer (see details alongside).';

    const ogTiers = og.tiers || [
      { amount: '20', sub: 'One-off gift', gocardless_url: 'https://pay.gocardless.com/BRT01M5CN95T9YF61V8PJ22V6DN22', button_text: 'Donate £20 →', featured: false },
      { amount: '50', sub: 'One-off gift', gocardless_url: 'https://pay.gocardless.com/BRT01M5CNA0AVQF9G66SHSF4AD9W7', button_text: 'Donate £50 →', featured: true },
      { amount: '100', sub: 'One-off gift', gocardless_url: 'https://pay.gocardless.com/BRT01M5CNB5QPGWY9524HYESEG97V', button_text: 'Donate £100 →', featured: false }
    ];

    const ogTiersHtml = ogTiers.map(tier => {
      const isFeatured = tier.featured;
      const featuredClass = isFeatured ? ' donation-tier-card--featured' : '';
      const badgeHtml = tier.badge ? `\n                  <span class="donation-tier-badge">${tier.badge}</span>` : '';
      const btnClass = isFeatured ? 'btn btn-primary btn-sm js-gocardless-popup' : 'btn btn-secondary btn-sm js-gocardless-popup';
      const cleanBtnText = (tier.button_text || `Donate £${tier.amount} →`).replace('£', '&pound;').replace(/→|&rarr;/, '&rarr;');
      return `                <!-- Tier: £${tier.amount} -->
                <div class="donation-tier-card${featuredClass}">${badgeHtml}
                  <div class="donation-tier-content">
                    <div class="donation-tier-val">&pound;${tier.amount}</div>
                    <div class="donation-tier-sub">${tier.sub || 'One-off gift'}</div>
                  </div>
                  <a href="${tier.gocardless_url}" target="_blank" rel="noopener"
                    class="${btnClass}"
                    data-gocardless-url="${tier.gocardless_url}"
                    data-title="Make a Donation"
                    data-amount="${tier.amount}"
                    aria-label="Donate £${tier.amount} online via GoCardless">
                    ${cleanBtnText}
                  </a>
                </div>`;
    }).join('\n\n');

    const dg = d.direct_giving || {};
    const dgKicker = dg.kicker || 'Direct Giving';
    const dgTitle = dg.title || 'Bank Transfer or Cheque';
    const dgIntro = dg.intro || 'If you prefer not to donate online, you can transfer funds directly to our charity account or post a cheque.';
    const dgBank = dg.bank_name || 'NatWest';
    const dgAccName = dg.account_name || 'Friends of Tunbridge Wells and Rusthall Commons';
    const dgSort = dg.sort_code || '55-70-13';
    const dgAccNo = dg.account_number || '01028774';
    const dgRef = dg.reference || 'Your Surname + “DONATION”';
    const dgPayable = dg.cheque_payable || 'Friends of Tunbridge Wells and Rusthall Commons';
    const dgAddress = (dg.cheque_address || 'Chris Gurr\n45 Erskine Park Road, Rusthall\nTunbridge Wells, TN4 8UT').replace(/\n/g, '<br>\n                  ');

    const leg = d.legacy_banner || {};
    const legKicker = leg.kicker || 'Lasting Conservation';
    const legTitle = leg.title || 'Legacy Giving in Your Will';
    const legImg = leg.image || 'assets/images/happy-valley.webp';
    const legAlt = leg.alt || 'Ancient sandstone gorge, mossy crags and woodland canopy in Happy Valley on Tunbridge Wells Common';
    const legText = leg.text || 'A gift in your will ensures future generations will experience the wild beauty and quiet solace of the Commons. Even a modest legacy creates a lasting conservation endowment for ancient trees, sandstone rocks, and footpaths.';
    const legBtnText = (leg.btn_text || 'Read Legacy Guide & Solicitor Wording →').replace(/→|&rarr;/, '').trim();
    const legBtnUrl = leg.btn_url || 'legacy.html';

    const donatePattern = /<!-- Pillar 2: Donations & Gift Aid -->[\s\S]*?(?=\s*<!-- Pillar 3: Volunteering -->)/;
    if (donatePattern.test(html)) {
      const newDonate = `<!-- Pillar 2: Donations & Gift Aid -->
    <section id="donate" style="padding: 3.5rem 0; background: #ffffff; border-bottom: 1px solid var(--nt-border);">
      <div class="container">
        <div class="section-intro-header reveal-fade-up">
          <span class="section-kicker">${dKicker}</span>
          <h2 class="section-title">${dTitle}</h2>
          <p style="color: var(--nt-muted); margin-top: 0.5rem; font-size: 1.05rem; max-width: 800px;">
            ${dIntro}
          </p>
        </div>

        <!-- 2-Column Donation Grid -->
        <div class="grid-2 reveal-stagger" style="align-items: stretch; gap: 2rem;">
          <!-- Column 1: Online Giving via GoCardless -->
          <div class="sharp-card offline-banking-card reveal-fade-up"
            style="margin-top: 0; display: flex; flex-direction: column; justify-content: space-between;">
            <div>
              <span class="sharp-card-tag"
                style="color: var(--nt-ochre); margin-bottom: 0.35rem; display: inline-block;">${ogKicker}</span>
              <h3 style="font-family: var(--font-serif); font-size: 1.4rem; color: var(--nt-charcoal); margin: 0 0 0.75rem 0;">
                ${ogTitle}
              </h3>
              <p style="color: var(--nt-muted); font-size: 0.95rem; line-height: 1.6; margin-bottom: 1rem;">
                ${ogText}
              </p>

              <!-- Three GoCardless Donation Tiers -->
              <div class="donation-tier-grid">
${ogTiersHtml}
              </div>

              <!-- Clear note beneath the card/buttons -->
              <p style="font-size: 0.88rem; color: var(--nt-muted); line-height: 1.5; margin: 0;">
                <em>${ogCustomNote}</em>
              </p>
            </div>
          </div>

          <!-- Column 2: Direct Giving via Bank Transfer or Cheque -->
          <div class="offline-banking-card reveal-fade-up"
            style="margin-top: 0; display: flex; flex-direction: column; justify-content: space-between;">
            <div>
              <span class="sharp-card-tag"
                style="color: var(--nt-green-deep); margin-bottom: 0.35rem; display: inline-block;">${dgKicker}</span>
              <h3 style="font-family: var(--font-serif); font-size: 1.4rem; color: var(--nt-charcoal); margin: 0 0 0.75rem 0;">
                ${dgTitle}
              </h3>
              <p style="color: var(--nt-muted); font-size: 0.95rem; line-height: 1.6; margin-bottom: 1rem;">
                ${dgIntro}
              </p>
              <div class="offline-banking-grid">
                <div>
                  <strong>Bank Transfer (BACS / Standing Order):</strong><br>
                  Bank: ${dgBank}<br>
                  Account Name: ${dgAccName}<br>
                  Sort Code: <strong>${dgSort}</strong><br>
                  Account Number: <strong>${dgAccNo}</strong><br>
                  Reference: <em>${dgRef}</em>
                </div>
                <div>
                  <strong>By Cheque:</strong><br>
                  Payable to: <em>${dgPayable}</em><br>
                  Please send to:<br>
                  ${dgAddress}
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- Standalone Horizontal Legacy Highlight Banner -->
        <div class="sharp-card reveal-fade-up"
          style="background: var(--nt-surface-alt); overflow: hidden; border: 1px solid var(--nt-border); box-shadow: var(--shadow-sm); margin-top: 2.5rem;">
          <div class="legacy-highlight-grid">
            <div style="position: relative; min-height: 220px; overflow: hidden;">
              <img src="${legImg}"
                alt="${legAlt}"
                width="500" height="300"
                style="width: 100%; height: 100%; object-fit: cover; display: block;" loading="lazy">
            </div>
            <div style="padding: 2rem 2.25rem; display: flex; flex-direction: column; justify-content: center; gap: 0.75rem;">
              <span class="sharp-card-tag" style="color: var(--nt-green-deep); margin-bottom: 0;">${legKicker}</span>
              <h3 style="font-family: var(--font-serif); font-size: 1.45rem; color: var(--nt-charcoal); margin: 0;">
                ${legTitle}
              </h3>
              <p style="color: var(--nt-muted); font-size: 0.95rem; line-height: 1.6; margin: 0; max-width: 65ch;">
                ${legText}
              </p>
              <div style="margin-top: 0.5rem;">
                <a href="${legBtnUrl}" class="btn btn-secondary btn-sm">${legBtnText} &rarr;</a>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>`;
      html = html.replace(donatePattern, newDonate);
    }
  }

  // 4. Campaign Pledge Panel
  if (data.pledge_panel) {
    const pp = data.pledge_panel;
    const cpPattern = /<!-- Pillar 4: Pledging to The Commons Campaign -->[\s\S]*?<div class="pledge-panel reveal-fade-up">[\s\S]*?(?=\s*<\/div>\s*<\/section>\s*<\/main>)/;
    if (cpPattern.test(html)) {
      const countsCard = pp.counts_card || {};
      const cardTitle = countsCard.title || 'Why Every Pledge Counts';
      const cardLead = countsCard.lead || 'Every pledge—large or small—shows that our local community stands together to protect the Commons for future generations.';
      const bulletPoints = countsCard.bullet_points || [
        'Completely confidential • No upfront payment',
        'Pledges of any amount make a genuine difference',
        'Direct email option with Trustee John Barber'
      ];
      const bulletItems = bulletPoints.map(b => `<li style="color: #ffffff;">${b}</li>`).join('\n                ');
      const emailLead = countsCard.email_lead || 'Prefer to pledge by email? Contact';
      const email = countsCard.email_address || 'johnspbarber@gmail.com';
      const tagHtml = pp.tag ? `<span class="urgent-tag" style="background: rgba(0,0,0,0.3); margin-bottom: 0.75rem;">${pp.tag}</span>\n              ` : '';

      const newCp = `<!-- Pillar 4: Pledging to The Commons Campaign -->
    <section id="pledge-info" style="padding: 3.5rem 0; background: var(--nt-surface-alt);">
      <div class="container">
        <div class="pledge-panel reveal-fade-up">
          <div class="pledge-panel-grid">
            <div class="reveal-from-left">
              ${tagHtml}<h2>${pp.title || 'Pledge to the Community Purchase Bid'}</h2>
              <p>
                ${pp.lead || 'A pledge is a confidential promise of financial support to help our registered charity acquire the freehold of Tunbridge Wells and Rusthall Commons. Funds will only be requested when the community sale is legally agreed.'}
              </p>
              <div style="display: flex; gap: 0.75rem; flex-wrap: wrap;">
                <a href="${pp.btn_pledge_url || 'campaign.html#pledge'}" class="btn btn-terracotta btn-lg">${pp.btn_pledge_text || 'Make a Campaign Pledge Now &rarr;'}</a>
                <a href="${pp.btn_faq_url || 'campaign.html'}" class="btn btn-secondary btn-lg"
                  style="background: rgba(255,255,255,0.15); border-color: rgba(255,255,255,0.4); color: #ffffff;">${pp.btn_faq_text || 'Read Full Sale FAQs'}</a>
              </div>
            </div>
            <div class="pledge-panel-card reveal-from-right">
              <h3 style="font-family: var(--font-serif); font-size: 1.35rem; color: #ffffff; margin-bottom: 0.75rem;">
                ${cardTitle}</h3>
              <p style="color: #dbeae0; font-size: 0.95rem; line-height: 1.55; margin-bottom: 1.25rem;">
                ${cardLead}
              </p>
              <ul class="clean-list" style="font-size: 0.95rem; color: #ffffff; margin-bottom: 0.75rem;">
                ${bulletItems}
              </ul>
              <div
                style="font-size: 0.82rem; color: #dbeae0; border-top: 1px solid rgba(255,255,255,0.2); padding-top: 0.65rem;">
                ${emailLead} <a href="mailto:${email}"
                  style="color: #ffffff; font-weight: 600; text-decoration: underline;">${email}</a>
              </div>
            </div>
          </div>
        </div>`;
      html = html.replace(cpPattern, newCp);
    }
  }

  fs.writeFileSync(targetPath, html, 'utf8');
  console.log('[Build] Successfully compiled data/pages/support.json into support-us.html');
}

// -------------------------------------------------------------
// 5. CONTACT PAGE COMPILER (contact.html)
// -------------------------------------------------------------
function buildContactPage() {
  const dataPath = path.join(rootDir, 'data/pages/contact.json');
  const targetPath = path.join(rootDir, 'contact.html');

  if (!fs.existsSync(dataPath) || !fs.existsSync(targetPath)) {
    console.warn('[Build] Notice: Skipping contact page (missing file).');
    return;
  }

  const data = JSON.parse(fs.readFileSync(dataPath, 'utf8'));
  let html = fs.readFileSync(targetPath, 'utf8');

  // 1. Masthead
  const kicker = data.masthead_kicker || 'Get in Touch';
  const title = data.masthead_title || 'Contact the Friends';
  const lead = data.masthead_lead || '';

  const mastheadPattern = /<section class="subpage-masthead">[\s\S]*?<\/section>/;
  if (mastheadPattern.test(html)) {
    const newMasthead = `<section class="subpage-masthead">
      <div class="subpage-masthead-inner">
        <span class="masthead-kicker">${kicker}</span>
        <h1 class="masthead-title">${title}</h1>
        <p class="masthead-lead">${lead}</p>
      </div>
    </section>`;
    html = html.replace(mastheadPattern, newMasthead);
  }

  // 2. Committee Contacts List
  if (data.committee_card && data.committee_card.contacts) {
    const contacts = data.committee_card.contacts;
    const contactsHtml = contacts.map(c => {
      let info = '';
      if (c.email) {
        info = `Email: <a href="mailto:${c.email}" style="color: var(--nt-green-deep); text-decoration: underline;">${c.email}</a>`;
      } else if (c.details) {
        info = c.details;
      }
      return `                <li>
                  <div>
                    <strong>${c.role}:</strong>${c.name ? ' ' + c.name : ''}<br>
                    <span style="font-size: 0.88rem; color: var(--nt-muted);">${info}</span>
                  </div>
                </li>`;
    }).join('\n');

    const committeePattern = /<ul class="clean-list" style="margin-bottom: 1.5rem; display: flex; flex-direction: column; gap: 1rem;">[\s\S]*?<\/ul>/;
    if (committeePattern.test(html)) {
      html = html.replace(committeePattern, `<ul class="clean-list" style="margin-bottom: 1.5rem; display: flex; flex-direction: column; gap: 1rem;">\n${contactsHtml}\n              </ul>`);
    }
  }

  // 3. Privacy Notice
  if (data.privacy_notice) {
    const p = data.privacy_notice;
    const privacyPattern = /<!-- Privacy & UK GDPR Notice -->[\s\S]*?<div id="privacy" class="sharp-card"[\s\S]*?(?=\s*<\/div>\s*<!-- Right Column: Interactive Tally Contact Form -->)/;
    if (privacyPattern.test(html)) {
      const newPrivacy = `<!-- Privacy & UK GDPR Notice -->
            <div id="privacy" class="sharp-card"
              style="padding: 1.5rem 1.75rem; background: var(--nt-sand-bg); border-left: 4px solid var(--nt-green-deep);">
              <h3
                style="font-family: var(--font-serif); font-size: 1.1rem; color: var(--nt-green-deep); margin: 0 0 0.5rem 0;">
                ${p.heading || 'Privacy &amp; Data Protection (UK GDPR)'}
              </h3>
              <p style="font-size: 0.88rem; color: var(--nt-charcoal); line-height: 1.6; margin: 0;">
                ${p.text}
              </p>
            </div>`;
      html = html.replace(privacyPattern, newPrivacy);
    }
  }

  fs.writeFileSync(targetPath, html, 'utf8');
  console.log('[Build] Successfully compiled data/pages/contact.json into contact.html');
}

// -------------------------------------------------------------
// 6. NEWS & STORIES COMPILER (news.html + news/*.html)
// -------------------------------------------------------------
const GENERATED_NEWS_MARKER = '<!-- Generated from data/news/ by scripts/build.js -->';

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function resolveNewsImage(rawImage) {
  if (!rawImage) return '';
  const clean = rawImage.replace(/^\//, '');
  if (fs.existsSync(path.join(rootDir, clean))) {
    return clean;
  }
  const base = path.basename(clean);
  const marchCandidate = path.join('assets/images/march', base);
  if (fs.existsSync(path.join(rootDir, marchCandidate))) {
    return marchCandidate;
  }
  return clean;
}

function extractNewsDate(data, filename) {
  if (data.date && /^\d{4}-\d{2}-\d{2}/.test(data.date.trim())) {
    return data.date.trim().slice(0, 10);
  }
  const match = filename.match(/^(\d{4}-\d{2}-\d{2})-/);
  return match ? match[1] : '';
}

function formatNewsDate(dateStr) {
  if (!dateStr) return '';
  const d = new Date(`${dateStr}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC'
  });
}

function renderInlineMarkdown(text) {
  let out = escapeHtml(text);
  out = out.replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+|\/[^\s)]+|[a-zA-Z0-9._\-/#]+)\)/g, (_, label, href) => {
    const isExternal = /^https?:\/\//i.test(href);
    const attrs = isExternal ? ' target="_blank" rel="noopener"' : '';
    return `<a href="${href}"${attrs} style="color: var(--nt-green-deep); font-weight: 600; text-decoration: underline;">${label}</a>`;
  });
  out = out.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
  out = out.replace(/\*(.+?)\*/g, '<em>$1</em>');
  return out;
}

function renderNewsMarkdown(md) {
  if (!md) return '';
  const blocks = String(md).trim().split(/\n\s*\n+/);
  let isFirstParagraph = true;
  const htmlBlocks = [];

  for (const rawBlock of blocks) {
    const block = rawBlock.trim();
    if (!block) continue;

    if (block.startsWith('### ')) {
      const headingText = block.slice(4).trim().replace(/^\*\*(.*)\*\*$/, '$1');
      htmlBlocks.push(`          <h3 style="font-family: var(--font-serif); font-size: 1.35rem; color: var(--nt-green-deep); margin: 1.75rem 0 0.65rem;">\n            ${renderInlineMarkdown(headingText)}\n          </h3>`);
      continue;
    }

    if (block.startsWith('## ')) {
      const headingText = block.slice(3).trim().replace(/^\*\*(.*)\*\*$/, '$1');
      htmlBlocks.push(`          <h2 style="font-family: var(--font-serif); font-size: 1.65rem; color: var(--nt-green-deep); margin: 2rem 0 0.75rem;">\n            ${renderInlineMarkdown(headingText)}\n          </h2>`);
      continue;
    }

    const lines = block.split('\n').map(l => l.trim()).filter(Boolean);
    if (lines.every(l => l.startsWith('- ') || l.startsWith('* '))) {
      const items = lines.map(l => `            <li>${renderInlineMarkdown(l.slice(2).trim())}</li>`).join('\n');
      htmlBlocks.push(`          <ul style="margin: 1rem 0 1.5rem; padding-left: 1.5rem; display: flex; flex-direction: column; gap: 0.5rem;">\n${items}\n          </ul>`);
      continue;
    }

    const paraContent = renderInlineMarkdown(lines.join(' '));
    if (isFirstParagraph) {
      isFirstParagraph = false;
      htmlBlocks.push(`          <p class="lead" style="font-size: 1.2rem; font-weight: 500; color: var(--nt-green-deep); line-height: 1.6; margin-bottom: 1.75rem;">\n            ${paraContent}\n          </p>`);
    } else {
      htmlBlocks.push(`          <p>\n            ${paraContent}\n          </p>`);
    }
  }

  return htmlBlocks.join('\n\n');
}

function normalizeNewsUrl(rawUrl, fallbackSlug) {
  const cleaned = String(rawUrl || '').trim().replace(/^\//, '');
  if (!cleaned || cleaned === 'news/article-template.html' || cleaned === 'article-template.html') {
    return `news/${fallbackSlug}.html`;
  }
  if (/^https?:\/\//i.test(cleaned)) {
    return cleaned;
  }
  let slugPath = cleaned;
  if (!slugPath.startsWith('news/')) {
    slugPath = `news/${slugPath}`;
  }
  if (!slugPath.endsWith('.html')) {
    slugPath = `${slugPath.replace(/\/$/, '')}.html`;
  }
  return slugPath;
}

function formatPhotoCredit(rawCredit) {
  if (!rawCredit || !String(rawCredit).trim()) return '';
  const trimmed = String(rawCredit).trim();
  return /^(photo|photograph)/i.test(trimmed) ? trimmed : `Photo: ${trimmed}`;
}

function buildNewsArticleHtml(article) {
  const title = escapeHtml(article.title);
  const summary = escapeHtml(article.summary);
  const category = escapeHtml(article.category || 'News');
  const author = escapeHtml(article.author || 'The Friends of Tunbridge Wells & Rusthall Commons');
  const dateDisplay = escapeHtml(article.formattedDate || 'Latest Update');
  const canonicalUrl = `https://friendsofthecommons.uk/${article.url}`;
  const imageRel = article.resolvedImage ? `../${article.resolvedImage}` : '../assets/images/march/march-community-rally.webp';
  const creditText = formatPhotoCredit(article.photo_credit);
  const bodyHtml = renderNewsMarkdown(article.body);

  const imageBlock = article.resolvedImage
    ? `        <!-- Featured Image (Uncropped Full-Frame) -->
        <div class="sharp-card" style="margin-bottom: 2.5rem;">
          <img src="${imageRel}" alt="${title}" width="860" height="484" style="width: 100%; height: auto; display: block;">
          ${creditText ? `<span class="photo-credit">${escapeHtml(creditText)}</span>` : ''}
        </div>\n\n`
    : '';

  const pdfBlock = article.pdf_url
    ? `\n          <div style="margin: 2rem 0; display: flex; gap: 1rem; flex-wrap: wrap;">
            <a href="${escapeHtml(article.pdf_url)}" target="_blank" rel="noopener" class="btn btn-primary">${escapeHtml(article.pdf_label || 'View Document')} &rarr;</a>
          </div>`
    : '';

  return `${GENERATED_NEWS_MARKER}
<!DOCTYPE html>
<html lang="en-GB">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">

  <!-- Google tag (gtag.js) -->
  <script async src="https://www.googletagmanager.com/gtag/js?id=G-1P1EMJ7DXW"></script>
  <script>
    window.dataLayer = window.dataLayer || [];
    function gtag(){dataLayer.push(arguments);}
    gtag('js', new Date());

    gtag('config', 'G-1P1EMJ7DXW');
  </script>
  <title>${title} | Friends of Tunbridge Wells &amp; Rusthall Commons</title>
  <meta name="description" content="${summary}">

  <!-- Open Graph Meta Tags -->
  <meta property="og:type" content="article">
  <meta property="og:url" content="${canonicalUrl}">
  <meta property="og:title" content="${title}">
  <meta property="og:description" content="${summary}">
  <meta property="og:image" content="${imageRel}">

  <!-- Favicon & Touch Icons -->
  <link rel="icon" href="../favicon.ico" sizes="any">
  <link rel="icon" type="image/svg+xml" href="../assets/images/favicon.svg">
  <link rel="icon" type="image/png" sizes="32x32" href="../assets/images/favicon-32x32.png">
  <link rel="apple-touch-icon" href="../assets/images/apple-touch-icon.png">
  <link rel="manifest" href="../site.webmanifest">
  <meta name="theme-color" content="#133926">

  <!-- Stylesheets -->
  <link rel="stylesheet" href="../assets/css/nt-style.css">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Frank+Ruhl+Libre:wght@500;700;800&family=Inter:wght@400;500;600;700&family=Roboto+Condensed:wght@700&display=swap" rel="stylesheet">
</head>
<body>

  <!-- Urgent Top Announcement Bar -->
  <aside class="urgent-notice-bar" role="region" aria-label="Campaign Notice">
    <div class="urgent-notice-content">
      <span class="urgent-tag">COMMONS SALE NOTICE</span>
      <span class="urgent-text">Over 3,000 residents have backed The Friends' community bid to buy the Commons.</span>
      <a href="../campaign.html#pledge" class="urgent-link">Read bid details &amp; pledge support &rarr;</a>
    </div>
  </aside>

  <!-- Site Header -->
  <header class="site-header" role="banner">
    <div class="container header-inner">
      <a href="../index.html" class="brand-link">
        <img src="../assets/images/logo-alpha.webp" alt="Friends of Tunbridge Wells and Rusthall Commons" class="brand-logo" width="100" height="100">
        <div class="brand-text">
          <span class="brand-line">FRIENDS OF TUNBRIDGE WELLS</span>
          <span class="brand-line">AND RUSTHALL COMMONS</span>
        </div>
      </a>

      <!-- Desktop Navigation -->
      <nav class="nav-desktop" role="navigation" aria-label="Primary Navigation">
        <a href="../campaign.html" class="nav-link">Sale</a>
        <a href="../explore.html" class="nav-link">Explore</a>
        <a href="../news.html" class="nav-link active">News</a>
        <a href="../events.html" class="nav-link">Events</a>
        <a href="../support-us.html" class="nav-link">Support</a>
        <a href="../about.html" class="nav-link">About</a>
        <a href="../contact.html" class="nav-link">Contact</a>
      </nav>

      <!-- Header Action Buttons -->
      <div class="header-cta-group">
        <a href="../support-us.html#donate" class="btn btn-terracotta btn-sm">Donate</a>
        <a href="../support-us.html#membership" class="btn btn-secondary btn-sm">Become a Member</a>
        <button type="button" class="mobile-toggle" aria-label="Toggle navigation menu" onclick="document.querySelector('.nav-desktop').classList.toggle('nav-mobile-open')">
          <svg aria-hidden="true" focusable="false" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 6h16M4 12h16M4 18h16"/></svg>
        </button>
      </div>
    </div>
  </header>

  <main id="main-content" role="main">

    <!-- Article Header Banner -->
    <section class="page-header-nt">
      <div class="container" style="max-width: 860px;">
        <div style="margin-bottom: 1rem; font-size: 0.85rem; color: #4f5952;">
          <a href="../index.html" style="color: inherit; text-decoration: underline;">Home</a> &rsaquo;
          <a href="../news.html" style="color: inherit; text-decoration: underline;">News &amp; Stories</a> &rsaquo;
          <span style="color: #1b382b; font-weight: 600;">${category}</span>
        </div>
        <span class="page-kicker">${category}</span>
        <h1 class="page-title" style="font-size: 2.35rem; line-height: 1.2;">${title}</h1>
        <div style="font-size: 0.9rem; color: #4f5952; margin-top: 1rem;">
          Published by <strong>${author}</strong> &bull; ${dateDisplay}
        </div>
      </div>
    </section>

    <!-- Main Article Body -->
    <section style="padding: 3.5rem 0;">
      <div class="container" style="max-width: 860px;">

${imageBlock}        <div class="prose" style="font-size: 1.08rem; line-height: 1.75; color: var(--nt-charcoal);">
${bodyHtml}${pdfBlock}
        </div>

        <!-- Back to News -->
        <div style="margin-top: 3.5rem; padding-top: 2rem; border-top: 2px solid var(--nt-border); display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 1rem;">
          <a href="../news.html" class="btn btn-secondary btn-sm">&larr; Back to All News &amp; Stories</a>
        </div>

      </div>
    </section>

  </main>

  <!-- Clean Editorial Footer -->
  <footer class="site-footer" role="contentinfo">
    <div class="container">
      <div class="footer-grid">
        <div class="footer-brand">
          <div class="footer-brand-header">
            <img src="../assets/images/logo-alpha.webp" alt="Friends of the Commons Logo" class="footer-brand-logo" width="60" height="60" loading="lazy" decoding="async">
            <div class="footer-brand-title-wrap">
              <span class="footer-brand-title">The Friends of</span>
              <span class="footer-brand-sub">Tunbridge Wells &amp; Rusthall Commons</span>
            </div>
          </div>
          <p>
            The Friends of Tunbridge Wells and Rusthall Commons is an independent registered charity (No. 1013975) dedicated to fundraising, community ownership, and protecting 256 acres of historic common land.
          </p>
          <p class="footer-note">
            Working in active partnership with <strong>The Commons Conservators</strong>, caring for the land under the 1890 Act.
          </p>
          <div style="margin-top: 0.75rem;">
            <a href="https://twcommons.org/" target="_blank" rel="noopener" style="display: inline-flex; align-items: center; gap: 0.35rem; color: #9ee0b8; font-size: 0.82rem; font-weight: 600; text-decoration: none;">
              <span>The Commons Conservators &amp; byelaws at twcommons.org</span> &rarr;
            </a>
          </div>

          <!-- Social Media Channels -->
          <div class="footer-social-wrap">
            <span class="footer-social-label">Follow our community</span>
            <div class="footer-social-links">
              <a href="https://www.facebook.com/friendsofthecommons/" target="_blank" rel="noopener" class="footer-social-btn" aria-label="Follow Friends of the Commons on Facebook">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/></svg>
                <span>Facebook</span>
              </a>
              <a href="https://www.instagram.com/friendsofthecommon/" target="_blank" rel="noopener" class="footer-social-btn" aria-label="Follow Friends of the Commons on Instagram">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z"/></svg>
                <span>Instagram</span>
              </a>
            </div>
          </div>
        </div>

        <div class="footer-col">
          <h3 class="footer-heading">Navigation</h3>
          <ul class="footer-links">
            <li><a href="../index.html">Overview</a></li>
            <li><a href="../campaign.html">The Commons Sale &amp; Bid</a></li>
            <li><a href="../explore.html">Maps, Rocks &amp; Trails</a></li>
            <li><a href="../support-us.html">Support Us</a></li>
            <li><a href="../events.html">Events &amp; Walks</a></li>
            <li><a href="../news.html">News &amp; Stories</a></li>
            <li><a href="../about.html">The Friends Story &amp; Governance</a></li>
          </ul>
        </div>

        <div class="footer-col">
          <h3 class="footer-heading">Contact &amp; Legal</h3>
          <ul class="footer-links">
            <li><a href="../contact.html">Contact Trustees &amp; Secretary</a></li>
            <li><a href="../legacy.html">Leave a Gift in Your Will (Legacies)</a></li>
            <li><a href="../campaign.html#faq-gdpr">Pledge Data Privacy Notice</a></li>
            <li><a href="../assets/docs/objects-and-rules.pdf" target="_blank" rel="noopener">Charity Constitution &amp; Rules (PDF)</a></li>
            <li><a href="../assets/docs/safeguarding-policy.pdf" target="_blank" rel="noopener">Safeguarding Policy (PDF)</a></li>
            <li><a href="https://register-of-charities.charitycommission.gov.uk/charity-search/-/charity-details/1013975" target="_blank" rel="noopener">Charity Commission Register</a></li>
          </ul>
        </div>
      </div>

      <div class="footer-bottom">
        <div>&copy; 2026 The Friends of Tunbridge Wells and Rusthall Commons</div>
        <div style="font-size: 0.8rem;">Independent charity working in partnership with the Commons Conservators</div>
      </div>
    </div>
  </footer>

  <script src="../assets/js/main.js"></script>
</body>
</html>
`;
}

function buildNewsPages() {
  const newsDir = path.join(rootDir, 'data/news');
  const newsHtmlPath = path.join(rootDir, 'news.html');

  if (!fs.existsSync(newsDir) || !fs.existsSync(newsHtmlPath)) {
    console.warn('[Build] Notice: Skipping news pages (missing directory or news.html).');
    return;
  }

  const files = fs.readdirSync(newsDir).filter(f => f.endsWith('.json'));
  const articles = files.map(file => {
    const raw = JSON.parse(fs.readFileSync(path.join(newsDir, file), 'utf8'));
    const date = extractNewsDate(raw, file);
    const formattedDate = formatNewsDate(date);
    const fallbackSlug = file.replace(/^\d{4}-\d{2}-\d{2}-/, '').replace(/\.json$/, '');
    const url = normalizeNewsUrl(raw.url, fallbackSlug);
    const resolvedImage = resolveNewsImage(raw.image);
    const resolvedPreviewImage = raw.preview_image ? resolveNewsImage(raw.preview_image) : resolvedImage;
    const cardPhotoCredit = (raw.preview_photo_credit && String(raw.preview_photo_credit).trim())
      ? raw.preview_photo_credit
      : raw.photo_credit;

    return {
      ...raw,
      _file: file,
      date,
      formattedDate,
      url,
      resolvedImage,
      resolvedPreviewImage,
      cardPhotoCredit
    };
  });

  // Sort newest first
  articles.sort((a, b) => (b.date || '').localeCompare(a.date || ''));

  // 1. Generate individual article pages if missing or previously generated by build.js
  for (const article of articles) {
    if (!article.url.startsWith('news/') || !article.url.endsWith('.html')) continue;
    const targetPath = path.join(rootDir, article.url);
    const exists = fs.existsSync(targetPath);
    const isGenerated = exists && fs.readFileSync(targetPath, 'utf8').includes(GENERATED_NEWS_MARKER);

    if (!exists || isGenerated) {
      fs.mkdirSync(path.dirname(targetPath), { recursive: true });
      fs.writeFileSync(targetPath, buildNewsArticleHtml(article), 'utf8');
      console.log(`[Build] Generated news article page ${article.url} from data/news/${article._file}`);
    }
  }

  // 2. Compile news.html #news-grid (using optional preview_image with fallback to main image)
  let newsHtml = fs.readFileSync(newsHtmlPath, 'utf8');

  // Sync LCP preload tag in news.html head with the top story's card image
  if (articles.length > 0 && articles[0].resolvedPreviewImage) {
    const topImg = articles[0].resolvedPreviewImage;
    const mime = topImg.endsWith('.webp') ? 'image/webp' : (topImg.endsWith('.png') ? 'image/png' : 'image/jpeg');
    newsHtml = newsHtml.replace(
      /<link rel="preload" as="image" href="[^"]*"[^>]*>/,
      `<link rel="preload" as="image" href="${escapeHtml(topImg)}" type="${mime}" fetchpriority="high">`
    );
  }

  const gridPattern = /(<div id="news-grid" class="grid-2 news-article-grid"[^>]*>)[\s\S]*?(<\/div>\s*<div class="load-more-wrapper")/;

  if (gridPattern.test(newsHtml)) {
    const cardsHtml = articles.map((article, idx) => {
      const title = escapeHtml(article.title);
      const summary = escapeHtml(article.summary);
      const category = escapeHtml(article.category || 'News');
      const tagText = article.formattedDate ? `${category} &bull; ${escapeHtml(article.formattedDate)}` : category;
      const imgPriority = idx === 0 ? 'fetchpriority="high"' : 'loading="lazy"';
      const cardImg = article.resolvedPreviewImage || article.resolvedImage;
      const creditText = formatPhotoCredit(article.cardPhotoCredit);

      const imgMarkup = cardImg
        ? `            <div class="sharp-card-img-wrap">
              <img src="${escapeHtml(cardImg)}" alt="${title}" width="550" height="260" ${imgPriority} decoding="async" style="height: 240px; width: 100%; object-fit: cover;">
            </div>\n`
        : '';

      const creditMarkup = creditText
        ? `              <span class="photo-credit" style="margin-bottom: 0.5rem;">${escapeHtml(creditText)}</span>\n`
        : '';

      const pdfBtn = article.pdf_url
        ? `\n                <a href="${escapeHtml(article.pdf_url)}" target="_blank" rel="noopener" class="btn btn-secondary btn-sm">
                  ${escapeHtml(article.pdf_label || 'View Document')}
                </a>`
        : '';

      return `          <!-- Article: ${title} -->
          <article class="sharp-card news-card">
${imgMarkup}            <div class="sharp-card-content">
${creditMarkup}              <span class="sharp-card-tag">${tagText}</span>
              <h3 class="sharp-card-h3">${title}</h3>
              <p class="sharp-card-p">
                ${summary}
              </p>
              <div style="margin-top: auto; padding-top: 1rem; border-top: 1px solid var(--nt-border-subtle); display: flex; gap: 0.75rem; flex-wrap: wrap;">
                <a href="${escapeHtml(article.url)}" class="btn btn-primary btn-sm">
                  Read Full Article &rarr;
                </a>${pdfBtn}
              </div>
            </div>
          </article>`;
    }).join('\n\n');

    newsHtml = newsHtml.replace(gridPattern, `$1\n\n${cardsHtml}\n\n        $2`);
    fs.writeFileSync(newsHtmlPath, newsHtml, 'utf8');
    console.log(`[Build] Successfully compiled ${articles.length} news articles into news.html`);
  }
}

// -------------------------------------------------------------
// 7. EVENTS & GUIDED WALKS COMPILER (events.html)
// -------------------------------------------------------------
function formatEventDateParts(dateStr) {
  if (!dateStr) {
    return { monthShort: 'TBC', dayTwoDigit: '--', fullWeekdayDate: 'Date to be confirmed' };
  }
  const d = new Date(`${dateStr}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) {
    return { monthShort: 'TBC', dayTwoDigit: '--', fullWeekdayDate: dateStr };
  }
  const monthShort = d.toLocaleDateString('en-GB', { month: 'short', timeZone: 'UTC' });
  const dayTwoDigit = String(d.getUTCDate()).padStart(2, '0');
  const weekday = d.toLocaleDateString('en-GB', { weekday: 'long', timeZone: 'UTC' });
  const dayMonthYear = d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
  return {
    monthShort,
    dayTwoDigit,
    fullWeekdayDate: `${weekday} ${dayMonthYear}`
  };
}

function buildEventsPage() {
  const eventsDir = path.join(rootDir, 'data/events');
  const eventsHtmlPath = path.join(rootDir, 'events.html');

  if (!fs.existsSync(eventsDir) || !fs.existsSync(eventsHtmlPath)) {
    console.warn('[Build] Notice: Skipping events page (missing directory or events.html).');
    return;
  }

  const files = fs.readdirSync(eventsDir).filter(f => f.endsWith('.json'));
  const events = files
    .map(file => {
      const raw = JSON.parse(fs.readFileSync(path.join(eventsDir, file), 'utf8'));
      const date = extractNewsDate(raw, file);
      const cleanImg = (raw.image || '').replace(/^\//, '');
      const resolvedImage = (cleanImg && fs.existsSync(path.join(rootDir, cleanImg)))
        ? cleanImg
        : 'assets/images/events/tw-common-volunteering.webp';
      return {
        ...raw,
        _file: file,
        date,
        resolvedImage
      };
    })
    .filter(ev => ev.is_active !== false);

  // Sort chronologically ascending (runtime JS moves past dates into #past-events-list)
  events.sort((a, b) => (a.date || '').localeCompare(b.date || '') || (a.title || '').localeCompare(b.title || ''));

  let eventsHtml = fs.readFileSync(eventsHtmlPath, 'utf8');
  const upcomingPattern = /(<div id="upcoming-events"[^>]*>\s*<div id="no-upcoming-events"[\s\S]*?<\/div>)[\s\S]*?(<\/div>\s*<!-- Conservators Partnership Notice)/;

  if (upcomingPattern.test(eventsHtml)) {
    const cardsHtml = events.map((ev, idx) => {
      const title = escapeHtml(ev.title);
      const category = escapeHtml(ev.category || 'Conservation');
      const hostBadge = ev.host_badge ? ` &bull; ${escapeHtml(ev.host_badge)}` : '';
      const { monthShort, dayTwoDigit, fullWeekdayDate } = formatEventDateParts(ev.date);
      const time = escapeHtml(ev.time || '10:00am – 12:00 noon').replace(/–/g, '&ndash;');
      const location = escapeHtml(ev.location || 'Tunbridge Wells & Rusthall Commons');
      const description = escapeHtml(ev.description || '');
      const bookingUrl = (ev.booking_url || 'contact.html').trim();
      const isExternal = /^https?:\/\//i.test(bookingUrl);
      const targetAttrs = isExternal ? ' target="_blank" rel="noopener"' : '';
      const rawLabel = (ev.booking_label || 'Event Details →').replace(/→/g, '&rarr;');
      const safeLabel = escapeHtml(ev.booking_label || 'Event Details').replace(/→/g, '&rarr;');
      const finalLabel = /&rarr;$/.test(safeLabel) ? safeLabel : (rawLabel.includes('&rarr;') ? safeLabel : `${safeLabel} &rarr;`);
      const isPrimary = /book|eventbrite/i.test(`${ev.booking_label || ''} ${bookingUrl}`);
      const btnClass = isPrimary ? 'btn-primary' : 'btn-secondary';
      const imgPriority = idx === 0 ? 'fetchpriority="high"' : 'loading="lazy"';

      return `          <!-- Event: ${title} (${ev.date}) -->
          <article class="nt-event-item event-card" data-event-date="${escapeHtml(ev.date)}">
            <div class="nt-event-media">
              <img src="${escapeHtml(ev.resolvedImage)}" alt="${title}" width="240" height="240" ${imgPriority} decoding="async">
              <div class="nt-event-date-overlay">
                <span class="event-month">${escapeHtml(monthShort)}</span>
                <span class="event-day">${escapeHtml(dayTwoDigit)}</span>
              </div>
            </div>
            <div class="nt-event-details">
              <span class="nt-tag" style="background: var(--nt-green-deep); color: #ffffff; margin-bottom: 0.35rem;">
                ${category}${hostBadge}
              </span>
              <h3>${title}</h3>
              <div class="nt-event-meta">
                <span>🗓️ ${escapeHtml(fullWeekdayDate)}</span> &bull; <span>⏰ ${time}</span> &bull; <span>📍 ${location}</span>
              </div>
              <p style="color: var(--nt-muted); font-size: 0.95rem; margin: 0.35rem 0 0 0;">
                ${description}
              </p>
            </div>
            <div class="nt-event-action">
              <a href="${escapeHtml(bookingUrl)}"${targetAttrs} class="btn ${btnClass} btn-sm" style="white-space: nowrap;">${finalLabel}</a>
            </div>
          </article>`;
    }).join('\n\n');

    eventsHtml = eventsHtml.replace(upcomingPattern, `$1\n\n${cardsHtml}\n\n        $2`);
    fs.writeFileSync(eventsHtmlPath, eventsHtml, 'utf8');
    console.log(`[Build] Successfully compiled ${events.length} events into events.html`);
  }
}

// -------------------------------------------------------------
// 8. SITE SETTINGS & DIRECT DEBIT COMPILER (data/site-config.json)
// -------------------------------------------------------------
function buildSiteSettings() {
  const configPath = path.join(rootDir, 'data/site-config.json');
  if (!fs.existsSync(configPath)) return;

  const config = JSON.parse(fs.readFileSync(configPath, 'utf8'));

  // 1. Synchronise Top Notice / Emergency Banner across subpages & generated news articles
  if (config.notice_banner) {
    const nb = config.notice_banner;
    const subpages = [
      'campaign.html',
      'explore.html',
      'news.html',
      'events.html',
      'support-us.html',
      'about.html',
      'contact.html',
      'legacy.html',
      'membership-details.html'
    ];
    const newsHtmlDir = path.join(rootDir, 'news');
    if (fs.existsSync(newsHtmlDir)) {
      for (const f of fs.readdirSync(newsHtmlDir)) {
        if (f.endsWith('.html') && f !== 'article-template.html') {
          subpages.push(path.join('news', f));
        }
      }
    }

    const bannerPattern = /<!-- Urgent Top Announcement Bar -->\s*<aside class="urgent-notice-bar"[\s\S]*?<\/aside>/;
    for (const relFile of subpages) {
      const fullPath = path.join(rootDir, relFile);
      if (!fs.existsSync(fullPath)) continue;
      const original = fs.readFileSync(fullPath, 'utf8');
      if (!bannerPattern.test(original)) continue;

      const isSubdir = relFile.includes('/') || relFile.includes(path.sep);
      const rawUrl = (nb.link_url || 'campaign.html#pledge').trim();
      const resolvedUrl = (!isSubdir || /^https?:\/\/|^\//i.test(rawUrl) || rawUrl.startsWith('../'))
        ? rawUrl
        : `../${rawUrl}`;
      const badge = escapeHtml(nb.badge || 'COMMONS SALE NOTICE');
      const message = escapeHtml(nb.message || '');
      const linkText = escapeHtml(nb.link_text || 'Read bid details & pledge support →').replace(/→/g, '&rarr;');

      const replacement = nb.enabled === false
        ? `<!-- Urgent Top Announcement Bar -->\n  <aside class="urgent-notice-bar" role="region" aria-label="Campaign Notice" style="display: none;">\n  </aside>`
        : `<!-- Urgent Top Announcement Bar -->
  <aside class="urgent-notice-bar" role="region" aria-label="Campaign Notice">
    <div class="urgent-notice-content">
      <span class="urgent-tag">${badge}</span>
      <span class="urgent-text">${message}</span>
      <a href="${escapeHtml(resolvedUrl)}" class="urgent-link">${linkText}</a>
    </div>
  </aside>`;

      const updated = original.replace(bannerPattern, replacement);
      if (updated !== original) {
        fs.writeFileSync(fullPath, updated, 'utf8');
      }
    }
  }

  // 2. Synchronise Membership Direct Debit Prices & GoCardless URLs on support-us.html
  const supportPath = path.join(rootDir, 'support-us.html');
  if (config.membership && fs.existsSync(supportPath)) {
    let html = fs.readFileSync(supportPath, 'utf8');
    const original = html;

    if (config.membership.individual) {
      const ind = config.membership.individual;
      const currency = ind.currency || '£';
      const price = ind.price != null ? ind.price : 10;
      const period = ind.period || 'year';
      const title = escapeHtml(ind.title || 'Individual Member');
      const url = escapeHtml(ind.url || 'https://pay.gocardless.com/BRT00035S4J5CTW');

      html = html.replace(
        /(<!-- Tier 1: Individual -->[\s\S]*?<div class="tier-name">)[^<]*(<\/div>\s*<div class="tier-price">)[\s\S]*?(<\/div>[\s\S]*?<a href=")[^"]*("[\s\S]*?data-gocardless-url=")[^"]*(" data-plan="individual"[\s\S]*?>\s*)[\s\S]*?(\s*<\/a>)/,
        `$1${title}$2${escapeHtml(currency)}${price} <span>/ ${escapeHtml(period)}</span>$3${url}$4${url}$5Join via Direct Debit (&pound;${price}/yr) &rarr;$6`
      );
    }

    if (config.membership.family) {
      const fam = config.membership.family;
      const currency = fam.currency || '£';
      const price = fam.price != null ? fam.price : 20;
      const period = fam.period || 'year';
      const title = escapeHtml(fam.title || 'Family / Household');
      const url = escapeHtml(fam.url || 'https://pay.gocardless.com/BRT0003629VSFKA');

      html = html.replace(
        /(<!-- Tier 2: Family -->[\s\S]*?<div class="tier-name">)[^<]*(<\/div>\s*<div class="tier-price">)[\s\S]*?(<\/div>[\s\S]*?<a href=")[^"]*("[\s\S]*?data-gocardless-url=")[^"]*(" data-plan="household"[\s\S]*?>\s*)[\s\S]*?(\s*<\/a>)/,
        `$1${title}$2${escapeHtml(currency)}${price} <span>/ ${escapeHtml(period)}</span>$3${url}$4${url}$5Join via Direct Debit (&pound;${price}/yr) &rarr;$6`
      );
    }

    if (html !== original) {
      fs.writeFileSync(supportPath, html, 'utf8');
    }
  }

  console.log('[Build] Successfully synchronised data/site-config.json across site pages');
}

// -------------------------------------------------------------
// EXECUTE ALL PAGE COMPILERS
// -------------------------------------------------------------
function buildAll() {
  console.log('--- Building Friends of the Commons Static Pages ---');
  buildHomePage();
  buildCampaignPage();
  buildAboutPage();
  buildSupportPage();
  buildContactPage();
  buildNewsPages();
  buildEventsPage();
  buildSiteSettings();
  minifyAll();
  console.log('--- Build Finished Successfully ---');
}

buildAll();
