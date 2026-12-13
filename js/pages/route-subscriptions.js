import { renderShell } from '../components/shell.js';
import { escapeHTML } from '../services/supabase.js';
import affiliateLinks from '../../data/affiliate-links.json';

renderShell('subscriptions', 'Free tools & links', 'GameVault content is free. Sign in only for private and account-specific community features.');

const root = document.querySelector('#page-content');

function trustedAffiliateURL(value) {
  try {
    const url = new URL(String(value || ''));
    if (url.protocol !== 'https:' || !url.hostname.includes('.') || url.username || url.password) return null;
    return url.href;
  } catch {
    return null;
  }
}

function renderAffiliateLinks() {
  const partners = Array.isArray(affiliateLinks)
    ? affiliateLinks.filter((item) => item && item.enabled === true && trustedAffiliateURL(item.url))
    : [];

  if (!partners.length) {
    return '<div class="gv-affiliate-empty" role="status"><span class="gv-affiliate-empty-icon" aria-hidden="true">↗</span><div><h3>No partner links are active yet</h3><p>Affiliate offers will appear here after GameVault joins a partner program and adds its approved tracking URL. Nothing is linked or being tracked from this page yet.</p></div></div>';
  }

  return '<div class="gv-affiliate-grid">' + partners.map((item) => {
    const url = trustedAffiliateURL(item.url);
    return '<article class="gv-affiliate-card"><p class="eyebrow">AFFILIATE LINK · ' + escapeHTML(item.category || 'PARTNER OFFER') + '</p>' +
      '<h3>' + escapeHTML(item.title || 'Partner offer') + '</h3>' +
      '<p>' + escapeHTML(item.description || '') + '</p>' +
      '<a class="btn" href="' + escapeHTML(url) + '" target="_blank" rel="sponsored nofollow noopener noreferrer">' + escapeHTML(item.action || 'Visit partner') + ' <span aria-hidden="true">↗</span></a></article>';
  }).join('') + '</div>';
}

function render() {
  root.innerHTML =
    '<section class="gv-subscription-hero gv-free-hero"><div class="gv-subscription-hero-copy"><p class="eyebrow">GAMEVAULT · FREE COMMUNITY</p><h2>Every GameVault feature is free to use.</h2><p>Browse guides, games, public community pages, and map previews without paying. A free account unlocks personal and interactive tools; private spaces still follow their access and invitation rules.</p><div class="gv-subscription-actions"><a class="btn btn-primary" href="/games/index.html">Explore GTA VI</a><a class="btn" href="/pages/maps.html">Open the maps</a></div></div><div class="gv-subscription-signal gv-free-signal"><span class="gv-signal-ring"></span><strong>FREE</strong><small>ALL FEATURES</small><i>No paid tiers</i></div></section>' +
    '<section class="gv-access-model surface surface-pad"><div class="home-section-heading"><div><p class="eyebrow">SIMPLE ACCESS</p><h2>What requires an account?</h2></div></div><div class="gv-access-grid">' +
      '<article><span class="gv-access-label">FREE · NO ACCOUNT</span><h3>Browse the community</h3><p>Read public GameVault pages, game guides, community listings, public posts, and map previews.</p><a href="/pages/explore.html">Explore GameVault ↗</a></article>' +
      '<article><span class="gv-access-label">FREE ACCOUNT</span><h3>Use your personal tools</h3><p>Sign in to post and reply, join communities, save your game history, message people, manage your profile, and submit media or map notes.</p><a href="/pages/signup.html">Create a free account ↗</a></article>' +
      '<article><span class="gv-access-label">PRIVATE · ACCOUNT + PERMISSION</span><h3>Keep private spaces private</h3><p>Private profiles, messages, saved progress, and invite-only communities remain available only to their owner or authorized members. Access depends on account permissions, never a paid plan.</p><a href="/pages/help.html">Read safety and privacy help ↗</a></article>' +
    '</div><p class="gv-access-footnote">GameVault does not require a subscription, purchase, or paid add-on for content or features. Sign-in is used to protect account-owned data and community actions.</p></section>' +
    '<section class="gv-membership-section gv-affiliate-section" id="partners"><div class="home-section-heading"><div><p class="eyebrow">OPTIONAL PARTNER LINKS</p><h2>Recommended gaming tools</h2><p>These links may help support GameVault while keeping every feature free.</p></div><span class="gv-section-note">Optional · never required</span></div>' +
      '<aside class="gv-affiliate-disclosure"><strong>Affiliate disclosure</strong><p>If an active link is marked as an affiliate link, GameVault may earn a commission when you buy through it, at no extra cost to you. Partner links never unlock content, change recommendations, or affect account access.</p></aside>' +
      renderAffiliateLinks() +
    '</section>' +
    '<section class="gv-subscription-map-note gv-free-map-note"><div><p class="eyebrow">FREE COMMUNITY TOOLS</p><h2>Plan, explore, and share at no charge.</h2><p>Community maps, player-entered guides, and account tools remain free. Private submissions and personal records stay protected by sign-in and the platform’s access rules.</p></div><a class="btn btn-primary" href="/pages/maps.html#live-maps">Open community maps ↗</a></section>';
}

render();
