<?php
declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');

const ROOM_DIR = __DIR__ . '/../data/rooms';
const CODE_REGEX = '/^[a-z0-9]{3}-[a-z0-9]{4}-[a-z0-9]{3}$/';
const STALE_SECONDS = 15;
const EVENT_LIMIT = 200;
const SIGNAL_QUEUE_LIMIT = 300;
const ALLOWED_EVENTS = ['chat', 'reaction', 'hand', 'caption', 'screen'];
const ALLOWED_SIGNALS = ['offer', 'answer', 'candidate'];

function respond(array $data, int $status = 200): void
{
    http_response_code($status);
    echo json_encode($data, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
    exit;
}

function fail(string $msg, int $status = 400): void
{
    respond(['ok' => false, 'error' => $msg], $status);
}

function clean_text($v, int $max): string
{
    $v = is_string($v) ? $v : '';
    $v = preg_replace('/[\x00-\x08\x0B\x0C\x0E-\x1F]/u', '', $v) ?? '';
    return mb_substr(trim($v), 0, $max);
}

function clean_id($v): ?string
{
    return (is_string($v) && preg_match('/^[A-Za-z0-9_-]{6,64}$/', $v)) ? $v : null;
}

/**
 * Open the room file with an exclusive lock, run $fn(array &$room) and write the
 * result back while still holding the lock. Returns whatever $fn returns.
 */
function with_room(string $code, callable $fn)
{
    $path = ROOM_DIR . '/' . $code . '.json';
    if (!is_dir(ROOM_DIR)) {
        @mkdir(ROOM_DIR, 0775, true);
    }
    $fp = @fopen($path, 'c+');
    if (!$fp) {
        fail('Room storage is not writable.', 500);
    }
    if (!flock($fp, LOCK_EX)) {
        fclose($fp);
        fail('Could not lock room.', 500);
    }
    $raw = stream_get_contents($fp);
    $room = $raw !== '' && $raw !== false ? json_decode($raw, true) : null;
    if (!is_array($room)) {
        $room = ['code' => $code, 'created' => time(), 'seq' => 0, 'participants' => [], 'signals' => [], 'events' => []];
    }
    $room['participants'] = (array)($room['participants'] ?? []);
    $room['signals'] = (array)($room['signals'] ?? []);
    $room['events'] = (array)($room['events'] ?? []);
    $room['seq'] = (int)($room['seq'] ?? 0);

    try {
        $result = $fn($room);
        if (empty($room['participants'])) {
            $room['participants'] = new stdClass();
        }
        if (empty($room['signals'])) {
            $room['signals'] = new stdClass();
        }
        ftruncate($fp, 0);
        rewind($fp);
        fwrite($fp, json_encode($room, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES));
        fflush($fp);
    } finally {
        flock($fp, LOCK_UN);
        fclose($fp);
    }
    return $result;
}

function push_event(array &$room, string $type, string $from, string $name, $data): array
{
    $room['seq']++;
    $ev = [
        'id' => $room['seq'],
        'type' => $type,
        'from' => $from,
        'name' => $name,
        'data' => $data,
        'ts' => (int)round(microtime(true) * 1000),
    ];
    $room['events'][] = $ev;
    if (count($room['events']) > EVENT_LIMIT) {
        $room['events'] = array_slice($room['events'], -EVENT_LIMIT);
    }
    return $ev;
}

function remove_participant(array &$room, string $id, bool $announce): void
{
    if (!isset($room['participants'][$id])) {
        return;
    }
    $name = (string)($room['participants'][$id]['name'] ?? '');
    unset($room['participants'][$id], $room['signals'][$id]);
    if ($announce) {
        push_event($room, 'user_left', $id, $name, null);
    }
}

function cleanup_stale(array &$room): void
{
    $now = time();
    foreach (array_keys($room['participants']) as $pid) {
        $last = (int)($room['participants'][$pid]['lastSeen'] ?? 0);
        if ($now - $last > STALE_SECONDS) {
            remove_participant($room, (string)$pid, true);
        }
    }
}

function public_participants(array $room): array
{
    $out = [];
    foreach ($room['participants'] as $pid => $p) {
        $out[] = [
            'id' => (string)$pid,
            'name' => $p['name'] ?? 'Guest',
            'mic' => (bool)($p['mic'] ?? false),
            'cam' => (bool)($p['cam'] ?? false),
            'screen' => (bool)($p['screen'] ?? false),
            'hand' => (bool)($p['hand'] ?? false),
            'joined' => (int)($p['joined'] ?? 0),
        ];
    }
    usort($out, static fn($a, $b) => $a['joined'] <=> $b['joined']);
    return $out;
}

$body = json_decode((string)file_get_contents('php://input'), true);
if (!is_array($body)) {
    fail('Invalid JSON body.');
}

$action = (string)($body['action'] ?? '');
$code = strtolower(trim((string)($body['code'] ?? '')));
if (!preg_match(CODE_REGEX, $code)) {
    fail('Invalid meeting code.');
}
$pid = clean_id($body['id'] ?? null);
if ($pid === null) {
    fail('Invalid participant id.');
}

try {
    switch ($action) {
        case 'join':
            $name = clean_text($body['name'] ?? '', 60) ?: 'Guest';
            $mic = !empty($body['mic']);
            $cam = !empty($body['cam']);
            $result = with_room($code, function (array &$room) use ($pid, $name, $mic, $cam) {
                cleanup_stale($room);
                $isNew = !isset($room['participants'][$pid]);
                $now = time();
                $room['participants'][$pid] = [
                    'name' => $name,
                    'mic' => $mic,
                    'cam' => $cam,
                    'screen' => false,
                    'hand' => false,
                    'joined' => $isNew ? $now : (int)($room['participants'][$pid]['joined'] ?? $now),
                    'lastSeen' => $now,
                ];
                $room['signals'][$pid] = [];
                push_event($room, 'user_joined', $pid, $name, null);
                return [
                    'participants' => public_participants($room),
                    'lastEventId' => $room['seq'],
                ];
            });
            respond(['ok' => true] + $result);

        case 'heartbeat':
            $since = (int)($body['since'] ?? 0);
            $state = is_array($body['state'] ?? null) ? $body['state'] : [];
            $result = with_room($code, function (array &$room) use ($pid, $since, $state) {
                if (!isset($room['participants'][$pid])) {
                    return null;
                }
                $p = &$room['participants'][$pid];
                $p['lastSeen'] = time();
                foreach (['mic', 'cam', 'screen', 'hand'] as $k) {
                    if (array_key_exists($k, $state)) {
                        $p[$k] = (bool)$state[$k];
                    }
                }
                if (isset($state['name'])) {
                    $n = clean_text($state['name'], 60);
                    if ($n !== '') {
                        $p['name'] = $n;
                    }
                }
                unset($p);

                cleanup_stale($room);

                $signals = $room['signals'][$pid] ?? [];
                $room['signals'][$pid] = [];

                $events = [];
                foreach ($room['events'] as $ev) {
                    if ($ev['id'] > $since) {
                        $events[] = $ev;
                    }
                }
                return [
                    'participants' => public_participants($room),
                    'signals' => array_values($signals),
                    'events' => $events,
                    'lastEventId' => $room['seq'],
                ];
            });
            if ($result === null) {
                respond(['ok' => false, 'error' => 'not_joined', 'rejoin' => true], 404);
            }
            respond(['ok' => true] + $result);

        case 'signal':
            $to = clean_id($body['to'] ?? null);
            $type = (string)($body['type'] ?? '');
            if ($to === null || !in_array($type, ALLOWED_SIGNALS, true)) {
                fail('Invalid signal.');
            }
            $payload = $body['payload'] ?? null;
            if (!is_array($payload)) {
                fail('Invalid signal payload.');
            }
            if (strlen(json_encode($payload)) > 100000) {
                fail('Signal too large.', 413);
            }
            $delivered = with_room($code, function (array &$room) use ($pid, $to, $type, $payload) {
                if (!isset($room['participants'][$pid]) || !isset($room['participants'][$to])) {
                    return false;
                }
                $room['participants'][$pid]['lastSeen'] = time();
                $queue = $room['signals'][$to] ?? [];
                $queue[] = ['from' => $pid, 'type' => $type, 'payload' => $payload, 'ts' => time()];
                if (count($queue) > SIGNAL_QUEUE_LIMIT) {
                    $queue = array_slice($queue, -SIGNAL_QUEUE_LIMIT);
                }
                $room['signals'][$to] = $queue;
                return true;
            });
            respond(['ok' => true, 'delivered' => $delivered]);

        case 'event':
            $type = (string)($body['type'] ?? '');
            if (!in_array($type, ALLOWED_EVENTS, true)) {
                fail('Invalid event type.');
            }
            $data = $body['data'] ?? null;
            // Sanitise per-type payloads so nothing arbitrary is stored.
            switch ($type) {
                case 'chat':
                    $data = ['text' => clean_text(is_array($data) ? ($data['text'] ?? '') : '', 1000)];
                    if ($data['text'] === '') {
                        fail('Empty message.');
                    }
                    break;
                case 'reaction':
                    $data = ['emoji' => clean_text(is_array($data) ? ($data['emoji'] ?? '') : '', 8)];
                    if ($data['emoji'] === '') {
                        fail('Empty reaction.');
                    }
                    break;
                case 'hand':
                    $data = ['raised' => is_array($data) && !empty($data['raised'])];
                    break;
                case 'caption':
                    $data = [
                        'text' => clean_text(is_array($data) ? ($data['text'] ?? '') : '', 300),
                        'final' => is_array($data) && !empty($data['final']),
                    ];
                    break;
                case 'screen':
                    $data = ['sharing' => is_array($data) && !empty($data['sharing'])];
                    break;
            }
            $ev = with_room($code, function (array &$room) use ($pid, $type, $data) {
                if (!isset($room['participants'][$pid])) {
                    return null;
                }
                $p = &$room['participants'][$pid];
                $p['lastSeen'] = time();
                if ($type === 'hand') {
                    $p['hand'] = $data['raised'];
                } elseif ($type === 'screen') {
                    $p['screen'] = $data['sharing'];
                }
                $name = (string)($p['name'] ?? 'Guest');
                unset($p);
                return push_event($room, $type, $pid, $name, $data);
            });
            if ($ev === null) {
                respond(['ok' => false, 'error' => 'not_joined', 'rejoin' => true], 404);
            }
            respond(['ok' => true, 'event' => $ev]);

        case 'leave':
            with_room($code, function (array &$room) use ($pid) {
                remove_participant($room, $pid, true);
                return true;
            });
            respond(['ok' => true]);

        default:
            fail('Unknown action.');
    }
} catch (Throwable $e) {
    fail('Server error.', 500);
}
