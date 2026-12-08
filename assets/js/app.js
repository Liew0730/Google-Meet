/* Google Meet – page controllers (home page + meeting room). */
(function () {
  'use strict';

  /* =====================================================================
   * Shared helpers
   * ===================================================================== */
  const ICONS = {
    mic: 'M12 14c1.66 0 3-1.34 3-3V5c0-1.66-1.34-3-3-3S9 3.34 9 5v6c0 1.66 1.34 3 3 3zm5.3-3c0 3-2.54 5.1-5.3 5.1S6.7 14 6.7 11H5c0 3.41 2.72 6.23 6 6.72V21h2v-3.28c3.28-.48 6-3.3 6-6.72h-1.7z',
    mic_off: 'M19 11h-1.7c0 .74-.16 1.43-.43 2.05l1.23 1.23c.56-.98.9-2.09.9-3.28zm-4.02.17c0-.06.02-.11.02-.17V5c0-1.66-1.34-3-3-3S9 3.34 9 5v.18l5.98 5.99zM4.27 3 3 4.27l6.01 6.01V11c0 1.66 1.33 3 2.99 3 .22 0 .44-.03.65-.08l1.66 1.66c-.71.33-1.5.52-2.31.52-2.76 0-5.3-2.1-5.3-5.1H5c0 3.41 2.72 6.23 6 6.72V21h2v-3.28c.91-.13 1.77-.45 2.54-.9L19.73 21 21 19.73 4.27 3z',
    videocam: 'M17 10.5V7c0-.55-.45-1-1-1H4c-.55 0-1 .45-1 1v10c0 .55.45 1 1 1h12c.55 0 1-.45 1-1v-3.5l4 4v-11l-4 4z',
    videocam_off: 'M21 6.5l-4 4V7c0-.55-.45-1-1-1H9.82L21 17.18V6.5zM3.27 2L2 3.27 4.73 6H4c-.55 0-1 .45-1 1v10c0 .55.45 1 1 1h12c.21 0 .39-.08.55-.18L19.73 21 21 19.73 3.27 2z',
    captions: 'M19 4H5c-1.11 0-2 .9-2 2v12c0 1.1.89 2 2 2h14c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm-8 7H9.5v-.5h-2v3h2V13H11v1c0 .55-.45 1-1 1H7c-.55 0-1-.45-1-1v-4c0-.55.45-1 1-1h3c.55 0 1 .45 1 1v1zm7 0h-1.5v-.5h-2v3h2V13H18v1c0 .55-.45 1-1 1h-3c-.55 0-1-.45-1-1v-4c0-.55.45-1 1-1h3c.55 0 1 .45 1 1v1z',
    mood: 'M11.99 2C6.47 2 2 6.48 2 12s4.47 10 9.99 10C17.52 22 22 17.52 22 12S17.52 2 11.99 2zM12 20c-4.42 0-8-3.58-8-8s3.58-8 8-8 8 3.58 8 8-3.58 8-8 8zm3.5-9c.83 0 1.5-.67 1.5-1.5S16.33 8 15.5 8 14 8.67 14 9.5s.67 1.5 1.5 1.5zm-7 0c.83 0 1.5-.67 1.5-1.5S9.33 8 8.5 8 7 8.67 7 9.5 7.67 11 8.5 11zm3.5 6.5c2.33 0 4.31-1.46 5.11-3.5H6.89c.8 2.04 2.78 3.5 5.11 3.5z',
    present: 'M21 3H3c-1.11 0-2 .89-2 2v14c0 1.1.89 2 2 2h18c1.1 0 2-.9 2-2V5c0-1.11-.9-2-2-2zm0 16.02H3V4.98h18v14.04zM10 12H8l4-4 4 4h-2v4h-4v-4z',
    hand: 'M21 7c0-1.1-.9-2-2-2-.28 0-.5.22-.5.5V11h-1V3.5C17.5 2.67 16.83 2 16 2s-1.5.67-1.5 1.5V11h-1V2.5C13.5 1.67 12.83 1 12 1s-1.5.67-1.5 1.5V11h-1V3.5C9.5 2.67 8.83 2 8 2S6.5 2.67 6.5 3.5v10.81l-1.74-2.17a1.5 1.5 0 0 0-2.1-.23c-.6.48-.73 1.34-.31 1.97L6.8 21.5c1.3 1.5 3.3 2.5 5.2 2.5h2.5c3.31 0 6-2.69 6-6V7z',
    record: 'M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.42 0-8-3.58-8-8s3.58-8 8-8 8 3.58 8 8-3.58 8-8 8zm0-13a5 5 0 1 0 0 10 5 5 0 0 0 0-10z',
    settings: 'M19.14 12.94c.04-.31.06-.63.06-.94s-.02-.63-.07-.94l2.03-1.58a.5.5 0 0 0 .12-.64l-1.92-3.32a.5.5 0 0 0-.61-.22l-2.39.96a7.03 7.03 0 0 0-1.62-.94l-.36-2.54A.48.48 0 0 0 13.9 2h-3.84a.48.48 0 0 0-.48.41l-.36 2.54c-.59.24-1.13.56-1.62.94l-2.39-.96a.48.48 0 0 0-.6.22L2.69 8.47a.48.48 0 0 0 .12.64l2.03 1.58c-.05.31-.07.63-.07.94s.02.63.07.94l-2.03 1.58a.48.48 0 0 0-.12.64l1.92 3.32c.12.22.37.29.6.22l2.39-.96c.5.38 1.03.7 1.62.94l.36 2.54c.05.24.26.41.48.41h3.84c.24 0 .44-.17.48-.41l.36-2.54c.59-.24 1.13-.56 1.62-.94l2.39.96c.22.08.47 0 .6-.22l1.92-3.32a.48.48 0 0 0-.12-.64l-2.01-1.58zM12 15.6A3.6 3.6 0 1 1 12 8.4a3.6 3.6 0 0 1 0 7.2z',
    call_end: 'M12 9c-1.6 0-3.15.25-4.6.72v3.1c0 .39-.23.74-.56.9-.98.49-1.87 1.12-2.66 1.85-.18.18-.43.28-.7.28-.28 0-.53-.11-.71-.29L.29 13.08a.956.956 0 0 1-.29-.7c0-.28.11-.53.29-.71C3.34 8.78 7.46 7 12 7s8.66 1.78 11.71 4.67c.18.18.29.43.29.71 0 .28-.11.53-.29.71l-2.48 2.48c-.18.18-.43.29-.71.29-.27 0-.52-.11-.7-.28a11.27 11.27 0 0 0-2.67-1.85.996.996 0 0 1-.56-.9v-3.1C15.15 9.25 13.6 9 12 9z',
    info: 'M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-6h2v6zm0-8h-2V7h2v2z',
    people: 'M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5c-1.66 0-3 1.34-3 3s1.34 3 3 3zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5C6.34 5 5 6.34 5 8s1.34 3 3 3zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5c0-2.33-4.67-3.5-7-3.5zm8 0c-.29 0-.62.02-.97.05 1.16.84 1.97 1.97 1.97 3.45V19h6v-2.5c0-2.33-4.67-3.5-7-3.5z',
    chat: 'M20 2H4c-1.1 0-1.99.9-1.99 2L2 22l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zM6 9h12v2H6V9zm8 5H6v-2h8v2zm4-6H6V6h12v2z',
    pin: 'M16 9V4h1c.55 0 1-.45 1-1s-.45-1-1-1H7c-.55 0-1 .45-1 1s.45 1 1 1h1v5c0 1.66-1.34 3-3 3v2h5.97v7l1 1 1-1v-7H19v-2c-1.66 0-3-1.34-3-3z',
    pip: 'M19 11h-8v6h8v-6zm4 8V4.98C23 3.88 22.1 3 21 3H3c-1.1 0-2 .88-2 1.98V19c0 1.1.9 2 2 2h18c1.1 0 2-.9 2-2zm-2 .02H3V4.97h18v14.05z',
    fullscreen: 'M7 14H5v5h5v-2H7v-3zm-2-4h2V7h3V5H5v5zm12 7h-3v2h5v-5h-2v3zM14 5v2h3v3h2V5h-5z',
    close: 'M19 6.41 17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z',
    search: 'M15.5 14h-.79l-.28-.27A6.471 6.471 0 0 0 16 9.5 6.5 6.5 0 1 0 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z',
    copy: 'M16 1H4c-1.1 0-2 .9-2 2v14h2V3h12V1zm3 4H8c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h11c1.1 0 2-.9 2-2V7c0-1.1-.9-2-2-2zm0 16H8V7h11v14z',
    send: 'M2.01 21 23 12 2.01 3 2 10l15 2-15 2z',
    help: 'M11 18h2v-2h-2v2zm1-16C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8zm0-14c-2.21 0-4 1.79-4 4h2c0-1.1.9-2 2-2s2 .9 2 2c0 2-3 1.75-3 5h2c0-2.25 3-2.5 3-5 0-2.21-1.79-4-4-4z',
    link: 'M3.9 12c0-1.71 1.39-3.1 3.1-3.1h4V7H7c-2.76 0-5 2.24-5 5s2.24 5 5 5h4v-1.9H7c-1.71 0-3.1-1.39-3.1-3.1zM8 13h8v-2H8v2zm9-6h-4v1.9h4c1.71 0 3.1 1.39 3.1 3.1s-1.39 3.1-3.1 3.1h-4V17h4c2.76 0 5-2.24 5-5s-2.24-5-5-5z',
    add: 'M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z',
    video_call: 'M17 10.5V7c0-.55-.45-1-1-1H4c-.55 0-1 .45-1 1v10c0 .55.45 1 1 1h12c.55 0 1-.45 1-1v-3.5l4 4v-11l-4 4zM14 13h-3v3H9v-3H6v-2h3V8h2v3h3v2z',
    calendar: 'M19 4h-1V2h-2v2H8V2H6v2H5c-1.11 0-1.99.9-1.99 2L3 20c0 1.1.89 2 2 2h14c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 16H5V10h14v10zM9 14H7v-2h2v2zm4 0h-2v-2h2v2zm4 0h-2v-2h2v2zm-8 4H7v-2h2v2zm4 0h-2v-2h2v2zm4 0h-2v-2h2v2z',
    keyboard: 'M20 5H4c-1.1 0-1.99.9-1.99 2L2 17c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V7c0-1.1-.9-2-2-2zm-9 3h2v2h-2V8zm0 3h2v2h-2v-2zM8 8h2v2H8V8zm0 3h2v2H8v-2zm-1 2H5v-2h2v2zm0-3H5V8h2v2zm9 7H8v-2h8v2zm0-4h-2v-2h2v2zm0-3h-2V8h2v2zm3 3h-2v-2h2v2zm0-3h-2V8h2v2z',
    feedback: 'M20 2H4c-1.1 0-1.99.9-1.99 2L2 22l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zm-7 12h-2v-2h2v2zm0-4h-2V6h2v4z',
    left: 'M15.41 7.41 14 6l-6 6 6 6 1.41-1.41L10.83 12z',
    right: 'M10 6 8.59 7.41 13.17 12l-4.58 4.59L10 18l6-6z',
    star: 'M12 17.27 18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z',
    group_add: 'M8 10H5V7H3v3H0v2h3v3h2v-3h3v-2zm10 1c1.66 0 2.99-1.34 2.99-3S19.66 5 18 5c-.32 0-.63.05-.91.14.57.81.9 1.79.9 2.86s-.34 2.04-.9 2.86c.28.09.59.14.91.14zm-5 0c1.66 0 2.99-1.34 2.99-3S14.66 5 13 5c-1.66 0-3 1.34-3 3s1.34 3 3 3zm6.62 2.16c.83.73 1.38 1.66 1.38 2.84v2h3v-2c0-1.54-2.37-2.49-4.38-2.84zM13 13c-2 0-6 1-6 3v2h12v-2c0-2-4-3-6-3z'
  };

  function icon(name, size) {
    const s = size || 24;
    return '<svg class="ic" viewBox="0 0 24 24" width="' + s + '" height="' + s + '" aria-hidden="true"><path d="' + ICONS[name] + '"/></svg>';
  }

  const $ = (id) => document.getElementById(id);
  const setIcon = (el, name, size) => { if (el) el.innerHTML = icon(name, size) + (el.dataset.keep || ''); };

  let toastTimer = null;
  function toast(msg, ms) {
    const t = $('toast');
    if (!t) return;
    t.textContent = msg;
    t.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { t.hidden = true; }, ms || 3000);
  }

  function lsGet(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : v; } catch (e) { return d; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* ignore */ } }
  const NAME_KEY = 'meet.displayName';
  const DEFAULT_NAME = 'Google User';
  const getName = () => (lsGet(NAME_KEY, '') || '').trim() || DEFAULT_NAME;
  const setName = (n) => lsSet(NAME_KEY, n);
  const initial = (n) => ((n || '?').trim().charAt(0) || '?').toUpperCase();

  const AVATAR_COLORS = ['#1a73e8', '#188038', '#e37400', '#a142f4', '#d93025', '#129eaf', '#c26401', '#5f6368'];
  function colorFor(id) {
    let h = 0;
    for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0;
    return AVATAR_COLORS[h % AVATAR_COLORS.length];
  }

  async function copyText(text) {
    try {
      if (navigator.clipboard && window.isSecureContext) { await navigator.clipboard.writeText(text); return true; }
    } catch (e) { /* fall through */ }
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.cssText = 'position:fixed;opacity:0;top:0;left:0';
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand('copy');
      document.body.removeChild(ta);
      return ok;
    } catch (e) { return false; }
  }

  function randomId() {
    const a = new Uint8Array(12);
    (window.crypto || window.msCrypto).getRandomValues(a);
    return Array.from(a, (b) => b.toString(16).padStart(2, '0')).join('');
  }

  function formatCodeInput(v) {
    if (/[\/:.?=#]/.test(v)) return v; // looks like a URL: leave untouched
    const raw = v.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 10);
    let out = raw.slice(0, 3);
    if (raw.length > 3) out += '-' + raw.slice(3, 7);
    if (raw.length > 7) out += '-' + raw.slice(7);
    return out;
  }

  async function api(url, payload) {
    const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload), cache: 'no-store' });
    let data = null;
    try { data = await res.json(); } catch (e) { /* ignore */ }
    if (!data) throw new Error('Unexpected server response');
    return data;
  }

  function bindModal(modal) {
    modal.addEventListener('mousedown', (e) => { if (e.target === modal) modal.hidden = true; });
    modal.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', () => { modal.hidden = true; }));
    modal.querySelectorAll('.icon-btn[data-close]').forEach((b) => { b.innerHTML = icon('close'); });
  }

  /* =====================================================================
   * Home page
   * ===================================================================== */
  class HomePage {
    constructor() {
      this.settings = new window.MeetSettingsModal({});
      this.initTopbar();
      this.initProfile();
      this.initHero();
      this.initCarousel();
      this.initModals();
      document.addEventListener('click', (e) => {
        document.querySelectorAll('.menu-wrap').forEach((w) => { if (!w.contains(e.target)) this.closeMenu(w); });
      });
      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') document.querySelectorAll('.menu-wrap').forEach((w) => this.closeMenu(w));
      });
    }

    closeMenu(wrap) {
      const menu = wrap.querySelector('.menu');
      const btn = wrap.querySelector('button[aria-haspopup]');
      if (menu) menu.hidden = true;
      if (btn) btn.setAttribute('aria-expanded', 'false');
    }

    toggleMenu(btn, menu) {
      const open = menu.hidden;
      document.querySelectorAll('.menu-wrap').forEach((w) => this.closeMenu(w));
      menu.hidden = !open;
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    }

    initTopbar() {
      const tick = () => {
        const d = new Date();
        $('clock').textContent = d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }) + ' • ' +
          d.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' });
      };
      tick();
      setInterval(tick, 15000);

      setIcon($('helpBtn'), 'help');
      setIcon($('settingsBtn'), 'settings');
      $('helpBtn').addEventListener('click', () => this.toggleMenu($('helpBtn'), $('helpMenu')));
      $('settingsBtn').addEventListener('click', () => this.settings.open('audio'));
      $('helpShortcuts').innerHTML = icon('keyboard') + '<span>Keyboard shortcuts</span>';
      $('helpFeedback').innerHTML = icon('feedback') + '<span>Report feedback</span>';
      $('helpShortcuts').addEventListener('click', () => { this.closeMenu($('helpBtn').parentNode); $('shortcutsModal').hidden = false; });
      $('helpFeedback').addEventListener('click', () => {
        this.closeMenu($('helpBtn').parentNode);
        $('fbText').value = '';
        $('fbError').hidden = true;
        $('feedbackModal').hidden = false;
        $('fbText').focus();
      });
    }

    initProfile() {
      const refresh = () => {
        const n = getName();
        $('profileAvatar').textContent = initial(n);
        $('profileAvatarLg').textContent = initial(n);
        $('profileName').textContent = n;
        $('nameInput').value = n;
      };
      refresh();
      $('profileBtn').addEventListener('click', () => { this.toggleMenu($('profileBtn'), $('profileMenu')); $('nameInput').value = getName(); });
      const save = () => {
        const v = $('nameInput').value.trim();
        setName(v || DEFAULT_NAME);
        refresh();
        this.closeMenu($('profileBtn').parentNode);
        toast('Name saved');
      };
      $('saveNameBtn').addEventListener('click', save);
      $('nameInput').addEventListener('keydown', (e) => { if (e.key === 'Enter') save(); });
    }

    initHero() {
      $('newMeetingBtn').innerHTML = icon('video_call') + '<span>New meeting</span>';
      $('createLater').innerHTML = icon('link') + '<span>Create a meeting for later</span>';
      $('startInstant').innerHTML = icon('add') + '<span>Start an instant meeting</span>';
      setIcon($('codeIcon'), 'keyboard');
      $('newMeetingBtn').addEventListener('click', () => this.toggleMenu($('newMeetingBtn'), $('newMenu')));

      $('createLater').addEventListener('click', async () => {
        this.closeMenu($('newMeetingBtn').parentNode);
        try {
          const d = await api('api/room.php', { action: 'create' });
          if (!d.ok) throw new Error(d.error);
          const link = new URL('room.php?code=' + d.code, location.href).href;
          $('linkInput').value = link;
          $('linkCode').textContent = d.code;
          $('linkJoin').href = 'room.php?code=' + d.code;
          $('linkModal').hidden = false;
        } catch (e) { toast(e.message || 'Could not create the meeting'); }
      });
      $('startInstant').addEventListener('click', async () => {
        this.closeMenu($('newMeetingBtn').parentNode);
        try {
          const d = await api('api/room.php', { action: 'create' });
          if (!d.ok) throw new Error(d.error);
          location.href = 'room.php?code=' + d.code;
        } catch (e) { toast(e.message || 'Could not start the meeting'); }
      });

      const input = $('codeInput');
      input.addEventListener('input', () => {
        input.value = formatCodeInput(input.value);
        $('joinBtn').disabled = !input.value.trim();
        $('codeError').hidden = true;
      });
      input.addEventListener('keydown', (e) => { if (e.key === 'Enter') this.join(); });
      $('joinBtn').addEventListener('click', () => this.join());
    }

    async join() {
      const v = $('codeInput').value.trim();
      if (!v) return;
      $('joinBtn').disabled = true;
      try {
        const d = await api('api/room.php', { action: 'validate', code: v });
        if (!d.ok) throw new Error(d.error || 'Check the meeting code and try again.');
        location.href = 'room.php?code=' + d.code;
      } catch (e) {
        $('codeError').textContent = e.message || 'Check the meeting code and try again.';
        $('codeError').hidden = false;
        $('joinBtn').disabled = false;
      }
    }

    initCarousel() {
      const slides = [
        { icon: 'link', title: 'Get a link you can share', text: 'Click New meeting to get a link you can send to people you want to meet with.' },
        { icon: 'people', title: 'See everyone together', text: 'Video tiles adjust to fit everyone in the call, and you can pin anyone to focus on them.' },
        { icon: 'calendar', title: 'Plan ahead', text: 'Create a meeting for later and share the joining information whenever you are ready.' },
        { icon: 'present', title: 'Present your screen', text: 'Share your entire screen, a window or a browser tab with everyone in the meeting.' }
      ];
      const wrap = $('slides');
      const dots = $('dots');
      let idx = 0;
      let timer = null;
      slides.forEach((s, i) => {
        const el = document.createElement('div');
        el.className = 'slide' + (i === 0 ? ' active' : '');
        el.setAttribute('role', 'group');
        el.setAttribute('aria-label', (i + 1) + ' of ' + slides.length);
        el.innerHTML = '<div class="slide-art"><svg viewBox="0 0 24 24" fill="#8ab4f8"><path d="' + ICONS[s.icon] + '"/></svg></div><h3></h3><p></p>';
        el.querySelector('h3').textContent = s.title;
        el.querySelector('p').textContent = s.text;
        wrap.appendChild(el);
        const d = document.createElement('button');
        d.className = 'dot' + (i === 0 ? ' active' : '');
        d.setAttribute('aria-label', 'Go to slide ' + (i + 1));
        d.addEventListener('click', () => { go(i); });
        dots.appendChild(d);
      });
      const go = (n) => {
        idx = (n + slides.length) % slides.length;
        wrap.querySelectorAll('.slide').forEach((s, i) => s.classList.toggle('active', i === idx));
        dots.querySelectorAll('.dot').forEach((d, i) => d.classList.toggle('active', i === idx));
      };
      setIcon($('prevSlide'), 'left');
      setIcon($('nextSlide'), 'right');
      $('prevSlide').addEventListener('click', () => go(idx - 1));
      $('nextSlide').addEventListener('click', () => go(idx + 1));
      const start = () => { stop(); timer = setInterval(() => go(idx + 1), 5000); };
      const stop = () => { clearInterval(timer); timer = null; };
      const c = $('carousel');
      c.addEventListener('mouseenter', stop);
      c.addEventListener('mouseleave', start);
      start();
    }

    initModals() {
      ['linkModal', 'shortcutsModal', 'feedbackModal'].forEach((id) => bindModal($(id)));
      setIcon($('copyLinkBtn'), 'copy');
      $('copyLinkBtn').addEventListener('click', async () => {
        toast((await copyText($('linkInput').value)) ? 'Meeting link copied' : 'Could not copy the link');
      });
      $('scBody').innerHTML = window.MeetSHORTCUTS.map((s) => '<tr><td>' + s[0] + '</td><td><kbd>' + s[1] + '</kbd></td></tr>').join('');
      $('fbSend').addEventListener('click', () => {
        if (!$('fbText').value.trim()) { $('fbError').hidden = false; return; }
        $('feedbackModal').hidden = true;
        toast('Thanks for your feedback!');
      });
      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') document.querySelectorAll('.modal-backdrop').forEach((m) => { if (m.id !== 'settingsModal') m.hidden = true; });
      });
    }
  }

  /* =====================================================================
   * Room page (lobby + meeting + exit)
   * ===================================================================== */
  const REACTIONS = [
    ['❤️', 'Love'], ['👍', 'Thumbs up'], ['🎉', 'Celebrate'], ['👏', 'Applause'],
    ['😂', 'Laugh'], ['😮', 'Surprised'], ['😢', 'Sad'], ['🤔', 'Thinking'], ['👎', 'Thumbs down']
  ];
  const QUICK = ['👍', '👏', '❤️', '🎉', '😂', '👋'];
  const RATINGS = ['Very Poor', 'Poor', 'Average', 'Good', 'Excellent'];

  class RoomPage {
    constructor(code) {
      this.code = code;
      this.id = randomId();
      this.url = new URL('room.php?code=' + code, location.href).href;
      this.name = getName();
      this.micOn = true;
      this.camOn = true;
      this.handUp = false;
      this.joined = false;
      this.joining = false;
      this.signaling = null;
      this.tiles = new Map();
      this.remoteStreams = new Map();
      this.pinnedId = null;
      this.drawer = null;
      this.unread = 0;
      this.tilesSig = '';
      this.peopleSig = '';
      this.captionsOn = false;
      this.recognition = null;
      this.capLines = new Map();
      this.recorder = null;
      this.recChunks = [];
      this.recTimer = null;
      this.recStart = 0;
      this.audioCtx = null;
      this.countdownTimer = null;

      this.settings = new window.MeetSettingsModal({ onChange: (c) => this.onDeviceChange(c) });
      this.webrtc = new window.MeetWebRTC({ signaling: null, localId: this.id });
      this.webrtc.onRemoteStream = (id, s) => this.attachStream(id, s);
      this.webrtc.onPeerClosed = (id) => this.remoteStreams.delete(id);
      this.webrtc.onSpeakers = (set, active) => this.updateSpeaking(active);
      this.webrtc.onScreenEnded = () => this.afterScreen(false);
      this.webrtc.onCamLost = () => { this.camOn = false; this.afterSelfChange(); };

      this.initLobby();
      this.initMeetingUi();
      this.initGlobal();
    }

    /* ---------------- Lobby ---------------- */
    initLobby() {
      $('lobbyName').value = this.name;
      setIcon($('lobbySettings'), 'settings');
      $('presentNowBtn').innerHTML = icon('present', 20) + '<span>Present</span>';
      $('lobbyMic').addEventListener('click', () => this.toggleMic());
      $('lobbyCam').addEventListener('click', () => this.toggleCam());
      $('lobbySettings').addEventListener('click', () => this.settings.open('audio'));
      $('joinNowBtn').addEventListener('click', () => this.enterMeeting(false));
      $('presentNowBtn').addEventListener('click', () => this.enterMeeting(true));
      $('lobbyName').addEventListener('keydown', (e) => { if (e.key === 'Enter') this.enterMeeting(false); });
      $('lobbyVideo').srcObject = this.webrtc.localVideoStream;
      this.updateControls();

      const sel = this.settings.getSelection();
      this.webrtc.getLocalMedia({ mic: true, cam: true, micId: sel.micId, camId: sel.camId }).then((res) => {
        this.micOn = res.mic;
        this.camOn = res.cam;
        if (res.errors.length) {
          const m = $('lobbyMsg');
          m.textContent = res.errors.join(' • ') + '. You can still join without it.';
          m.hidden = false;
        }
        this.updateControls();
      });
    }

    updateControls() {
      const hasVideo = !!this.webrtc.currentVideoTrack();
      const micOn = this.micOn && this.webrtc.hasMic();
      const camOn = this.camOn && this.webrtc.hasCam();

      // Lobby
      const lm = $('lobbyMic'), lc = $('lobbyCam');
      if (lm) {
        setIcon(lm, micOn ? 'mic' : 'mic_off');
        lm.classList.toggle('off', !micOn);
        lm.title = (micOn ? 'Turn off microphone' : 'Turn on microphone') + ' (Ctrl + D)';
        lm.setAttribute('aria-label', lm.title);
        setIcon(lc, camOn ? 'videocam' : 'videocam_off');
        lc.classList.toggle('off', !camOn);
        lc.title = (camOn ? 'Turn off camera' : 'Turn on camera') + ' (Ctrl + E)';
        lc.setAttribute('aria-label', lc.title);
        $('lobbyOff').hidden = hasVideo;
        $('lobbyOffText').textContent = this.webrtc.hasCam() || !this.camOn ? 'Camera is off' : 'Camera unavailable';
        $('lobbyState').textContent = 'Microphone is ' + (micOn ? 'on' : 'off') + ' · Camera is ' + (camOn ? 'on' : 'off');
      }

      // Meeting bar
      const bm = $('btnMic');
      if (bm) {
        setIcon(bm, micOn ? 'mic' : 'mic_off');
        bm.classList.toggle('off', !micOn);
        bm.title = (micOn ? 'Turn off microphone' : 'Turn on microphone') + ' (Ctrl + D)';
        bm.setAttribute('aria-label', micOn ? 'Turn off microphone' : 'Turn on microphone');
        const bc = $('btnCam');
        setIcon(bc, camOn ? 'videocam' : 'videocam_off');
        bc.classList.toggle('off', !camOn);
        bc.title = (camOn ? 'Turn off camera' : 'Turn on camera') + ' (Ctrl + E)';
        bc.setAttribute('aria-label', camOn ? 'Turn off camera' : 'Turn on camera');

        const sharing = this.webrtc.isScreenSharing();
        $('btnScreen').classList.toggle('active', sharing);
        $('btnScreen').setAttribute('aria-pressed', String(sharing));
        $('btnScreen').title = sharing ? 'Stop presenting' : 'Present now';
        $('btnHand').classList.toggle('active', this.handUp);
        $('btnHand').setAttribute('aria-pressed', String(this.handUp));
        $('btnHand').title = this.handUp ? 'Lower hand' : 'Raise hand';
        $('btnCaps').classList.toggle('active', this.captionsOn);
        $('btnCaps').setAttribute('aria-pressed', String(this.captionsOn));
        $('btnCaps').title = (this.captionsOn ? 'Turn off captions' : 'Turn on captions') + ' (C)';
        const rec = !!this.recorder;
        $('btnRec').classList.toggle('recording', rec);
        $('btnRec').setAttribute('aria-pressed', String(rec));
        $('btnRec').title = rec ? 'Stop recording' : 'Start recording';
      }
    }

    async toggleMic() {
      if (!this.micOn || !this.webrtc.hasMic()) {
        if (!this.webrtc.hasMic()) {
          const res = await this.webrtc.getLocalMedia({ mic: true, micId: this.settings.getSelection().micId });
          if (!res.mic) { toast(res.errors[0] || 'Microphone is not available'); return; }
        }
        this.webrtc.setMicEnabled(true);
        this.micOn = true;
      } else {
        this.webrtc.setMicEnabled(false);
        this.micOn = false;
      }
      this.afterSelfChange();
    }

    async toggleCam() {
      try {
        if (this.camOn && this.webrtc.hasCam()) {
          await this.webrtc.setCamEnabled(false);
          this.camOn = false;
        } else {
          await this.webrtc.setCamEnabled(true, this.settings.getSelection().camId);
          this.camOn = true;
        }
      } catch (e) {
        toast('Camera: ' + (e.message || 'not available'));
        this.camOn = this.webrtc.hasCam();
      }
      this.afterSelfChange();
      this.restartRecordingIfNeeded();
    }

    selfState() {
      return {
        mic: this.micOn && this.webrtc.hasMic(),
        cam: this.webrtc.hasCam(),
        screen: this.webrtc.isScreenSharing(),
        hand: this.handUp
      };
    }

    afterSelfChange() {
      if (this.signaling) this.signaling.setState(this.selfState());
      this.updateControls();
      if (this.joined) { this.renderTiles(true); this.renderPeople(true); }
    }

    async enterMeeting(present) {
      if (this.joining || this.joined) return;
      this.joining = true;
      $('lobbyError').hidden = true;
      $('joinNowBtn').disabled = $('presentNowBtn').disabled = true;
      const fail = (msg) => {
        $('lobbyError').textContent = msg;
        $('lobbyError').hidden = false;
        $('joinNowBtn').disabled = $('presentNowBtn').disabled = false;
        this.joining = false;
      };

      this.name = $('lobbyName').value.trim() || DEFAULT_NAME;
      setName(this.name);

      if (present) {
        try { await this.webrtc.startScreenShare(); }
        catch (e) { return fail(e && e.name === 'NotAllowedError' ? 'Screen sharing was cancelled.' : (e.message || 'Could not start screen sharing.')); }
      }

      const sig = new window.MeetSignaling({ code: this.code, id: this.id, apiUrl: 'api/signal.php', interval: 750 });
      this.signaling = sig;
      this.webrtc.signaling = sig;
      sig.onParticipants = (list) => { this.webrtc.syncPeers(list); this.renderTiles(false); this.renderPeople(false); };
      sig.onSignal = (from, type, payload) => this.webrtc.handleSignal(from, type, payload);
      sig.onEvent = (ev) => this.onEvent(ev);
      sig.onUserJoined = (id, name) => toast((name || 'Someone') + ' joined');
      sig.onUserLeft = (id, name) => { toast((name || 'Someone') + ' left'); this.hideCaption(id); };
      sig.onDisconnect = () => { toast('Connection to the meeting was lost', 5000); this.leaveMeeting(); };

      const s = this.selfState();
      try {
        await sig.join(this.name, s.mic, s.cam);
      } catch (e) {
        this.signaling = null;
        this.webrtc.signaling = null;
        if (present) { this.webrtc.stopScreenShare(); this.updateControls(); }
        return fail('Could not join the meeting: ' + (e.message || 'server error'));
      }
      sig.setState(Object.assign({ name: this.name }, this.selfState()));
      this.joined = true;
      this.joining = false;
      if (present) sig.sendScreen(true);

      $('lobbyVideo').srcObject = null;
      $('lobby').hidden = true;
      $('meeting').hidden = false;
      document.title = this.code + ' – Google Meet';

      try { this.audioCtx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { /* no sound */ }
      this.webrtc.detector.resume();
      this.updateControls();
      this.renderTiles(true);
      this.renderPeople(true);
      sig.start();
    }

    /* ---------------- Meeting UI wiring ---------------- */
    initMeetingUi() {
      if (!$('meeting')) return;
      setIcon($('btnCaps'), 'captions');
      setIcon($('btnReact'), 'mood');
      setIcon($('btnScreen'), 'present');
      setIcon($('btnHand'), 'hand');
      setIcon($('btnRec'), 'record');
      setIcon($('btnSettings'), 'settings');
      setIcon($('btnLeave'), 'call_end');
      $('btnInfo').insertAdjacentHTML('afterbegin', icon('info'));
      $('btnPeople').insertAdjacentHTML('afterbegin', icon('people'));
      $('btnChat').insertAdjacentHTML('afterbegin', icon('chat'));
      document.querySelectorAll('[data-drawer-close]').forEach((b) => { b.innerHTML = icon('close'); b.addEventListener('click', () => this.openDrawer(null)); });
      setIcon($('chatSend'), 'send');
      $('searchIcon').innerHTML = icon('search', 20);
      $('addOthers').innerHTML = icon('group_add', 20) + '<span>Add others (Copy link)</span>';
      $('infoCopy').innerHTML = icon('copy', 20) + '<span>Copy joining link</span>';

      $('barCode').textContent = this.code;
      $('infoUrl').textContent = this.url;
      $('infoCode').textContent = this.code;
      const clock = () => { $('barTime').textContent = new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }); };
      clock();
      setInterval(clock, 15000);

      $('btnMic').addEventListener('click', () => this.toggleMic());
      $('btnCam').addEventListener('click', () => this.toggleCam());
      $('btnCaps').addEventListener('click', () => this.toggleCaptions());
      $('btnScreen').addEventListener('click', () => this.toggleScreen());
      $('btnHand').addEventListener('click', () => this.toggleHand());
      $('btnRec').addEventListener('click', () => (this.recorder ? this.stopRecording(false) : this.startRecording()));
      $('btnSettings').addEventListener('click', () => this.settings.open('audio'));
      $('btnLeave').addEventListener('click', () => this.leaveMeeting());
      $('btnInfo').addEventListener('click', () => this.openDrawer('info'));
      $('btnPeople').addEventListener('click', () => this.openDrawer('people'));
      $('btnChat').addEventListener('click', () => this.openDrawer('chat'));

      const copy = async () => toast((await copyText(this.url)) ? 'Meeting link copied' : 'Could not copy the link');
      $('addOthers').addEventListener('click', copy);
      $('infoCopy').addEventListener('click', copy);
      $('peopleSearch').addEventListener('input', () => this.renderPeople(true));

      // Reactions
      const pop = $('reactPopup');
      REACTIONS.forEach((r) => {
        const b = document.createElement('button');
        b.textContent = r[0];
        b.title = r[1];
        b.setAttribute('aria-label', r[1]);
        b.addEventListener('click', () => this.sendReaction(r[0]));
        pop.appendChild(b);
      });
      $('btnReact').addEventListener('click', (e) => { e.stopPropagation(); pop.hidden = !pop.hidden; });
      document.addEventListener('click', (e) => { if (!pop.hidden && !pop.contains(e.target)) pop.hidden = true; });

      // Chat
      const q = $('quickEmojis');
      QUICK.forEach((em) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.textContent = em;
        b.setAttribute('aria-label', 'Send ' + em);
        b.addEventListener('click', () => this.sendChat(em));
        q.appendChild(b);
      });
      $('chatForm').addEventListener('submit', (e) => {
        e.preventDefault();
        const v = $('chatInput').value.trim();
        if (v) { this.sendChat(v); $('chatInput').value = ''; }
      });

      this.grid = $('grid');
      if (window.ResizeObserver) new ResizeObserver(() => this.layout()).observe(this.grid);
      window.addEventListener('resize', () => this.layout());
    }

    initGlobal() {
      document.addEventListener('keydown', (e) => {
        const tag = (e.target.tagName || '').toLowerCase();
        const typing = tag === 'input' || tag === 'textarea' || tag === 'select' || e.target.isContentEditable;
        const active = this.joined || !$('lobby').hidden;
        if ((e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && active && !this.settings.isOpen) {
          const k = e.key.toLowerCase();
          if (k === 'd') { e.preventDefault(); this.toggleMic(); return; }
          if (k === 'e') { e.preventDefault(); this.toggleCam(); return; }
        }
        if (this.joined && !typing && !e.ctrlKey && !e.metaKey && !e.altKey && e.key.toLowerCase() === 'c') {
          e.preventDefault();
          this.toggleCaptions();
        }
        if (e.key === 'Escape' && this.joined && !this.settings.isOpen) {
          if (!$('reactPopup').hidden) $('reactPopup').hidden = true;
          else if (this.drawer) this.openDrawer(null);
        }
      });
      window.addEventListener('pagehide', () => {
        if (this.joined && this.signaling) { this.signaling.leaveBeacon(); this.stopRecording(true); }
        this.webrtc.closeAll();
      });
    }

    /* ---------------- Drawers ---------------- */
    openDrawer(name) {
      if (name === this.drawer) name = null;
      this.drawer = name;
      $('drawer').hidden = !name;
      ['info', 'people', 'chat'].forEach((n) => {
        const key = n.charAt(0).toUpperCase() + n.slice(1);
        $('panel' + key).hidden = n !== name;
        const btn = $('btn' + key);
        btn.classList.toggle('active', n === name);
        btn.setAttribute('aria-pressed', String(n === name));
      });
      if (name === 'chat') {
        this.unread = 0;
        this.updateBadge();
        const l = $('chatList');
        l.scrollTop = l.scrollHeight;
        setTimeout(() => $('chatInput').focus(), 50);
      }
      if (name === 'people') this.renderPeople(true);
      setTimeout(() => this.layout(), 30);
    }

    updateBadge() {
      const b = $('chatBadge');
      b.hidden = this.unread <= 0;
      b.textContent = this.unread > 99 ? '99+' : String(this.unread);
    }

    /* ---------------- Participants & tiles ---------------- */
    renderList() {
      const list = (this.signaling ? this.signaling.participants : []).map((p) => Object.assign({}, p));
      let me = list.find((p) => p.id === this.id);
      if (!me) { me = { id: this.id, joined: 0 }; list.unshift(me); }
      Object.assign(me, this.selfState(), { name: this.name });
      return list;
    }

    renderTiles(force) {
      if (!this.joined) return;
      const list = this.renderList();
      const sig = JSON.stringify(list.map((p) => [p.id, p.name, p.mic, p.cam, p.screen, p.hand])) + '|' + this.pinnedId;
      if (!force && sig === this.tilesSig) return;
      this.tilesSig = sig;

      const seen = new Set();
      list.forEach((p) => {
        seen.add(p.id);
        const t = this.tiles.get(p.id) || this.createTile(p);
        this.updateTile(t, p);
      });
      Array.from(this.tiles.keys()).forEach((id) => {
        if (!seen.has(id)) { this.tiles.get(id).el.remove(); this.tiles.delete(id); }
      });
      if (this.pinnedId && !seen.has(this.pinnedId)) this.pinnedId = null;
      list.forEach((p, i) => {
        const el = this.tiles.get(p.id).el;
        if (this.grid.children[i] !== el) this.grid.insertBefore(el, this.grid.children[i] || null);
      });
      this.layout();
    }

    createTile(p) {
      const isLocal = p.id === this.id;
      const el = document.createElement('div');
      el.className = 'tile';
      el.dataset.id = p.id;
      el.innerHTML =
        '<video autoplay playsinline></video>' +
        '<div class="tile-placeholder"><span class="avatar"></span></div>' +
        '<div class="tile-hand" hidden>' + icon('hand') + '</div>' +
        '<div class="tile-mic">' + icon('mic') + '</div>' +
        '<div class="tile-name"></div>' +
        '<div class="tile-actions">' +
        '  <button data-a="pin" title="Pin" aria-label="Pin">' + icon('pin') + '</button>' +
        '  <button data-a="pip" title="Picture-in-picture" aria-label="Picture-in-picture">' + icon('pip') + '</button>' +
        '  <button data-a="full" title="Full screen" aria-label="Full screen">' + icon('fullscreen') + '</button>' +
        '</div>';
      const video = el.querySelector('video');
      video.playsInline = true;
      if (isLocal) { video.muted = true; video.srcObject = this.webrtc.localVideoStream; }
      else {
        const s = this.remoteStreams.get(p.id);
        if (s) video.srcObject = s;
        this.applySink(video);
      }
      video.play().catch(() => {});
      el.querySelector('[data-a="pin"]').addEventListener('click', () => this.togglePin(p.id));
      el.querySelector('[data-a="pip"]').addEventListener('click', () => this.togglePip(p.id));
      el.querySelector('[data-a="full"]').addEventListener('click', () => this.toggleFullscreen(p.id));
      el.addEventListener('dblclick', () => this.toggleFullscreen(p.id));
      const t = { id: p.id, el: el, video: video, isLocal: isLocal };
      this.tiles.set(p.id, t);
      return t;
    }

    updateTile(t, p) {
      const hasVideo = t.isLocal ? !!this.webrtc.currentVideoTrack() : !!(p.cam || p.screen);
      t.el.classList.toggle('has-video', hasVideo);
      t.el.classList.toggle('screen', !!p.screen);
      t.el.classList.toggle('mirror', t.isLocal && !p.screen);
      t.el.classList.toggle('pinned', this.pinnedId === p.id);
      const nm = t.isLocal ? (p.name || this.name) + ' (You)' : (p.name || 'Guest');
      t.el.querySelector('.tile-name').textContent = p.screen ? nm + ' · presenting' : nm;
      const av = t.el.querySelector('.avatar');
      av.textContent = initial(p.name);
      av.style.background = colorFor(p.id);
      const mic = t.el.querySelector('.tile-mic');
      mic.classList.toggle('muted', !p.mic);
      mic.innerHTML = icon(p.mic ? 'mic' : 'mic_off');
      t.el.querySelector('.tile-hand').hidden = !p.hand;
      const pin = t.el.querySelector('[data-a="pin"]');
      pin.classList.toggle('on', this.pinnedId === p.id);
      pin.title = this.pinnedId === p.id ? 'Unpin' : 'Pin';
      pin.setAttribute('aria-label', pin.title);
    }

    attachStream(id, stream) {
      this.remoteStreams.set(id, stream);
      const t = this.tiles.get(id);
      if (t && t.video.srcObject !== stream) {
        t.video.srcObject = stream;
        this.applySink(t.video);
        t.video.play().catch(() => {});
      }
    }

    applySink(video) {
      const id = this.settings.getSelection().speakerId;
      if (id && typeof video.setSinkId === 'function') video.setSinkId(id).catch(() => {});
    }

    updateSpeaking(active) {
      this.tiles.forEach((t, id) => t.el.classList.toggle('speaking', id === active && (id !== this.id || (this.micOn && this.webrtc.hasMic()))));
    }

    togglePin(id) {
      this.pinnedId = this.pinnedId === id ? null : id;
      this.renderTiles(true);
    }

    async togglePip(id) {
      const t = this.tiles.get(id);
      if (!t) return;
      try {
        if (document.pictureInPictureElement === t.video) { await document.exitPictureInPicture(); return; }
        if (!document.pictureInPictureEnabled || !t.video.requestPictureInPicture) { toast('Picture-in-picture is not supported in this browser'); return; }
        if (!t.el.classList.contains('has-video')) { toast('There is no video to show in picture-in-picture'); return; }
        await t.video.requestPictureInPicture();
      } catch (e) { toast('Could not open picture-in-picture'); }
    }

    async toggleFullscreen(id) {
      const t = this.tiles.get(id);
      if (!t) return;
      try {
        if (document.fullscreenElement) await document.exitFullscreen();
        else await t.el.requestFullscreen();
      } catch (e) { toast('Full screen is not available'); }
    }

    layout() {
      const grid = this.grid;
      if (!grid || !this.tiles.size) return;
      const tiles = Array.from(this.tiles.values());
      const n = tiles.length;
      const W = grid.clientWidth;
      const H = grid.clientHeight;
      if (!W || !H) return;
      tiles.forEach((t) => { t.el.style.gridColumn = t.el.style.gridRow = ''; });

      if (this.pinnedId && n > 1 && this.tiles.has(this.pinnedId)) {
        grid.classList.add('pinned');
        const k = n - 1;
        grid.style.gridAutoRows = '';
        if (W <= 760) {
          grid.style.gridTemplateColumns = 'repeat(' + k + ', minmax(0, 1fr))';
          grid.style.gridTemplateRows = 'minmax(0, 1fr) 96px';
          tiles.forEach((t) => {
            if (t.id === this.pinnedId) { t.el.style.gridColumn = '1 / -1'; t.el.style.gridRow = '1'; }
            else t.el.style.gridRow = '2';
          });
        } else {
          grid.style.gridTemplateColumns = '';
          grid.style.gridTemplateRows = 'repeat(' + k + ', minmax(0, 1fr))';
          tiles.forEach((t) => {
            if (t.id === this.pinnedId) { t.el.style.gridColumn = '1'; t.el.style.gridRow = '1 / span ' + k; }
            else t.el.style.gridColumn = '2';
          });
        }
        return;
      }

      grid.classList.remove('pinned');
      const gap = 8;
      let best = null;
      for (let cols = 1; cols <= n; cols++) {
        const rows = Math.ceil(n / cols);
        [16 / 9, 4 / 3, 1, 3 / 4].forEach((ratio) => {
          const tw = Math.min((W - gap * (cols - 1)) / cols, ((H - gap * (rows - 1)) / rows) * ratio);
          if (tw <= 0) return;
          const area = tw * (tw / ratio) * n;
          if (!best || area > best.area) best = { cols: cols, tw: tw, th: tw / ratio, area: area };
        });
      }
      if (!best) return;
      grid.style.gridTemplateColumns = 'repeat(' + best.cols + ', ' + Math.floor(best.tw) + 'px)';
      grid.style.gridTemplateRows = '';
      grid.style.gridAutoRows = Math.floor(best.th) + 'px';
    }

    /* ---------------- People drawer ---------------- */
    renderPeople(force) {
      if (!this.joined) return;
      const list = this.renderList();
      const q = $('peopleSearch').value.trim().toLowerCase();
      $('peopleCount').textContent = String(list.length);
      $('peopleBadge').textContent = String(list.length);
      if (this.drawer !== 'people') return;
      const sig = JSON.stringify(list.map((p) => [p.id, p.name, p.mic, p.hand])) + '|' + q;
      if (!force && sig === this.peopleSig) return;
      this.peopleSig = sig;

      const ul = $('peopleList');
      ul.innerHTML = '';
      const shown = list.filter((p) => !q || (p.name || '').toLowerCase().indexOf(q) !== -1);
      if (!shown.length) {
        const li = document.createElement('li');
        li.className = 'people-empty';
        li.textContent = 'No matching people';
        ul.appendChild(li);
        return;
      }
      shown.forEach((p) => {
        const li = document.createElement('li');
        li.className = 'person';
        const av = document.createElement('span');
        av.className = 'avatar';
        av.textContent = initial(p.name);
        av.style.background = colorFor(p.id);
        const nm = document.createElement('span');
        nm.className = 'person-name';
        nm.textContent = (p.name || 'Guest') + (p.id === this.id ? ' (You)' : '');
        li.appendChild(av);
        li.appendChild(nm);
        if (p.hand) { const h = document.createElement('span'); h.innerHTML = icon('hand', 20).replace('class="ic"', 'class="ic hand"'); h.title = 'Hand raised'; li.appendChild(h); }
        const m = document.createElement('span');
        m.innerHTML = icon(p.mic ? 'mic' : 'mic_off', 20).replace('class="ic"', 'class="ic' + (p.mic ? '' : ' mic-off') + '"');
        m.title = p.mic ? 'Microphone on' : 'Microphone off';
        li.appendChild(m);
        ul.appendChild(li);
      });
    }

    /* ---------------- Events ---------------- */
    onEvent(ev) {
      const d = ev.data || {};
      switch (ev.type) {
        case 'chat':
          this.addChat({ name: ev.name, text: d.text, ts: ev.ts, mine: false });
          this.beep();
          if (this.drawer !== 'chat') { this.unread++; this.updateBadge(); }
          break;
        case 'reaction': this.showReaction(d.emoji, ev.name); break;
        case 'hand': if (d.raised) toast(ev.name + ' raised a hand'); break;
        case 'caption': if (this.captionsOn && d.text) this.showCaption(ev.from, ev.name, d.text); break;
        case 'screen': toast(ev.name + (d.sharing ? ' is presenting' : ' stopped presenting')); break;
        default: break;
      }
    }

    sendReaction(emoji) {
      $('reactPopup').hidden = true;
      this.signaling.sendReaction(emoji);
      this.showReaction(emoji, 'You');
    }

    showReaction(emoji, who) {
      const layer = $('reactionLayer');
      if (!layer || !emoji) return;
      const el = document.createElement('div');
      el.className = 'reaction';
      el.style.left = (6 + Math.random() * 28) + '%';
      const e = document.createElement('span');
      e.className = 'emoji';
      e.textContent = emoji;
      const w = document.createElement('span');
      w.className = 'who';
      w.textContent = who;
      el.appendChild(e);
      el.appendChild(w);
      layer.appendChild(el);
      setTimeout(() => el.remove(), 3700);
    }

    /* ---------------- Chat ---------------- */
    sendChat(text) {
      if (!this.joined) return;
      this.signaling.sendChat(text);
      this.addChat({ name: 'You', text: text, ts: Date.now(), mine: true });
    }

    addChat(m) {
      const list = $('chatList');
      $('chatEmpty').hidden = true;
      const wrap = document.createElement('div');
      wrap.className = 'msg' + (m.mine ? ' mine' : '');
      const meta = document.createElement('div');
      meta.className = 'msg-meta';
      const b = document.createElement('b');
      b.textContent = m.name;
      const t = document.createElement('span');
      t.textContent = new Date(m.ts).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
      meta.appendChild(b);
      meta.appendChild(t);
      const txt = document.createElement('div');
      txt.className = 'msg-text';
      txt.textContent = m.text;
      wrap.appendChild(meta);
      wrap.appendChild(txt);
      list.appendChild(wrap);
      list.scrollTop = list.scrollHeight;
    }

    beep() {
      const ctx = this.audioCtx;
      if (!ctx) return;
      try {
        if (ctx.state === 'suspended') ctx.resume();
        const t0 = ctx.currentTime;
        [880, 1175].forEach((f, i) => {
          const o = ctx.createOscillator();
          const g = ctx.createGain();
          o.type = 'sine';
          o.frequency.value = f;
          g.gain.setValueAtTime(0.0001, t0 + i * 0.12);
          g.gain.exponentialRampToValueAtTime(0.12, t0 + i * 0.12 + 0.02);
          g.gain.exponentialRampToValueAtTime(0.0001, t0 + i * 0.12 + 0.16);
          o.connect(g);
          g.connect(ctx.destination);
          o.start(t0 + i * 0.12);
          o.stop(t0 + i * 0.12 + 0.18);
        });
      } catch (e) { /* ignore */ }
    }

    /* ---------------- Hand / screen ---------------- */
    toggleHand() {
      this.handUp = !this.handUp;
      this.signaling.sendHand(this.handUp);
      this.afterSelfChange();
    }

    async toggleScreen() {
      if (this.webrtc.isScreenSharing()) {
        this.webrtc.stopScreenShare();
        this.afterScreen(false);
        return;
      }
      try {
        await this.webrtc.startScreenShare();
        this.afterScreen(true);
      } catch (e) {
        toast(e && e.name === 'NotAllowedError' ? 'Screen sharing was cancelled' : (e.message || 'Could not share the screen'));
      }
    }

    afterScreen(on) {
      if (this.signaling) this.signaling.sendScreen(on);
      this.afterSelfChange();
      this.restartRecordingIfNeeded();
    }

    /* ---------------- Devices ---------------- */
    async onDeviceChange(c) {
      try {
        if (c.kind === 'speaker') {
          this.tiles.forEach((t) => { if (!t.isLocal) this.applySink(t.video); });
        } else if (c.kind === 'mic') {
          if (this.webrtc.hasMic()) await this.webrtc.switchMic(c.deviceId);
        } else if (c.kind === 'cam') {
          if (this.webrtc.hasCam()) { await this.webrtc.switchCam(c.deviceId); this.afterSelfChange(); this.restartRecordingIfNeeded(); }
        }
      } catch (e) { toast('Could not switch device: ' + (e.message || e.name)); }
    }

    /* ---------------- Live captions ---------------- */
    toggleCaptions() {
      if (this.captionsOn) { this.stopCaptions(); return; }
      const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
      this.captionsOn = true;
      this.updateControls();
      if (!SR) { toast('Speech recognition is not supported in this browser. You can still read other people’s captions.', 4500); return; }
      this.startRecognition(SR);
    }

    startRecognition(SR) {
      const r = new SR();
      r.continuous = true;
      r.interimResults = true;
      r.lang = navigator.language || 'en-US';
      r.onresult = (e) => {
        for (let i = e.resultIndex; i < e.results.length; i++) {
          const res = e.results[i];
          const text = res[0].transcript.trim();
          if (!text) continue;
          if (!(this.micOn && this.webrtc.hasMic())) continue; // muted: do not caption
          this.showCaption(this.id, 'You', text);
          if (res.isFinal) this.signaling.sendCaption(text, true);
        }
      };
      r.onerror = (e) => {
        if (e.error === 'not-allowed' || e.error === 'service-not-allowed') {
          toast('Captions need microphone permission for speech recognition.');
          this.stopCaptions();
        }
      };
      r.onend = () => {
        if (this.captionsOn && this.recognition === r) setTimeout(() => { try { r.start(); } catch (e) { /* already started */ } }, 250);
      };
      this.recognition = r;
      try { r.start(); } catch (e) { /* ignore */ }
    }

    stopCaptions() {
      this.captionsOn = false;
      if (this.recognition) {
        const r = this.recognition;
        this.recognition = null;
        r.onend = null;
        try { r.stop(); } catch (e) { /* ignore */ }
      }
      this.capLines.forEach((l) => { clearTimeout(l.timer); l.el.remove(); });
      this.capLines.clear();
      this.updateControls();
    }

    showCaption(id, name, text) {
      const box = $('captions');
      let l = this.capLines.get(id);
      if (!l) {
        const el = document.createElement('div');
        el.className = 'cap-line';
        const b = document.createElement('b');
        const s = document.createElement('span');
        el.appendChild(b);
        el.appendChild(s);
        box.appendChild(el);
        l = { el: el, b: b, s: s, timer: null };
        this.capLines.set(id, l);
      }
      l.b.textContent = name + ':';
      l.s.textContent = text;
      clearTimeout(l.timer);
      l.timer = setTimeout(() => this.hideCaption(id), 4500);
      while (box.children.length > 3) { box.firstChild.remove(); }
    }

    hideCaption(id) {
      const l = this.capLines.get(id);
      if (!l) return;
      clearTimeout(l.timer);
      l.el.remove();
      this.capLines.delete(id);
    }

    /* ---------------- Recording ---------------- */
    startRecording() {
      if (!window.MediaRecorder) { toast('Recording is not supported in this browser'); return; }
      const stream = this.webrtc.getRecordingStream();
      if (!stream) { toast('Nothing to record: turn on your camera or microphone first'); return; }
      const types = ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'];
      const mime = stream.getVideoTracks().length ? types.find((t) => MediaRecorder.isTypeSupported(t)) : ['audio/webm;codecs=opus', 'audio/webm'].find((t) => MediaRecorder.isTypeSupported(t));
      let rec;
      try { rec = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined); }
      catch (e) { toast('Could not start recording: ' + (e.message || e.name)); return; }
      this.recChunks = [];
      rec.ondataavailable = (e) => { if (e.data && e.data.size) this.recChunks.push(e.data); };
      rec.onstop = () => this.finishRecording(rec.mimeType || mime || 'video/webm');
      rec.onerror = () => { toast('Recording error'); this.stopRecording(false); };
      rec.start(1000);
      this.recorder = rec;
      this.recStart = Date.now();
      $('recBadge').hidden = false;
      $('recTime').textContent = '00:00';
      this.recTimer = setInterval(() => {
        const s = Math.floor((Date.now() - this.recStart) / 1000);
        $('recTime').textContent = String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
      }, 1000);
      this.updateControls();
      toast('Recording started (this records your own camera/screen and microphone)');
    }

    stopRecording(silent) {
      const rec = this.recorder;
      if (!rec) return;
      this.recorder = null;
      clearInterval(this.recTimer);
      $('recBadge').hidden = true;
      this.updateControls();
      try { if (rec.state !== 'inactive') rec.stop(); } catch (e) { /* ignore */ }
      if (!silent) toast('Recording stopped. Your download is starting.');
    }

    finishRecording(mime) {
      if (!this.recChunks.length) return;
      const blob = new Blob(this.recChunks, { type: mime.split(';')[0] || 'video/webm' });
      this.recChunks = [];
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      const ts = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
      a.href = url;
      a.download = 'meet-' + this.code + '-' + ts + '.webm';
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 60000);
    }

    /** MediaRecorder cannot follow a track swap, so save the current file and start a new one. */
    restartRecordingIfNeeded() {
      if (!this.recorder) return;
      this.stopRecording(true);
      setTimeout(() => {
        if (this.webrtc.getRecordingStream()) { this.startRecording(); toast('Video source changed: the previous recording was saved and a new one started'); }
      }, 250);
    }

    /* ---------------- Leave / exit ---------------- */
    async leaveMeeting() {
      if (!this.joined) return;
      this.joined = false;
      this.stopRecording(true);
      this.stopCaptions();
      const sig = this.signaling;
      const leaving = sig ? sig.leave() : Promise.resolve();
      this.webrtc.closeAll();
      this.tiles.forEach((t) => { t.video.srcObject = null; t.el.remove(); });
      this.tiles.clear();
      this.remoteStreams.clear();
      if (document.pictureInPictureElement) { try { document.exitPictureInPicture(); } catch (e) { /* ignore */ } }
      if (this.audioCtx) { try { this.audioCtx.close(); } catch (e) { /* ignore */ } this.audioCtx = null; }
      $('meeting').hidden = true;
      $('exit').hidden = false;
      document.title = 'You left the meeting – Google Meet';
      this.initExit();
      try { await leaving; } catch (e) { /* ignore */ }
    }

    initExit() {
      $('rejoinBtn').onclick = () => { clearInterval(this.countdownTimer); location.reload(); };
      const stars = $('stars');
      stars.innerHTML = '';
      const btns = [];
      const paint = (n) => btns.forEach((b, i) => b.classList.toggle('lit', i < n));
      let chosen = 0;
      RATINGS.forEach((label, i) => {
        const b = document.createElement('button');
        b.className = 'star';
        b.type = 'button';
        b.setAttribute('role', 'radio');
        b.setAttribute('aria-label', (i + 1) + ' star' + (i ? 's' : '') + ': ' + label);
        b.title = label;
        b.innerHTML = icon('star');
        b.addEventListener('mouseenter', () => { paint(i + 1); $('starLabel').textContent = label; });
        b.addEventListener('mouseleave', () => { paint(chosen); $('starLabel').textContent = chosen ? RATINGS[chosen - 1] : ' '; });
        b.addEventListener('click', () => {
          chosen = i + 1;
          paint(chosen);
          btns.forEach((x, j) => x.setAttribute('aria-checked', String(j === i)));
          $('starLabel').textContent = label;
          $('thanks').hidden = false;
        });
        btns.push(b);
        stars.appendChild(b);
      });

      let left = 60;
      const render = () => { $('countdown').textContent = 'Returning to the home screen in ' + left + ' second' + (left === 1 ? '' : 's'); };
      render();
      clearInterval(this.countdownTimer);
      this.countdownTimer = setInterval(() => {
        left--;
        if (left <= 0) { clearInterval(this.countdownTimer); location.href = 'index.php'; return; }
        render();
      }, 1000);
    }
  }

  /* =====================================================================
   * Boot
   * ===================================================================== */
  document.addEventListener('DOMContentLoaded', () => {
    const page = document.body.dataset.page;
    if (page === 'home') new HomePage();
    else if (page === 'room' && document.body.dataset.code) window.meetRoom = new RoomPage(document.body.dataset.code);
  });
})();
