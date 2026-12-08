/* MeetSignaling – HTTP-polling signaling client for the PHP JSON API. */
(function (global) {
  'use strict';

  class MeetSignaling {
    /**
     * @param {Object} o
     * @param {string} o.code        meeting code xxx-xxxx-xxx
     * @param {string} o.id          this participant's id
     * @param {string} o.apiUrl      URL of api/signal.php
     * @param {number} [o.interval]  poll interval in ms (default 750)
     */
    constructor(o) {
      this.code = o.code;
      this.id = o.id;
      this.apiUrl = o.apiUrl;
      this.interval = o.interval || 750;
      this.state = { mic: false, cam: false, screen: false, hand: false, name: '' };
      this.lastEventId = 0;
      this.seen = new Set();          // event de-duplication
      this.participants = [];
      this.timer = null;
      this.running = false;
      this.inFlight = false;
      this.failures = 0;
      this.joined = false;

      // Callbacks (assigned by the app)
      this.onParticipants = function () {};
      this.onSignal = function () {};
      this.onEvent = function () {};
      this.onUserJoined = function () {};
      this.onUserLeft = function () {};
      this.onDisconnect = function () {};
    }

    async _post(payload, opts) {
      const res = await fetch(this.apiUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(Object.assign({ code: this.code, id: this.id }, payload)),
        cache: 'no-store',
        keepalive: !!(opts && opts.keepalive)
      });
      let data = null;
      try { data = await res.json(); } catch (e) { /* non-JSON */ }
      if (!data) throw new Error('Bad server response (' + res.status + ')');
      return data;
    }

    async join(name, mic, cam) {
      this.state.name = name;
      this.state.mic = !!mic;
      this.state.cam = !!cam;
      const data = await this._post({ action: 'join', name: name, mic: !!mic, cam: !!cam });
      if (!data.ok) throw new Error(data.error || 'Could not join the meeting');
      this.joined = true;
      this.lastEventId = data.lastEventId || 0;
      this.participants = data.participants || [];
      this.onParticipants(this.participants);
      return data;
    }

    start() {
      if (this.running) return;
      this.running = true;
      this._schedule(0);
    }

    stop() {
      this.running = false;
      clearTimeout(this.timer);
      this.timer = null;
    }

    _schedule(ms) {
      clearTimeout(this.timer);
      if (!this.running) return;
      this.timer = setTimeout(() => this._tick(), ms);
    }

    async _tick() {
      if (!this.running) return;
      if (this.inFlight) { this._schedule(this.interval); return; }
      this.inFlight = true;
      try {
        const data = await this._post({ action: 'heartbeat', since: this.lastEventId, state: this.state });
        this.failures = 0;
        if (!this.running) return;
        if (!data.ok) {
          if (data.rejoin) {
            // Removed as stale (e.g. tab was suspended): register again.
            await this.join(this.state.name, this.state.mic, this.state.cam);
          }
        } else {
          this._handle(data);
        }
      } catch (e) {
        this.failures++;
        if (this.failures >= 10) {
          this.stop();
          this.onDisconnect(e);
          return;
        }
      } finally {
        this.inFlight = false;
      }
      this._schedule(this.interval);
    }

    _handle(data) {
      if (typeof data.lastEventId === 'number' && data.lastEventId > this.lastEventId) {
        this.lastEventId = data.lastEventId;
      }
      this.participants = data.participants || [];
      this.onParticipants(this.participants);

      (data.signals || []).forEach((s) => this.onSignal(s.from, s.type, s.payload));

      (data.events || []).forEach((ev) => {
        if (this.seen.has(ev.id)) return;
        this.seen.add(ev.id);
        if (this.seen.size > 1000) {
          const first = this.seen.values().next().value;
          this.seen.delete(first);
        }
        if (ev.id > this.lastEventId) this.lastEventId = ev.id;
        if (ev.from === this.id) return; // own events are applied locally
        if (ev.type === 'user_joined') this.onUserJoined(ev.from, ev.name);
        else if (ev.type === 'user_left') this.onUserLeft(ev.from, ev.name);
        else this.onEvent(ev);
      });
    }

    /** Update local state; it is pushed with the next heartbeat. */
    setState(patch) {
      Object.assign(this.state, patch);
    }

    async sendSignal(to, type, payload) {
      try {
        return await this._post({ action: 'signal', to: to, type: type, payload: payload });
      } catch (e) {
        return { ok: false, error: String(e) };
      }
    }

    async sendEvent(type, data) {
      try {
        return await this._post({ action: 'event', type: type, data: data });
      } catch (e) {
        return { ok: false, error: String(e) };
      }
    }

    sendChat(text) { return this.sendEvent('chat', { text: text }); }
    sendReaction(emoji) { return this.sendEvent('reaction', { emoji: emoji }); }
    sendCaption(text, isFinal) { return this.sendEvent('caption', { text: text, final: !!isFinal }); }
    sendHand(raised) { this.state.hand = !!raised; return this.sendEvent('hand', { raised: !!raised }); }
    sendScreen(sharing) { this.state.screen = !!sharing; return this.sendEvent('screen', { sharing: !!sharing }); }

    async leave() {
      this.stop();
      if (!this.joined) return;
      this.joined = false;
      try {
        await this._post({ action: 'leave' }, { keepalive: true });
      } catch (e) { /* server cleans up stale participants anyway */ }
    }

    /** Best-effort leave when the tab is closed. */
    leaveBeacon() {
      if (!this.joined) return;
      this.joined = false;
      this.stop();
      try {
        const blob = new Blob([JSON.stringify({ action: 'leave', code: this.code, id: this.id })], { type: 'application/json' });
        navigator.sendBeacon(this.apiUrl, blob);
      } catch (e) { /* ignore */ }
    }
  }

  global.MeetSignaling = MeetSignaling;
})(window);
