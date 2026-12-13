import { mountPage } from './runtime.js';
import { supabase, SUPABASE_CONFIGURED, getOptionalUser, escapeHTML } from '../services/supabase.js';
import { icon } from '../components/icons.js';

const migration = 'supabase/migrations/20261202185638_gta_vi_relationship_entries.sql';
const labels = {
  'story-choice': 'Story choice', 'mission-outcome': 'Mission outcome',
  'shared-activity': 'Shared activity', dialogue: 'Dialogue',
  communication: 'Calls & messages', 'time-together': 'Time together', teamwork: 'Teamwork',
  'relationship-status': 'Relationship status', 'ending-observation': 'Ending observation', theory: 'Theory'
};
const areas = {
  dialogue: 'Dialogue', 'shared-activity': 'Shared activity', mission: 'Mission', trust: 'Trust',
  conflict: 'Conflict', availability: 'Activity or mission availability', 'story-branch': 'Story branch',
  'ending-clue': 'Ending clue', 'no-visible-change': 'No visible change', unclear: 'Unclear'
};
const impacts = { positive: 'Positive', negative: 'Negative', 'no-visible-change': 'No visible change', unclear: 'Unclear' };
const confidenceLabels = { 'directly-observed': 'Directly observed', repeatable: 'Seen more than once', tentative: 'Tentative', unsure: 'Unsure' };
const migrationError = (error) => error?.code === '42P01' || error?.code === 'PGRST205';

function notice(title, text, extra = '') {
  return `<section class="state info"><h3>${escapeHTML(title)}</h3><p>${escapeHTML(text)}</p>${extra}</section>`;
}

function optionList(values, selected) {
  return Object.entries(values).map(([value, label]) => `<option value="${value}" ${selected === value ? 'selected' : ''}>${label}</option>`).join('');
}

function entryCard(item, includeSpoilers) {
  if (item.contains_spoilers && !includeSpoilers) return '';
  const body = `<div class="gv-rel-entry-body"><div class="gv-rel-entry-grid"><div><small>What happened</small><p>${escapeHTML(item.decision_note || 'Not recorded')}</p></div><div><small>What you noticed afterward</small><p>${escapeHTML(item.observed_effect || 'No effect note recorded')}</p></div></div><p class="gv-rel-entry-tags"><span class="pill">${escapeHTML(areas[item.effect_area] || 'Unclear')}</span><span class="pill">${escapeHTML(impacts[item.impact] || 'Unclear impact')}</span><span class="pill">${escapeHTML(confidenceLabels[item.confidence] || 'Unsure')}</span>${item.relationship_state ? `<span class="pill">State: ${escapeHTML(item.relationship_state)}</span>` : ''}</p>${item.source_url ? `<a class="gv-rel-source" href="${escapeHTML(item.source_url)}" target="_blank" rel="noopener noreferrer">Open player-provided source ${icon('external-link')}</a>` : ''}</div>`;
  const spoiler = item.contains_spoilers ? `<details class="gv-rel-spoiler"><summary><span class="gv-rel-spoiler-label">Spoiler · reveal entry</span><strong>${escapeHTML(item.title)}</strong><small>${escapeHTML(item.chapter_label || item.playthrough_label)}</small></summary>${body}</details>` : `<div class="gv-rel-entry-body">${body.replace('<div class="gv-rel-entry-body">', '').replace(/<\/div>$/, '')}</div>`;
  return `<article class="gv-rel-entry" data-entry-id="${escapeHTML(item.id)}"><header class="gv-rel-entry-head"><div><p class="eyebrow">${escapeHTML(labels[item.entry_type] || item.entry_type)} · ${escapeHTML(item.character_focus || 'Jason & Lucia')}</p>${item.contains_spoilers ? '' : `<h3>${escapeHTML(item.title)}</h3>`}<small>${escapeHTML(item.playthrough_label)}${item.chapter_label ? ` · ${escapeHTML(item.chapter_label)}` : ''} · ${new Date(item.updated_at || item.created_at).toLocaleDateString()}</small></div><div class="gv-rel-actions"><button class="btn gv-rel-edit" type="button" data-edit="${escapeHTML(item.id)}" aria-label="Edit ${escapeHTML(item.contains_spoilers ? 'spoiler entry' : item.title)}">Edit</button><button class="btn gv-rel-delete" type="button" data-delete="${escapeHTML(item.id)}" aria-label="Delete ${escapeHTML(item.contains_spoilers ? 'spoiler entry' : item.title)}">Delete</button></div></header>${spoiler}</article>`;
}

mountPage({
  page: 'relationships', title: 'Relationship journal',
  description: 'Explore your own playthrough observations about Jason and Lucia, choices, relationship dynamics, and possible story effects.',
  backend: false,
  run: async ({ root }) => {
    root.innerHTML = `<section class="gv-rel-intro"><div><p class="eyebrow">GTA VI · PRIVATE PLAYTHROUGH NOTES</p><h2>Track the choices. Record what changes.</h2><p>This is a flexible journal for moments involving Jason and Lucia: decisions, calls and messages, time together, teamwork, mission outcomes, trust or conflict, and ending clues. Your notes are personal observations, and a theory stays labelled as a theory.</p><div class="gv-rel-actions"><a class="btn btn-primary" href="https://www.rockstargames.com/VI" target="_blank" rel="noopener noreferrer">Official GTA VI page ${icon('external-link')}</a><a class="btn" href="/games/grand-theft-auto-vi/">GTA VI hub ${icon('arrow-right')}</a><a class="btn" href="/pages/maps.html">Leonida map room ${icon('maps')}</a></div></div><div class="gv-rel-mark" aria-hidden="true">${icon('heart')}</div></section><section class="gv-rel-confirmed"><p class="eyebrow">SPOILER-LIGHT · DEVELOPER INTERVIEW</p><h2>What Rockstar has confirmed</h2><div class="gv-rel-confirmed-grid"><article><strong>The romance is optional</strong><p>Players can engage with the relationship or leave Jason and Lucia as partners in crime.</p></article><article><strong>It can shape the story</strong><p>Spending time together can nurture their relationship, and how it develops has a bearing on their story.</p></article><article><strong>No romance-only gameplay bonus</strong><p>The developer described no specific gameplay benefit for choosing romance; the pair still work together and have each other’s backs.</p></article></div><a class="gv-rel-source" href="https://www.ign.com/articles/gta-6-the-big-interview" target="_blank" rel="noopener noreferrer">Read the IGN interview with Rockstar North’s Rob Nelson ${icon('external-link')}</a></section><section class="gv-rel-boundary"><strong>Your journal records your playthrough, not game telemetry.</strong><span>GameVault cannot read your save or see its private relationship value. Keep your own observations separate from confirmed details, and mark unverified outcomes as theories. Entries are private to the signed-in account that created them.</span></section><div id="gv-rel-workspace">${SUPABASE_CONFIGURED ? '<div class="state loading">Checking your private journal…</div>' : notice('Backend not configured', 'Set the Supabase URL and public publishable key, then apply the GameVault migrations. No sample entries are shown.')}</div>`;
    const workspace = root.querySelector('#gv-rel-workspace');
    if (!SUPABASE_CONFIGURED || !supabase) return;

    try {
      const auth = await getOptionalUser();
      if (auth.error) throw auth.error;
      if (!auth.data.user) {
        workspace.innerHTML = notice('Sign in to use your private journal', 'Relationship entries are attached to your account and are never displayed as community facts.', '<a class="btn btn-primary" href="/pages/login.html?next=%2Fpages%2Frelationships.html">Sign in</a> <a class="btn" href="/pages/signup.html">Create account</a>');
        return;
      }
      const user = auth.data.user;
      const gameResult = await supabase.from('games').select('id,slug,title').eq('slug', 'grand-theft-auto-vi').maybeSingle();
      if (gameResult.error) throw gameResult.error;
      if (!gameResult.data) {
        workspace.innerHTML = notice('GTA VI catalog setup needed', 'The connected database does not yet contain the GTA VI catalog row. Apply the catalog seed, then refresh this page.');
        return;
      }
      const loaded = await supabase.from('gta_vi_relationship_entries').select('*').eq('user_id', user.id).eq('game_id', gameResult.data.id).order('updated_at', { ascending: false });
      if (loaded.error) {
        workspace.innerHTML = migrationError(loaded.error)
          ? notice('Relationship journal migration needed', 'Apply this reviewed migration in your Supabase project to enable the private journal. The page does not fall back to browser storage.', `<code>${migration}</code>`)
          : notice('Your journal could not load', loaded.error.message, '<button class="btn" type="button" onclick="location.reload()">Try again</button>');
        return;
      }

      workspace.innerHTML = `<section class="gv-rel-stats" aria-label="Your journal summary"><div><strong id="gv-rel-total">0</strong><span>Personal entries</span></div><div><strong id="gv-rel-observed">0</strong><span>Direct observations</span></div><div><strong id="gv-rel-theories">0</strong><span>Theories, kept separate</span></div></section><section class="surface gv-rel-editor" id="gv-rel-editor"><div class="home-section-heading"><div><p class="eyebrow">YOUR PRIVATE LOG</p><h2 id="gv-rel-form-heading">Record a moment</h2><p class="muted">Compare playthroughs by giving each one a label, then note a choice and the effect you observed.</p></div><span class="pill">Only you can read these entries</span></div><form class="gv-rel-form" id="gv-rel-form"><input type="hidden" name="id"><label class="field-wrap">Entry title<input class="field" name="title" maxlength="140" required placeholder="A short name for the moment"></label><label class="field-wrap">Observation type<select class="select" name="entry_type" required>${optionList(labels, 'story-choice')}</select></label><label class="field-wrap">Character focus<input class="field" name="character_focus" maxlength="80" value="Jason & Lucia" required placeholder="Jason & Lucia"></label><label class="field-wrap">Playthrough label<input class="field" name="playthrough_label" maxlength="60" value="Main playthrough" required placeholder="Main playthrough"></label><label class="field-wrap">Chapter or mission<input class="field" name="chapter_label" maxlength="100" placeholder="Optional"></label><label class="field-wrap">Relationship state you observed<input class="field" name="relationship_state" maxlength="80" placeholder="Your own wording; optional"></label><label class="field-wrap gv-rel-wide">Choice, action, or context<textarea class="textarea" name="decision_note" maxlength="1200" placeholder="What did you do, choose, or notice?" required></textarea></label><label class="field-wrap gv-rel-wide">Effect you noticed afterward<textarea class="textarea" name="observed_effect" maxlength="1600" placeholder="Dialogue, activity, mission, trust, conflict, story path, or no visible change. Mark uncertainty honestly."></textarea></label><label class="field-wrap">Effect area<select class="select" name="effect_area">${optionList(areas, 'unclear')}</select></label><label class="field-wrap">Observed impact<select class="select" name="impact">${optionList(impacts, 'unclear')}</select></label><label class="field-wrap">Confidence<select class="select" name="confidence">${optionList(confidenceLabels, 'unsure')}</select></label><label class="field-wrap">Optional source link<input class="field" name="source_url" type="url" inputmode="url" placeholder="https://…"></label><label class="check-line gv-rel-wide"><input type="checkbox" name="contains_spoilers"> This entry contains story spoilers</label><div class="gv-rel-form-actions gv-rel-wide"><div id="gv-rel-feedback" role="status" aria-live="polite"></div><button class="btn btn-primary" type="submit">Save private entry ${icon('check')}</button><button class="btn" type="button" id="gv-rel-cancel" hidden>Cancel edit</button></div></form></section><section class="surface gv-rel-compare"><div class="home-section-heading"><div><p class="eyebrow">PLAYTHROUGH COMPARISON</p><h2>Compare your own paths</h2><p class="muted">This compares only your saved notes; it does not prove that a choice caused a game outcome.</p></div></div><div class="gv-rel-compare-controls"><label class="field-wrap">First playthrough<select class="select" id="gv-rel-compare-a"><option value="">Choose a playthrough</option></select></label><label class="field-wrap">Second playthrough<select class="select" id="gv-rel-compare-b"><option value="">Choose a playthrough</option></select></label><button class="btn btn-primary" type="button" id="gv-rel-compare-button">Compare notes</button></div><div id="gv-rel-comparison" class="gv-rel-comparison" role="status">Add notes under two different playthrough labels to compare them.</div></section><section class="gv-rel-list-section"><div class="home-section-heading"><div><p class="eyebrow">YOUR PLAYTHROUGH TIMELINE</p><h2>What you’ve recorded</h2><p class="muted">Counts are summaries of your own saved entries. They do not represent official game stats.</p></div><div class="gv-rel-list-tools"><label class="check-line"><input type="checkbox" id="gv-rel-show-spoilers"> Include spoiler entries</label><button class="btn" type="button" id="gv-rel-export">Export my notes ${icon('download')}</button></div></div><div class="gv-rel-filter-bar"><label class="field-wrap">Search notes<input class="field" id="gv-rel-search" type="search" placeholder="Choice, effect, mission…"></label><label class="field-wrap">Observation<select class="select" id="gv-rel-type-filter"><option value="all">All types</option>${optionList(labels, '')}</select></label><label class="field-wrap">Playthrough<select class="select" id="gv-rel-playthrough-filter"><option value="all">All playthroughs</option></select></label></div><div id="gv-rel-list" class="gv-rel-list"></div></section><section class="surface gv-rel-ideas"><h2 class="section-title">Track the whole relationship arc</h2><div class="gv-rel-idea-grid"><article><strong>Choices & consequences</strong><p>Connect a decision with an observed conversation, activity, mission, or change in tone.</p></article><article><strong>Different playthroughs</strong><p>Use labels such as “first run” or “alternate choice” to compare what you personally saw.</p></article><article><strong>Trust, tension & teamwork</strong><p>Describe the dynamic in your own words. GameVault does not invent a hidden relationship score.</p></article><article><strong>Branches & endings</strong><p>Record a possible clue or outcome and choose “Theory” until you can support it with a source or repeatable observation.</p></article></div></section>`;

      const form = workspace.querySelector('#gv-rel-form');
      const list = workspace.querySelector('#gv-rel-list');
      const feedback = workspace.querySelector('#gv-rel-feedback');
      const spoilerToggle = workspace.querySelector('#gv-rel-show-spoilers');
      const searchInput = workspace.querySelector('#gv-rel-search');
      const typeFilter = workspace.querySelector('#gv-rel-type-filter');
      const playthroughFilter = workspace.querySelector('#gv-rel-playthrough-filter');
      const compareA = workspace.querySelector('#gv-rel-compare-a');
      const compareB = workspace.querySelector('#gv-rel-compare-b');
      const comparison = workspace.querySelector('#gv-rel-comparison');
      let entries = loaded.data || [];
      const renderComparison = () => {
        const first = compareA.value, second = compareB.value;
        if (!first || !second || first === second) {
          comparison.innerHTML = '<div class="state">Choose two different playthrough labels to compare your notes.</div>';
          return;
        }
        const side = (label) => {
          const rows = entries.filter((item) => item.playthrough_label === label && (spoilerToggle.checked || !item.contains_spoilers))
            .sort((a, b) => String(a.chapter_label || '').localeCompare(String(b.chapter_label || '')));
          const content = rows.length ? rows.map((item) => item.contains_spoilers
            ? `<details class="gv-rel-compare-note"><summary>Spoiler note · ${escapeHTML(item.chapter_label || 'No chapter label')}</summary><strong>${escapeHTML(item.title)}</strong><p>${escapeHTML(item.decision_note || 'No choice note')}</p><p>${escapeHTML(item.observed_effect || 'No effect note')}</p></details>`
            : `<article class="gv-rel-compare-note"><small>${escapeHTML(item.chapter_label || 'No chapter label')} · ${escapeHTML(labels[item.entry_type] || item.entry_type)}</small><strong>${escapeHTML(item.title)}</strong><p>${escapeHTML(item.decision_note || 'No choice note')}</p><p>${escapeHTML(item.observed_effect || 'No effect note')}</p><span class="pill">${escapeHTML(areas[item.effect_area] || 'Unclear')}</span></article>`).join('')
            : '<div class="state">No visible notes in this playthrough with the current spoiler setting.</div>';
          return `<section class="gv-rel-compare-side"><h3>${escapeHTML(label)}</h3>${content}</section>`;
        };
        comparison.innerHTML = `<div class="gv-rel-compare-grid">${side(first)}${side(second)}</div><p class="muted tiny">These are your personal notes. Similar or different observations do not establish an official mechanic or cause.</p>`;
      };
      const render = () => {
        workspace.querySelector('#gv-rel-total').textContent = String(entries.length);
        workspace.querySelector('#gv-rel-observed').textContent = String(entries.filter((item) => item.confidence === 'directly-observed' || item.confidence === 'repeatable').length);
        workspace.querySelector('#gv-rel-theories').textContent = String(entries.filter((item) => item.entry_type === 'theory').length);
        const playthroughs = [...new Set(entries.map((item) => item.playthrough_label).filter(Boolean))].sort();
        const previousFilter = playthroughFilter.value, previousA = compareA.value, previousB = compareB.value;
        playthroughFilter.innerHTML = '<option value="all">All playthroughs</option>' + playthroughs.map((label) => `<option value="${escapeHTML(label)}">${escapeHTML(label)}</option>`).join('');
        const compareOptions = '<option value="">Choose a playthrough</option>' + playthroughs.map((label) => `<option value="${escapeHTML(label)}">${escapeHTML(label)}</option>`).join('');
        compareA.innerHTML = compareOptions; compareB.innerHTML = compareOptions;
        if (playthroughs.includes(previousFilter)) playthroughFilter.value = previousFilter;
        compareA.value = playthroughs.includes(previousA) ? previousA : playthroughs[0] || '';
        compareB.value = playthroughs.includes(previousB) && previousB !== compareA.value ? previousB : playthroughs.find((label) => label !== compareA.value) || '';
        const search = searchInput.value.trim().toLowerCase();
        const filtered = entries.filter((item) => (spoilerToggle.checked || !item.contains_spoilers) &&
          (typeFilter.value === 'all' || item.entry_type === typeFilter.value) &&
          (playthroughFilter.value === 'all' || item.playthrough_label === playthroughFilter.value) &&
          (!search || [item.title, item.chapter_label, item.character_focus, item.decision_note, item.observed_effect, item.relationship_state].join(' ').toLowerCase().includes(search)));
        const cards = filtered.map((item) => entryCard(item, spoilerToggle.checked)).filter(Boolean);
        list.innerHTML = cards.length ? cards.join('') : `<div class="state gv-rel-empty"><h3>${entries.length ? 'No matching entries' : 'Your timeline is ready'}</h3><p>${entries.length ? 'Adjust your filters, or turn on “Include spoiler entries” to check for hidden notes.' : 'Save your first observation above. GameVault will only show entries you create.'}</p></div>`;
        renderComparison();
        list.querySelectorAll('[data-edit]').forEach((button) => button.addEventListener('click', () => {
          const item = entries.find((entry) => entry.id === button.dataset.edit);
          if (!item) return;
          for (const [key, value] of Object.entries(item)) if (form.elements.namedItem(key)) form.elements.namedItem(key).value = value ?? '';
          form.elements.contains_spoilers.checked = Boolean(item.contains_spoilers);
          workspace.querySelector('#gv-rel-form-heading').textContent = 'Edit your entry';
          workspace.querySelector('#gv-rel-cancel').hidden = false;
          workspace.querySelector('#gv-rel-editor').scrollIntoView({ behavior: 'smooth', block: 'start' });
        }));
        list.querySelectorAll('[data-delete]').forEach((button) => button.addEventListener('click', async () => {
          const item = entries.find((entry) => entry.id === button.dataset.delete);
          if (!item || !window.confirm('Delete this private journal entry? This cannot be undone.')) return;
          button.disabled = true;
          const result = await supabase.from('gta_vi_relationship_entries').delete().eq('id', item.id).eq('user_id', user.id).select('id').maybeSingle();
          if (result.error) { feedback.textContent = `Delete failed: ${result.error.message}`; feedback.className = 'state error'; button.disabled = false; return; }
          entries = entries.filter((entry) => entry.id !== item.id);
          feedback.textContent = 'Entry deleted.'; feedback.className = 'state success'; render();
        }));
      };
      render();
      spoilerToggle.addEventListener('change', render);
      searchInput.addEventListener('input', render);
      typeFilter.addEventListener('change', render);
      playthroughFilter.addEventListener('change', render);
      compareA.addEventListener('change', renderComparison);
      compareB.addEventListener('change', renderComparison);
      workspace.querySelector('#gv-rel-compare-button').addEventListener('click', renderComparison);
      workspace.querySelector('#gv-rel-cancel').addEventListener('click', () => {
        form.reset(); form.elements.playthrough_label.value = 'Main playthrough'; form.elements.character_focus.value = 'Jason & Lucia';
        form.querySelector('[name="id"]').value = ''; workspace.querySelector('#gv-rel-form-heading').textContent = 'Record a moment';
        workspace.querySelector('#gv-rel-cancel').hidden = true; feedback.textContent = ''; feedback.className = '';
      });
      workspace.querySelector('#gv-rel-export').addEventListener('click', () => {
        const blob = new Blob([JSON.stringify(entries, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob); const link = document.createElement('a');
        link.href = url; link.download = 'gamevault-gta-vi-relationship-journal.json'; link.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
      });
      form.addEventListener('submit', async (event) => {
        event.preventDefault();
        const data = new FormData(form);
        const sourceUrl = String(data.get('source_url') || '').trim();
        if (sourceUrl && !/^https:\/\//i.test(sourceUrl)) { feedback.textContent = 'Source links must use HTTPS.'; feedback.className = 'state error'; return; }
        const id = String(data.get('id') || '');
        const payload = {
          user_id: user.id, game_id: gameResult.data.id,
          title: String(data.get('title') || '').trim(), entry_type: data.get('entry_type'),
          character_focus: String(data.get('character_focus') || 'Jason & Lucia').trim(),
          playthrough_label: String(data.get('playthrough_label') || 'Main playthrough').trim(),
          chapter_label: String(data.get('chapter_label') || '').trim(),
          relationship_state: String(data.get('relationship_state') || '').trim(),
          decision_note: String(data.get('decision_note') || '').trim(),
          observed_effect: String(data.get('observed_effect') || '').trim(),
          effect_area: data.get('effect_area'), impact: data.get('impact'), confidence: data.get('confidence'),
          source_url: sourceUrl, contains_spoilers: form.elements.contains_spoilers.checked,
          is_user_entered: true, updated_at: new Date().toISOString()
        };
        const submit = form.querySelector('[type="submit"]'); submit.disabled = true;
        feedback.textContent = id ? 'Updating your private entry…' : 'Saving your private entry…'; feedback.className = 'state loading';
        try {
          let result;
          if (id) result = await supabase.from('gta_vi_relationship_entries').update(payload).eq('id', id).eq('user_id', user.id).select('*').single();
          else result = await supabase.from('gta_vi_relationship_entries').insert(payload).select('*').single();
          if (result.error) throw result.error;
          entries = [result.data, ...entries.filter((item) => item.id !== result.data.id)].sort((a,b) => new Date(b.updated_at || b.created_at) - new Date(a.updated_at || a.created_at));
          form.reset(); form.elements.playthrough_label.value = 'Main playthrough'; form.elements.character_focus.value = 'Jason & Lucia';
          workspace.querySelector('#gv-rel-form-heading').textContent = 'Record a moment'; workspace.querySelector('#gv-rel-cancel').hidden = true;
          feedback.textContent = id ? 'Your entry was updated.' : 'Your entry was saved to your private account journal.'; feedback.className = 'state success'; render();
        } catch (error) { feedback.textContent = `Could not save the entry: ${error.message || 'Please try again.'}`; feedback.className = 'state error'; }
        finally { submit.disabled = false; }
      });
    } catch (error) {
      workspace.innerHTML = notice('Your journal could not load', error.message || 'Check the Supabase connection and try again.', '<button class="btn" type="button" onclick="location.reload()">Try again</button>');
    }
  }
});
