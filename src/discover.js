import { topics, parseTopicPath } from './route-data.js';
import { esc } from './utils.js';

export const topicRoute = parseTopicPath;

const referenceButtons = refs => refs.map(([surah, ayah]) => `<button type="button" data-open-verse="${surah}:${ayah}" aria-label="Read Quran ${surah}:${ayah} in context">QURAN ${surah}:${ayah} <span>↗</span></button>`).join('');

function topicCard(topic, index) {
  return `<article class="topic-card discover-topic-card" data-topic-card="${esc(topic.slug)}">
    <div class="topic-top"><span>${String(index + 1).padStart(2, '0')} / A PATH TO REFLECTION</span><span>✧</span></div>
    <div class="topic-card-heading"><div><h2>${esc(topic.name)}<em>.</em></h2><p>${esc(topic.subtitle)}</p></div><span class="topic-arabic" lang="ar" dir="rtl">${esc(topic.arabic)}</span></div>
    <p class="topic-description">${esc(topic.description)}</p>
    <div class="topic-refs">${referenceButtons(topic.refs)}</div>
    <a class="topic-open" href="/topics/${esc(topic.slug)}" aria-label="Explore ${esc(topic.name)}">Explore this theme <span>↗</span></a>
  </article>`;
}

function landingView() {
  return `<main class="space-page section discover-page" id="discover-root">
    <div class="space-intro discover-intro"><div class="eyebrow">EXPLORE WITH INTENTION <span>✦</span></div><h1>Find a little <em>guidance.</em></h1><p>Begin with a theme and explore selected Quran references. Open each verse in context, or follow the theme to a calmer reading path.</p><div class="discover-meta"><span>${topics.length} REFLECTION THEMES</span><span>QURAN · CONTEXT · REFLECTION</span></div></div>
    <div class="topics-grid discover-topics-grid">${topics.map(topicCard).join('')}</div>
    <div class="topic-disclaimer discover-note"><span>✳</span><p>These are starting points for reflection, not exhaustive subject classifications. Read the surrounding verses for context and consult a qualified scholar for religious rulings.</p><a href="/quran/search">Search the Quran instead ↗</a></div>
  </main>`;
}

function topicView(topic) {
  const index = topics.findIndex(item => item.slug === topic.slug);
  const next = topics[(index + 1) % topics.length];
  return `<main class="space-page section discover-page topic-detail-page" id="discover-root">
    <a class="back-link" href="/topics">← All reflection themes</a>
    <div class="topic-detail-hero"><div><div class="eyebrow">${String(index + 1).padStart(2, '0')} / DISCOVER <span>✦</span></div><h1>${esc(topic.name)}<em>.</em></h1><p>${esc(topic.subtitle)}</p></div><span class="topic-detail-arabic" lang="ar" dir="rtl">${esc(topic.arabic)}</span></div>
    <div class="topic-detail-layout"><section class="topic-detail-copy"><p class="topic-lead">${esc(topic.description)}</p><div class="reflection-prompt"><span>✧</span><div><div class="eyebrow">A MOMENT TO REFLECT</div><p>${esc(topic.reflection)}</p></div></div><div class="topic-refs topic-detail-refs">${referenceButtons(topic.refs)}</div></section><aside class="topic-detail-aside"><span class="topic-aside-mark">۞</span><h2>Read in <em>context.</em></h2><p>Each reference opens the Quran reader at the exact verse, with the surrounding surah still available.</p><a class="gold-button" href="/quran/read">Open the Quran <span>↗</span></a></aside></div>
    <div class="topic-next"><span>NEXT THEME</span><a href="/topics/${esc(next.slug)}">${esc(next.name)} <span>↗</span></a></div>
  </main>`;
}

export function discoverView(route) {
  return route.kind === 'topic' ? topicView(route.topic) : landingView();
}
