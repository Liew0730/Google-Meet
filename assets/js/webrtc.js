/* MeetWebRTC – P2P mesh connections, media management and active-speaker detection.
 * Uses the "perfect negotiation" pattern for offer collision handling. */
(function (global) {
  'use strict';

  const ICE_SERVERS = [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
    { urls: 'stun:stun2.l.google.com:19302' }
  ];

  /* ------------------------------------------------------------------ */
  /* Active speaker detection (Web Audio analyser)                       */
  /* ------------------------------------------------------------------ */
  class SpeakerDetector {
    constructor(onChange) {
      this.onChange = onChange || function () {};
      this.ctx = null;
      this.entries = new Map();
      this.timer = null;
      this.speaking = new Set();
      this.active = null;
      this.threshold = 0.018;
    }

    _ctx() {
      if (!this.ctx) {
        const AC = global.AudioContext || global.webkitAudioContext;
        if (!AC) return null;
        this.ctx = new AC();
      }
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(function () {});
      return this.ctx;
    }

    resume() { if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume().catch(function () {}); }

    watch(id, track, isLocal) {
      this.unwatch(id);
      const ctx = this._ctx();
      if (!ctx || !track) return;
      try {
        const src = ctx.createMediaStreamSource(new MediaStream([track]));
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 512;
        src.connect(analyser);
        this.entries.set(id, { src: src, analyser: analyser, buf: new Uint8Array(analyser.fftSize), track: track, isLocal: !!isLocal });
      } catch (e) { return; }
      if (!this.timer) this.timer = setInterval(() => this._poll(), 150);
    }

    unwatch(id) {
      const e = this.entries.get(id);
      if (e) { try { e.src.disconnect(); } catch (err) { /* ignore */ } this.entries.delete(id); }
      if (this.speaking.delete(id)) this._emit();
      if (!this.entries.size && this.timer) { clearInterval(this.timer); this.timer = null; }
    }

    _poll() {
      let loudest = null;
      let loudestLevel = 0;
      const now = new Set();
      this.entries.forEach((e, id) => {
        if (e.isLocal && !e.track.enabled) return;
        e.analyser.getByteTimeDomainData(e.buf);
        let sum = 0;
        for (let i = 0; i < e.buf.length; i++) { const v = (e.buf[i] - 128) / 128; sum += v * v; }
        const rms = Math.sqrt(sum / e.buf.length);
        if (rms > this.threshold) {
          now.add(id);
          if (rms > loudestLevel) { loudestLevel = rms; loudest = id; }
        }
      });
      let changed = now.size !== this.speaking.size;
      if (!changed) now.forEach((id) => { if (!this.speaking.has(id)) changed = true; });
      // Keep the previous active speaker briefly stable if nobody is above threshold.
      if (loudest !== this.active && (loudest !== null || changed)) changed = true;
      if (changed) {
        this.speaking = now;
        this.active = loudest;
        this._emit();
      }
    }

    _emit() { this.onChange(new Set(this.speaking), this.active); }

    close() {
      clearInterval(this.timer);
      this.timer = null;
      this.entries.forEach((e) => { try { e.src.disconnect(); } catch (err) { /* ignore */ } });
      this.entries.clear();
      if (this.ctx) { try { this.ctx.close(); } catch (e) { /* ignore */ } this.ctx = null; }
    }
  }

  /* ------------------------------------------------------------------ */
  /* MeetWebRTC                                                          */
  /* ------------------------------------------------------------------ */
  class MeetWebRTC {
    /**
     * @param {Object} o
     * @param {MeetSignaling} o.signaling
     * @param {string} o.localId
     */
    constructor(o) {
      this.signaling = o.signaling;
      this.localId = o.localId;
      this.peers = new Map();

      this.audioTrack = null;
      this.camTrack = null;
      this.screenTrack = null;
      this.screenStream = null;
      this.micEnabled = false;

      // The stream shown in the local tile; mutated in place so <video> stays attached.
      this.localVideoStream = new MediaStream();

      this.onRemoteStream = function () {};
      this.onPeerClosed = function () {};
      this.onScreenEnded = function () {};
      this.onSpeakers = function () {};
      this.onPeerState = function () {};

      this.detector = new SpeakerDetector((set, active) => this.onSpeakers(set, active));
    }

    /* ---------------- local media ---------------- */
    async acquireAudio(deviceId) {
      const audio = { echoCancellation: true, noiseSuppression: true, autoGainControl: true };
      if (deviceId) audio.deviceId = { ideal: deviceId };
      const s = await navigator.mediaDevices.getUserMedia({ audio: audio });
      return s.getAudioTracks()[0];
    }

    async acquireVideo(deviceId) {
      const video = { width: { ideal: 1280 }, height: { ideal: 720 }, frameRate: { ideal: 30 } };
      if (deviceId) video.deviceId = { ideal: deviceId };
      const s = await navigator.mediaDevices.getUserMedia({ video: video });
      return s.getVideoTracks()[0];
    }

    /**
     * Acquire microphone and camera independently, so a missing camera does not
     * prevent audio (and vice versa). Returns {mic, cam, errors}.
     */
    async getLocalMedia(opts) {
      const res = { mic: false, cam: false, errors: [] };
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        res.errors.push('Camera and microphone are not available. Use HTTPS or localhost.');
        return res;
      }
      if (opts.mic && !this.audioTrack) {
        try {
          this.audioTrack = await this.acquireAudio(opts.micId);
          this.audioTrack.enabled = true;
          this.micEnabled = true;
          this.detector.watch(this.localId, this.audioTrack, true);
          res.mic = true;
        } catch (e) { res.errors.push('Microphone: ' + (e.message || e.name)); }
      } else if (this.audioTrack) { res.mic = true; }

      if (opts.cam && !this.camTrack) {
        try {
          this.camTrack = await this.acquireVideo(opts.camId);
          this._watchCamEnd();
          res.cam = true;
        } catch (e) { res.errors.push('Camera: ' + (e.message || e.name)); }
      } else if (this.camTrack) { res.cam = true; }

      this._applyVideo();
      this._applyAudio();
      return res;
    }

    _watchCamEnd() {
      if (!this.camTrack) return;
      const t = this.camTrack;
      t.onended = () => { if (this.camTrack === t) { this.camTrack = null; this._applyVideo(); this.onCamLost && this.onCamLost(); } };
    }

    hasMic() { return !!this.audioTrack; }
    hasCam() { return !!this.camTrack; }
    isScreenSharing() { return !!this.screenTrack; }

    setMicEnabled(on) {
      this.micEnabled = !!on;
      if (this.audioTrack) this.audioTrack.enabled = !!on;
    }

    async setCamEnabled(on, deviceId) {
      if (on) {
        if (!this.camTrack) {
          this.camTrack = await this.acquireVideo(deviceId);
          this._watchCamEnd();
          this._applyVideo();
        }
      } else if (this.camTrack) {
        // Stopping the track turns the camera light off.
        this.camTrack.onended = null;
        this.camTrack.stop();
        this.camTrack = null;
        this._applyVideo();
      }
    }

    async switchMic(deviceId) {
      if (!this.audioTrack) return;
      const was = this.micEnabled;
      const track = await this.acquireAudio(deviceId);
      track.enabled = was;
      const old = this.audioTrack;
      this.audioTrack = track;
      this._applyAudio();
      this.detector.watch(this.localId, track, true);
      if (old) old.stop();
    }

    async switchCam(deviceId) {
      if (!this.camTrack) return; // camera currently off: new device is used when it is turned on
      const track = await this.acquireVideo(deviceId);
      const old = this.camTrack;
      old.onended = null;
      this.camTrack = track;
      this._watchCamEnd();
      this._applyVideo();
      old.stop();
    }

    async startScreenShare() {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getDisplayMedia) {
        throw new Error('Screen sharing is not supported in this browser.');
      }
      const stream = await navigator.mediaDevices.getDisplayMedia({ video: { cursor: 'always' }, audio: false });
      this.screenStream = stream;
      this.screenTrack = stream.getVideoTracks()[0];
      this.screenTrack.onended = () => {
        if (this.screenTrack) { this.stopScreenShare(); this.onScreenEnded(); }
      };
      this._applyVideo();
    }

    stopScreenShare() {
      if (!this.screenTrack) return false;
      this.screenTrack.onended = null;
      this.screenTrack.stop();
      if (this.screenStream) this.screenStream.getTracks().forEach((t) => t.stop());
      this.screenTrack = null;
      this.screenStream = null;
      this._applyVideo();
      return true;
    }

    currentVideoTrack() { return this.screenTrack || this.camTrack || null; }

    /** Stream (video + mic audio) used for local recording. */
    getRecordingStream() {
      const tracks = [];
      const v = this.currentVideoTrack();
      if (v) tracks.push(v);
      if (this.audioTrack) tracks.push(this.audioTrack);
      return tracks.length ? new MediaStream(tracks) : null;
    }

    _applyVideo() {
      const track = this.currentVideoTrack();
      this.localVideoStream.getVideoTracks().forEach((t) => this.localVideoStream.removeTrack(t));
      if (track) this.localVideoStream.addTrack(track);
      this.peers.forEach((p) => { if (p.videoSender) p.videoSender.replaceTrack(track).catch(function () {}); });
    }

    _applyAudio() {
      this.peers.forEach((p) => { if (p.audioSender) p.audioSender.replaceTrack(this.audioTrack).catch(function () {}); });
    }

    /* ---------------- peers ---------------- */
    /** Reconcile peer connections with the participant list. */
    syncPeers(participants) {
      const ids = new Set(participants.map((p) => p.id));
      participants.forEach((p) => {
        if (p.id !== this.localId && !this.peers.has(p.id)) this._createPeer(p.id);
      });
      Array.from(this.peers.keys()).forEach((id) => { if (!ids.has(id)) this.removePeer(id); });
    }

    _createPeer(id) {
      const pc = new RTCPeerConnection({ iceServers: ICE_SERVERS });
      const peer = {
        id: id,
        pc: pc,
        polite: this.localId < id,
        makingOffer: false,
        ignoreOffer: false,
        settingRemoteAnswer: false,
        queued: [],
        chain: Promise.resolve(),
        remoteStream: new MediaStream(),
        audioSender: null,
        videoSender: null
      };
      this.peers.set(id, peer);

      // Fixed transceivers keep m-line order stable and make replaceTrack trivial.
      const at = pc.addTransceiver(this.audioTrack || 'audio', { direction: 'sendrecv' });
      const vt = pc.addTransceiver(this.currentVideoTrack() || 'video', { direction: 'sendrecv' });
      peer.audioSender = at.sender;
      peer.videoSender = vt.sender;

      pc.ontrack = (e) => {
        if (!peer.remoteStream.getTracks().includes(e.track)) peer.remoteStream.addTrack(e.track);
        if (e.track.kind === 'audio') this.detector.watch(id, e.track, false);
        this.onRemoteStream(id, peer.remoteStream);
      };

      pc.onicecandidate = (e) => {
        if (e.candidate) this.signaling.sendSignal(id, 'candidate', { candidate: e.candidate.toJSON() });
      };

      pc.onnegotiationneeded = async () => {
        try {
          peer.makingOffer = true;
          await pc.setLocalDescription();
          await this.signaling.sendSignal(id, 'offer', { sdp: pc.localDescription.toJSON() });
        } catch (err) {
          console.warn('negotiation failed', err);
        } finally {
          peer.makingOffer = false;
        }
      };

      pc.oniceconnectionstatechange = () => {
        if (pc.iceConnectionState === 'failed') { try { pc.restartIce(); } catch (e) { /* ignore */ } }
      };

      pc.onconnectionstatechange = () => this.onPeerState(id, pc.connectionState);
      return peer;
    }

    handleSignal(from, type, payload) {
      if (from === this.localId) return;
      // Ignore signals from participants that are no longer in the room.
      if (!this.peers.has(from)) {
        const known = (this.signaling.participants || []).some((p) => p.id === from);
        if (!known) return;
        this._createPeer(from);
      }
      const peer = this.peers.get(from);
      peer.chain = peer.chain.then(() => this._process(peer, type, payload)).catch((e) => console.warn('signal error', e));
    }

    async _process(peer, type, payload) {
      const pc = peer.pc;
      if (pc.signalingState === 'closed') return;

      if (type === 'offer' || type === 'answer') {
        const desc = payload.sdp;
        if (!desc || !desc.type) return;
        const readyForOffer = !peer.makingOffer && (pc.signalingState === 'stable' || peer.settingRemoteAnswer);
        const collision = desc.type === 'offer' && !readyForOffer;
        peer.ignoreOffer = !peer.polite && collision;
        if (peer.ignoreOffer) return;

        peer.settingRemoteAnswer = desc.type === 'answer';
        await pc.setRemoteDescription(desc); // implicit rollback for the polite peer
        peer.settingRemoteAnswer = false;

        while (peer.queued.length) {
          const c = peer.queued.shift();
          try { await pc.addIceCandidate(c); } catch (e) { if (!peer.ignoreOffer) console.warn('candidate', e); }
        }

        if (desc.type === 'offer') {
          await pc.setLocalDescription();
          await this.signaling.sendSignal(peer.id, 'answer', { sdp: pc.localDescription.toJSON() });
        }
      } else if (type === 'candidate') {
        const cand = payload.candidate;
        if (!cand) return;
        if (!pc.remoteDescription) { peer.queued.push(cand); return; }
        try { await pc.addIceCandidate(cand); } catch (e) { if (!peer.ignoreOffer) console.warn('candidate', e); }
      }
    }

    removePeer(id) {
      const peer = this.peers.get(id);
      if (!peer) return;
      this.peers.delete(id);
      this.detector.unwatch(id);
      peer.pc.ontrack = peer.pc.onicecandidate = peer.pc.onnegotiationneeded = null;
      peer.pc.onconnectionstatechange = peer.pc.oniceconnectionstatechange = null;
      try { peer.pc.close(); } catch (e) { /* ignore */ }
      this.onPeerClosed(id);
    }

    /** Stop everything: tracks, screen share, peer connections, audio analysis. */
    closeAll() {
      Array.from(this.peers.keys()).forEach((id) => this.removePeer(id));
      this.stopScreenShare();
      [this.audioTrack, this.camTrack].forEach((t) => { if (t) { t.onended = null; t.stop(); } });
      this.audioTrack = null;
      this.camTrack = null;
      this.localVideoStream.getTracks().forEach((t) => this.localVideoStream.removeTrack(t));
      this.detector.close();
    }
  }

  global.MeetWebRTC = MeetWebRTC;
})(window);
