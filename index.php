<?php
declare(strict_types=1);
$v = static fn(string $f): string => (string)@filemtime(__DIR__ . '/' . $f);
?><!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Google Meet – Video calls and meetings for everyone</title>
  <meta name="theme-color" content="#202124">
  <link rel="stylesheet" href="assets/css/style.css?v=<?= $v('assets/css/style.css') ?>">
</head>
<body data-page="home">

<header class="topbar">
  <a class="brand" href="index.php" aria-label="Google Meet home">
    <svg class="brand-logo" viewBox="0 0 48 48" width="34" height="34" aria-hidden="true">
      <path fill="#00832d" d="M4 30v-6l8 0v6z"/>
      <path fill="#0066da" d="M4 18h8v6H4z"/>
      <path fill="#e94235" d="M12 6v12H4z"/>
      <path fill="#2684fc" d="M12 18v6h8l8-6z"/>
      <path fill="#00ac47" d="M12 24v6H4z"/>
      <path fill="#ffba00" d="M12 6h18a4 4 0 0 1 4 4v7l-6 5.5V18H12z"/>
      <path fill="#00ac47" d="M12 24h16v-1.5L34 17v14a4 4 0 0 1-4 4H12z"/>
      <path fill="#00ac47" d="M34 17l10-8v26l-10-8z"/>
    </svg>
    <span class="brand-text"><span class="brand-google">Google</span> Meet</span>
  </a>
  <div class="topbar-right">
    <span class="clock" id="clock"></span>
    <div class="menu-wrap">
      <button class="icon-btn" id="helpBtn" aria-haspopup="true" aria-expanded="false" aria-label="Support" title="Support"></button>
      <div class="menu" id="helpMenu" hidden>
        <button class="menu-item" id="helpShortcuts"></button>
        <button class="menu-item" id="helpFeedback"></button>
      </div>
    </div>
    <button class="icon-btn" id="settingsBtn" aria-label="Settings" title="Settings"></button>
    <div class="menu-wrap">
      <button class="avatar-btn" id="profileBtn" aria-haspopup="true" aria-expanded="false" aria-label="Account" title="Account"><span class="avatar" id="profileAvatar">G</span></button>
      <div class="menu profile-menu" id="profileMenu" hidden>
        <div class="profile-head">
          <span class="avatar avatar-lg" id="profileAvatarLg">G</span>
          <div class="profile-name" id="profileName">Google User</div>
        </div>
        <label class="field-label" for="nameInput">Display name</label>
        <input class="input" id="nameInput" type="text" maxlength="60" autocomplete="off" placeholder="Your name">
        <button class="btn btn-primary btn-block" id="saveNameBtn">Save name</button>
      </div>
    </div>
  </div>
</header>

<main class="home">
  <section class="hero">
    <h1>Video calls and meetings for everyone</h1>
    <p class="subtitle">Connect, collaborate and celebrate from anywhere with Google Meet</p>

    <div class="hero-actions">
      <div class="menu-wrap">
        <button class="btn btn-primary btn-lg" id="newMeetingBtn" aria-haspopup="true" aria-expanded="false"></button>
        <div class="menu menu-up" id="newMenu" hidden>
          <button class="menu-item" id="createLater"></button>
          <button class="menu-item" id="startInstant"></button>
        </div>
      </div>
      <div class="join-box">
        <div class="code-field">
          <span class="code-icon" id="codeIcon"></span>
          <input class="code-input" id="codeInput" type="text" placeholder="Enter a code or link" autocomplete="off" spellcheck="false" aria-label="Enter a meeting code or link">
        </div>
        <button class="btn btn-text" id="joinBtn" disabled>Join</button>
      </div>
    </div>
    <p class="field-error" id="codeError" role="alert" hidden></p>
    <hr class="divider">
    <p class="learn">Meetings are peer-to-peer and use your browser's camera and microphone.</p>
  </section>

  <section class="carousel" id="carousel" aria-roledescription="carousel">
    <div class="slides" id="slides"></div>
    <div class="carousel-nav">
      <button class="icon-btn" id="prevSlide" aria-label="Previous"></button>
      <div class="dots" id="dots"></div>
      <button class="icon-btn" id="nextSlide" aria-label="Next"></button>
    </div>
  </section>
</main>

<!-- Meeting-for-later modal -->
<div class="modal-backdrop" id="linkModal" hidden>
  <div class="modal" role="dialog" aria-modal="true" aria-labelledby="linkTitle">
    <div class="modal-head"><h2 id="linkTitle">Here's your joining information</h2>
      <button class="icon-btn" data-close aria-label="Close"></button></div>
    <div class="modal-body">
      <p class="muted">Send this to people you want to meet with. Be sure to save it so you can use it later, too.</p>
      <div class="link-row">
        <input class="input" id="linkInput" readonly aria-label="Meeting link">
        <button class="icon-btn" id="copyLinkBtn" aria-label="Copy meeting link" title="Copy meeting link"></button>
      </div>
      <p class="muted small">Meeting code: <strong id="linkCode"></strong></p>
    </div>
    <div class="modal-foot">
      <button class="btn btn-text" data-close>Close</button>
      <a class="btn btn-primary" id="linkJoin" href="#">Join now</a>
    </div>
  </div>
</div>

<!-- Keyboard shortcuts modal -->
<div class="modal-backdrop" id="shortcutsModal" hidden>
  <div class="modal" role="dialog" aria-modal="true" aria-labelledby="scTitle">
    <div class="modal-head"><h2 id="scTitle">Keyboard shortcuts</h2>
      <button class="icon-btn" data-close aria-label="Close"></button></div>
    <div class="modal-body"><table class="shortcut-table"><tbody id="scBody"></tbody></table></div>
    <div class="modal-foot"><button class="btn btn-primary" data-close>Got it</button></div>
  </div>
</div>

<!-- Report feedback modal -->
<div class="modal-backdrop" id="feedbackModal" hidden>
  <div class="modal" role="dialog" aria-modal="true" aria-labelledby="fbTitle">
    <div class="modal-head"><h2 id="fbTitle">Report feedback</h2>
      <button class="icon-btn" data-close aria-label="Close"></button></div>
    <div class="modal-body">
      <label class="field-label" for="fbText">Describe your feedback</label>
      <textarea class="input textarea" id="fbText" rows="5" maxlength="1000" placeholder="Tell us what happened or what could be better"></textarea>
      <p class="field-error" id="fbError" hidden>Please enter some feedback first.</p>
    </div>
    <div class="modal-foot">
      <button class="btn btn-text" data-close>Cancel</button>
      <button class="btn btn-primary" id="fbSend">Send</button>
    </div>
  </div>
</div>

<div class="toast" id="toast" role="status" aria-live="polite" hidden></div>

<script src="assets/js/settings.js?v=<?= $v('assets/js/settings.js') ?>"></script>
<script src="assets/js/app.js?v=<?= $v('assets/js/app.js') ?>"></script>
</body>
</html>
