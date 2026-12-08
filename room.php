<?php
declare(strict_types=1);

$v = static fn(string $f): string => (string)@filemtime(__DIR__ . '/' . $f);

// Sanitise the meeting code: lowercase, strip junk, enforce xxx-xxxx-xxx.
$raw = strtolower(preg_replace('/[^a-zA-Z0-9]/', '', (string)($_GET['code'] ?? '')) ?? '');
$code = strlen($raw) === 10 ? substr($raw, 0, 3) . '-' . substr($raw, 3, 4) . '-' . substr($raw, 7, 3) : '';
$valid = $code !== '';
// Normalise the URL if the code was typed in another format.
if ($valid && ($_GET['code'] ?? '') !== $code) {
    header('Location: room.php?code=' . $code);
    exit;
}
$e = static fn(string $s): string => htmlspecialchars($s, ENT_QUOTES, 'UTF-8');
?><!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <title><?= $valid ? $e($code) . ' – Google Meet' : 'Google Meet' ?></title>
  <meta name="theme-color" content="#202124">
  <link rel="stylesheet" href="assets/css/style.css?v=<?= $v('assets/css/style.css') ?>">
</head>
<body data-page="room" data-code="<?= $e($code) ?>">

<?php if (!$valid): ?>
<main class="center-screen">
  <h1>Check your meeting code</h1>
  <p class="muted">The meeting code is invalid. Codes look like <strong>abc-defg-hij</strong>.</p>
  <a class="btn btn-primary" href="index.php">Return to home screen</a>
</main>
<?php else: ?>

<!-- ============ LOBBY ============ -->
<main id="lobby" class="lobby">
  <div class="lobby-left">
    <div class="preview">
      <video id="lobbyVideo" autoplay muted playsinline></video>
      <div class="preview-off" id="lobbyOff"><span id="lobbyOffText">Camera is off</span></div>
      <div class="preview-msg" id="lobbyMsg" hidden></div>
      <div class="preview-controls">
        <button class="round-btn" id="lobbyMic" aria-label="Turn off microphone (Ctrl + D)" title="Turn off microphone (Ctrl + D)"></button>
        <button class="round-btn" id="lobbyCam" aria-label="Turn off camera (Ctrl + E)" title="Turn off camera (Ctrl + E)"></button>
      </div>
      <button class="icon-btn preview-settings" id="lobbySettings" aria-label="Settings" title="Settings"></button>
    </div>
    <p class="muted small" id="lobbyState">Microphone and camera are on</p>
  </div>
  <div class="lobby-right">
    <h1>Ready to join?</h1>
    <p class="muted">Meeting code: <strong><?= $e($code) ?></strong></p>
    <label class="field-label" for="lobbyName">Your name</label>
    <input class="input" id="lobbyName" type="text" maxlength="60" autocomplete="off" placeholder="Your name">
    <div class="lobby-btns">
      <button class="btn btn-primary btn-lg" id="joinNowBtn">Join now</button>
      <button class="btn btn-outline btn-lg" id="presentNowBtn"></button>
    </div>
    <p class="field-error" id="lobbyError" role="alert" hidden></p>
    <a class="back-link" href="index.php">Return to home screen</a>
  </div>
</main>

<!-- ============ MEETING ============ -->
<div id="meeting" class="meeting" hidden>
  <div class="stage-wrap" id="stageWrap">
    <div class="stage" id="stage">
      <div class="grid" id="grid"></div>
      <div class="rec-badge" id="recBadge" hidden><i></i><span>REC</span> <span id="recTime">00:00</span></div>
      <div class="captions" id="captions" aria-live="polite"></div>
      <div class="reaction-layer" id="reactionLayer" aria-hidden="true"></div>
    </div>

    <aside class="drawer" id="drawer" hidden>
      <!-- Meeting details -->
      <section class="panel" id="panelInfo" hidden>
        <div class="panel-head"><h2>Meeting details</h2><button class="icon-btn" data-drawer-close aria-label="Close"></button></div>
        <div class="panel-body">
          <h3 class="panel-sub">Joining information</h3>
          <p class="muted small">Meeting link</p>
          <p class="info-url" id="infoUrl"></p>
          <button class="btn btn-outline" id="infoCopy"></button>
          <p class="muted small mt">Meeting code</p>
          <p class="info-code" id="infoCode"></p>
          <p class="muted small mt">To invite someone, share the meeting link or the meeting code above. They can paste either one into the "Enter a code or link" box on the home screen to join.</p>
        </div>
      </section>

      <!-- People -->
      <section class="panel" id="panelPeople" hidden>
        <div class="panel-head"><h2>People</h2><button class="icon-btn" data-drawer-close aria-label="Close"></button></div>
        <div class="panel-body">
          <button class="btn btn-primary btn-block" id="addOthers"></button>
          <div class="search-box"><span id="searchIcon"></span>
            <input class="search-input" id="peopleSearch" type="text" placeholder="Search for people" autocomplete="off" aria-label="Search for people"></div>
          <div class="list-head"><span>In call</span><span class="count-badge" id="peopleBadge">0</span></div>
          <ul class="people-list" id="peopleList"></ul>
        </div>
      </section>

      <!-- Chat -->
      <section class="panel" id="panelChat" hidden>
        <div class="panel-head"><h2>In-call messages</h2><button class="icon-btn" data-drawer-close aria-label="Close"></button></div>
        <div class="chat-list" id="chatList">
          <div class="chat-empty" id="chatEmpty">No messages yet. Messages can only be seen by people in the call and are deleted when the call ends.</div>
        </div>
        <div class="chat-foot">
          <div class="quick-emojis" id="quickEmojis"></div>
          <form class="chat-form" id="chatForm" autocomplete="off">
            <input class="chat-input" id="chatInput" type="text" maxlength="1000" placeholder="Send a message" aria-label="Send a message">
            <button class="icon-btn" id="chatSend" type="submit" aria-label="Send message" title="Send message"></button>
          </form>
        </div>
      </section>
    </aside>
  </div>

  <footer class="bar" id="bar">
    <div class="bar-left"><span id="barTime"></span><span class="bar-sep">|</span><span id="barCode"></span></div>

    <div class="bar-center">
      <button class="ctl" id="btnMic" aria-label="Turn off microphone" title="Turn off microphone (Ctrl + D)"></button>
      <button class="ctl" id="btnCam" aria-label="Turn off camera" title="Turn off camera (Ctrl + E)"></button>
      <button class="ctl" id="btnCaps" aria-label="Turn on captions" title="Turn on captions (C)" aria-pressed="false"></button>
      <div class="react-wrap">
        <button class="ctl" id="btnReact" aria-label="Send a reaction" title="Send a reaction" aria-haspopup="true"></button>
        <div class="react-popup" id="reactPopup" hidden></div>
      </div>
      <button class="ctl" id="btnScreen" aria-label="Present now" title="Present now" aria-pressed="false"></button>
      <button class="ctl" id="btnHand" aria-label="Raise hand" title="Raise hand" aria-pressed="false"></button>
      <button class="ctl" id="btnRec" aria-label="Start recording" title="Start recording" aria-pressed="false"></button>
      <button class="ctl" id="btnSettings" aria-label="Settings" title="Settings"></button>
      <button class="ctl ctl-leave" id="btnLeave" aria-label="Leave call" title="Leave call"></button>
    </div>

    <div class="bar-right">
      <button class="ctl ctl-flat" id="btnInfo" aria-label="Meeting details" title="Meeting details" aria-pressed="false"></button>
      <button class="ctl ctl-flat" id="btnPeople" aria-label="People" title="People" aria-pressed="false"><span class="badge" id="peopleCount">1</span></button>
      <button class="ctl ctl-flat" id="btnChat" aria-label="Chat with everyone" title="Chat with everyone" aria-pressed="false"><span class="badge badge-red" id="chatBadge" hidden>0</span></button>
    </div>
  </footer>
</div>

<!-- ============ EXIT ============ -->
<main id="exit" class="exit" hidden>
  <h1>You left the meeting</h1>
  <div class="exit-actions">
    <button class="btn btn-outline" id="rejoinBtn">Rejoin</button>
    <a class="btn btn-primary" href="index.php" id="homeBtn">Return to home screen</a>
  </div>
  <div class="feedback-card">
    <h2>How was the audio and video quality?</h2>
    <div class="stars" id="stars" role="radiogroup" aria-label="Audio and video quality"></div>
    <p class="star-label" id="starLabel">&nbsp;</p>
    <p class="thanks" id="thanks" hidden>Thank you for your feedback!</p>
  </div>
  <p class="muted" id="countdown">Returning to the home screen in 60 seconds</p>
</main>

<div class="toast" id="toast" role="status" aria-live="polite" hidden></div>

<script src="assets/js/settings.js?v=<?= $v('assets/js/settings.js') ?>"></script>
<script src="assets/js/signaling.js?v=<?= $v('assets/js/signaling.js') ?>"></script>
<script src="assets/js/webrtc.js?v=<?= $v('assets/js/webrtc.js') ?>"></script>
<script src="assets/js/app.js?v=<?= $v('assets/js/app.js') ?>"></script>
<?php endif; ?>
</body>
</html>
