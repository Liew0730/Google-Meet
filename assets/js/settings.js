/* MeetSettingsModal – shared Audio / Video / General settings dialog.
 * Works on the home page, the lobby and the active meeting.
 * The modal markup is injected by this class so every page uses identical code. */
(function (global) {
  'use strict';

  const LS = { mic: 'meet.mic', cam: 'meet.cam', spk: 'meet.spk' };

  function lsGet(k) { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v || ''); } catch (e) { /* ignore */ } }

  const SHORTCUTS = [
    ['Turn microphone on/off', 'Ctrl + D'],
    ['Turn camera on/off', 'Ctrl + E'],
    ['Turn captions on/off', 'C'],
    ['Close open panel / popup', 'Esc']
  ];

  class MeetSettingsModal {
    /**
     * @param {Object} opts
     * @param {Function} [opts.onChange] called as ({kind:'mic'|'cam'|'speaker', deviceId})
     */
    constructor(opts) {
      opts = opts || {};
      this.onChange = opts.onChange || function () {};
      this.micId = lsGet(LS.mic);
      this.camId = lsGet(LS.cam);
      this.spkId = lsGet(LS.spk);
      this.tab = 'audio';
      this.micStream = null;
      this.camStream = null;
      this.audioCtx = null;
      this.analyser = null;
      this.meterRaf = 0;
      this.isOpen = false;
      this._build();
    }

    getSelection() {
      return { micId: this.micId, camId: this.camId, speakerId: this.spkId };
    }

    /* ---------- DOM ---------- */
    _build() {
      const root = document.createElement('div');
      root.className = 'modal-backdrop';
      root.id = 'settingsModal';
      root.hidden = true;
      root.innerHTML =
        '<div class="modal settings-modal" role="dialog" aria-modal="true" aria-labelledby="settingsTitle">' +
        '  <div class="modal-head"><h2 id="settingsTitle">Settings</h2>' +
        '    <button class="icon-btn" data-act="close" aria-label="Close settings">' + svgClose() + '</button></div>' +
        '  <div class="settings-body">' +
        '    <div class="settings-tabs" role="tablist">' +
        '      <button role="tab" class="stab active" data-tab="audio">' + svgVolume() + '<span>Audio</span></button>' +
        '      <button role="tab" class="stab" data-tab="video">' + svgVideo() + '<span>Video</span></button>' +
        '      <button role="tab" class="stab" data-tab="general">' + svgGear() + '<span>General</span></button>' +
        '    </div>' +
        '    <div class="settings-panels">' +
        '      <section class="spanel" data-panel="audio">' +
        '        <label class="field-label" for="setMic">Microphone</label>' +
        '        <select id="setMic" class="select"></select>' +
        '        <div class="meter-row"><span class="meter-label">Input level</span>' +
        '          <div class="meter" id="micMeter"><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div></div>' +
        '        <label class="field-label" for="setSpk">Speaker</label>' +
        '        <select id="setSpk" class="select"></select>' +
        '        <button class="btn btn-outline" id="testSpeakerBtn">' + svgVolume() + ' Test</button>' +
        '        <p class="hint" id="audioHint"></p>' +
        '      </section>' +
        '      <section class="spanel" data-panel="video" hidden>' +
        '        <label class="field-label" for="setCam">Camera</label>' +
        '        <select id="setCam" class="select"></select>' +
        '        <div class="cam-preview"><video id="setPreview" autoplay muted playsinline></video>' +
        '          <div class="cam-preview-off" id="setPreviewOff">Camera preview unavailable</div></div>' +
        '        <p class="hint" id="videoHint"></p>' +
        '      </section>' +
        '      <section class="spanel" data-panel="general" hidden>' +
        '        <h3 class="panel-title">Keyboard shortcuts</h3>' +
        '        <table class="shortcut-table"><tbody>' +
        SHORTCUTS.map(function (s) { return '<tr><td>' + s[0] + '</td><td><kbd>' + s[1] + '</kbd></td></tr>'; }).join('') +
        '        </tbody></table>' +
        '      </section>' +
        '    </div>' +
        '  </div>' +
        '</div>';
      document.body.appendChild(root);
      this.root = root;
      this.$ = function (sel) { return root.querySelector(sel); };

      root.addEventListener('mousedown', (e) => { if (e.target === root) this.close(); });
      this.$('[data-act="close"]').addEventListener('click', () => this.close());
      root.querySelectorAll('.stab').forEach((b) => b.addEventListener('click', () => this.showTab(b.dataset.tab)));
      this.$('#setMic').addEventListener('change', (e) => this._pick('mic', e.target.value));
      this.$('#setCam').addEventListener('change', (e) => this._pick('cam', e.target.value));
      this.$('#setSpk').addEventListener('change', (e) => this._pick('speaker', e.target.value));
      this.$('#testSpeakerBtn').addEventListener('click', () => this.testSpeaker());
      document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && this.isOpen) this.close(); });
      if (navigator.mediaDevices && navigator.mediaDevices.addEventListener) {
        navigator.mediaDevices.addEventListener('devicechange', () => { if (this.isOpen) this.enumerate(); });
      }
    }

    /* ---------- open / close ---------- */
    open(tab) {
      this.isOpen = true;
      this.root.hidden = false;
      this.showTab(tab || this.tab || 'audio');
    }

    close() {
      this.isOpen = false;
      this.root.hidden = true;
      this._releaseAll();
    }

    showTab(tab) {
      this.tab = tab;
      this.root.querySelectorAll('.stab').forEach((b) => {
        const on = b.dataset.tab === tab;
        b.classList.toggle('active', on);
        b.setAttribute('aria-selected', on ? 'true' : 'false');
      });
      this.root.querySelectorAll('.spanel').forEach((p) => { p.hidden = p.dataset.panel !== tab; });
      this._releaseAll();
      if (tab === 'audio') this._startMicTest();
      else if (tab === 'video') this._startCamPreview();
      this.enumerate();
    }

    /* ---------- devices ---------- */
    async enumerate() {
      if (!navigator.mediaDevices || !navigator.mediaDevices.enumerateDevices) return;
      let devices = [];
      try { devices = await navigator.mediaDevices.enumerateDevices(); } catch (e) { return; }
      const fill = (sel, kind, current, label) => {
        const list = devices.filter((d) => d.kind === kind);
        sel.innerHTML = '';
        if (!list.length) {
          const o = document.createElement('option');
          o.value = '';
          o.textContent = 'No ' + label + ' found';
          sel.appendChild(o);
          sel.disabled = true;
          return;
        }
        sel.disabled = false;
        list.forEach((d, i) => {
          const o = document.createElement('option');
          o.value = d.deviceId;
          o.textContent = d.label || (label + ' ' + (i + 1));
          sel.appendChild(o);
        });
        if (current && list.some((d) => d.deviceId === current)) sel.value = current;
        else sel.selectedIndex = 0;
      };
      fill(this.$('#setMic'), 'audioinput', this.micId, 'microphone');
      fill(this.$('#setCam'), 'videoinput', this.camId, 'camera');
      fill(this.$('#setSpk'), 'audiooutput', this.spkId, 'speaker');
      const spk = this.$('#setSpk');
      if (!('setSinkId' in HTMLMediaElement.prototype)) {
        spk.disabled = true;
        this.$('#audioHint').textContent = 'Speaker selection is not supported in this browser; the system default is used.';
      }
    }

    async _pick(kind, deviceId) {
      if (kind === 'mic') { this.micId = deviceId; lsSet(LS.mic, deviceId); }
      else if (kind === 'cam') { this.camId = deviceId; lsSet(LS.cam, deviceId); }
      else { this.spkId = deviceId; lsSet(LS.spk, deviceId); }
      try { await this.onChange({ kind: kind, deviceId: deviceId }); } catch (e) { /* page handles errors */ }
      if (kind === 'mic' && this.tab === 'audio') this._startMicTest();
      if (kind === 'cam' && this.tab === 'video') this._startCamPreview();
    }

    /* ---------- microphone test + level meter ---------- */
    async _startMicTest() {
      this._stopMic();
      const hint = this.$('#audioHint');
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        hint.textContent = 'Microphone access is not available (a secure HTTPS or localhost page is required).';
        return;
      }
      try {
        const c = { audio: this.micId ? { deviceId: { exact: this.micId } } : true };
        const stream = await navigator.mediaDevices.getUserMedia(c);
        if (!this.isOpen || this.tab !== 'audio') { stream.getTracks().forEach((t) => t.stop()); return; }
        this.micStream = stream;
        hint.textContent = 'Speak to see the level move.';
        const AC = global.AudioContext || global.webkitAudioContext;
        this.audioCtx = new AC();
        const src = this.audioCtx.createMediaStreamSource(stream);
        this.analyser = this.audioCtx.createAnalyser();
        this.analyser.fftSize = 512;
        src.connect(this.analyser);
        const bars = this.root.querySelectorAll('#micMeter i');
        const buf = new Uint8Array(this.analyser.fftSize);
        const loop = () => {
          if (!this.analyser) return;
          this.analyser.getByteTimeDomainData(buf);
          let sum = 0;
          for (let i = 0; i < buf.length; i++) { const v = (buf[i] - 128) / 128; sum += v * v; }
          const level = Math.min(1, Math.sqrt(sum / buf.length) * 4);
          const lit = Math.round(level * bars.length);
          bars.forEach((b, i) => b.classList.toggle('on', i < lit));
          this.meterRaf = requestAnimationFrame(loop);
        };
        loop();
        this.enumerate(); // labels become available after permission is granted
      } catch (e) {
        hint.textContent = 'Could not access the microphone: ' + (e && e.message ? e.message : e);
      }
    }

    _stopMic() {
      cancelAnimationFrame(this.meterRaf);
      this.meterRaf = 0;
      this.analyser = null;
      if (this.micStream) { this.micStream.getTracks().forEach((t) => t.stop()); this.micStream = null; }
      if (this.audioCtx) { try { this.audioCtx.close(); } catch (e) { /* ignore */ } this.audioCtx = null; }
      this.root.querySelectorAll('#micMeter i').forEach((b) => b.classList.remove('on'));
    }

    /* ---------- speaker test ---------- */
    async testSpeaker() {
      const AC = global.AudioContext || global.webkitAudioContext;
      const ctx = new AC();
      const dest = ctx.createMediaStreamDestination();
      const audio = new Audio();
      audio.srcObject = dest.stream;
      if (this.spkId && typeof audio.setSinkId === 'function') {
        try { await audio.setSinkId(this.spkId); } catch (e) { /* fall back to default */ }
      }
      const gain = ctx.createGain();
      gain.gain.value = 0.0001;
      gain.connect(dest);
      const notes = [523.25, 659.25, 783.99];
      const t0 = ctx.currentTime;
      notes.forEach((f, i) => {
        const o = ctx.createOscillator();
        o.type = 'sine';
        o.frequency.value = f;
        o.connect(gain);
        o.start(t0 + i * 0.25);
        o.stop(t0 + i * 0.25 + 0.22);
      });
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.exponentialRampToValueAtTime(0.25, t0 + 0.05);
      gain.gain.setValueAtTime(0.25, t0 + 0.7);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.8);
      try { await audio.play(); } catch (e) { /* ignore */ }
      setTimeout(() => { audio.pause(); audio.srcObject = null; try { ctx.close(); } catch (e) { /* ignore */ } }, 1000);
    }

    /* ---------- camera preview ---------- */
    async _startCamPreview() {
      this._stopCam();
      const hint = this.$('#videoHint');
      const off = this.$('#setPreviewOff');
      const video = this.$('#setPreview');
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        off.hidden = false;
        hint.textContent = 'Camera access is not available (a secure HTTPS or localhost page is required).';
        return;
      }
      try {
        const c = { video: this.camId ? { deviceId: { exact: this.camId } } : true };
        const stream = await navigator.mediaDevices.getUserMedia(c);
        if (!this.isOpen || this.tab !== 'video') { stream.getTracks().forEach((t) => t.stop()); return; }
        this.camStream = stream;
        video.srcObject = stream;
        off.hidden = true;
        hint.textContent = '';
        this.enumerate();
      } catch (e) {
        off.hidden = false;
        hint.textContent = 'Could not access the camera: ' + (e && e.message ? e.message : e);
      }
    }

    _stopCam() {
      const video = this.$('#setPreview');
      if (video) video.srcObject = null;
      if (this.camStream) { this.camStream.getTracks().forEach((t) => t.stop()); this.camStream = null; }
    }

    _releaseAll() { this._stopMic(); this._stopCam(); }
  }

  /* ---------- inline SVG icons ---------- */
  function svgClose() { return '<svg viewBox="0 0 24 24" width="22" height="22"><path fill="currentColor" d="M19 6.41 17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/></svg>'; }
  function svgVolume() { return '<svg viewBox="0 0 24 24" width="20" height="20"><path fill="currentColor" d="M3 9v6h4l5 5V4L7 9H3zm13.5 3A4.5 4.5 0 0 0 14 7.97v8.05c1.48-.73 2.5-2.25 2.5-4.02zM14 3.23v2.06c2.89.86 5 3.54 5 6.71s-2.11 5.85-5 6.71v2.06c4.01-.91 7-4.49 7-8.77s-2.99-7.86-7-8.77z"/></svg>'; }
  function svgVideo() { return '<svg viewBox="0 0 24 24" width="20" height="20"><path fill="currentColor" d="M17 10.5V7a1 1 0 0 0-1-1H4a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-3.5l4 4v-11l-4 4z"/></svg>'; }
  function svgGear() { return '<svg viewBox="0 0 24 24" width="20" height="20"><path fill="currentColor" d="M19.14 12.94c.04-.31.06-.63.06-.94s-.02-.63-.07-.94l2.03-1.58a.5.5 0 0 0 .12-.64l-1.92-3.32a.5.5 0 0 0-.61-.22l-2.39.96a7.03 7.03 0 0 0-1.62-.94l-.36-2.54A.48.48 0 0 0 13.9 2h-3.84a.48.48 0 0 0-.48.41l-.36 2.54c-.59.24-1.13.56-1.62.94l-2.39-.96a.48.48 0 0 0-.6.22L2.69 8.47a.48.48 0 0 0 .12.64l2.03 1.58c-.05.31-.07.63-.07.94s.02.63.07.94l-2.03 1.58a.48.48 0 0 0-.12.64l1.92 3.32c.12.22.37.29.6.22l2.39-.96c.5.38 1.03.7 1.62.94l.36 2.54c.05.24.26.41.48.41h3.84c.24 0 .44-.17.48-.41l.36-2.54c.59-.24 1.13-.56 1.62-.94l2.39.96c.22.08.47 0 .6-.22l1.92-3.32a.48.48 0 0 0-.12-.64l-2.01-1.58zM12 15.6A3.6 3.6 0 1 1 12 8.4a3.6 3.6 0 0 1 0 7.2z"/></svg>'; }

  global.MeetSettingsModal = MeetSettingsModal;
  global.MeetSHORTCUTS = SHORTCUTS;
})(window);
