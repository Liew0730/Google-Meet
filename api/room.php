<?php
declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');

const ROOM_DIR = __DIR__ . '/../data/rooms';
const CODE_REGEX = '/^[a-z0-9]{3}-[a-z0-9]{4}-[a-z0-9]{3}$/';

function respond(array $data, int $status = 200): void
{
    http_response_code($status);
    echo json_encode($data, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
    exit;
}

/** Normalise user input (code, "abcdefghij", or a full URL) into xxx-xxxx-xxx or return null. */
function normalize_code(string $input): ?string
{
    $input = strtolower(trim($input));
    if ($input === '') {
        return null;
    }
    // Pull the code out of a URL such as https://host/GoogleMeet/room.php?code=abc-defg-hij
    if (preg_match('/[?&]code=([a-z0-9-]+)/', $input, $m)) {
        $input = $m[1];
    } elseif (preg_match('#/([a-z0-9]{3}-[a-z0-9]{4}-[a-z0-9]{3})(?:[/?\#]|$)#', $input, $m)) {
        $input = $m[1];
    }
    $raw = preg_replace('/[^a-z0-9]/', '', $input);
    if (strlen($raw) !== 10) {
        return null;
    }
    $code = substr($raw, 0, 3) . '-' . substr($raw, 3, 4) . '-' . substr($raw, 7, 3);
    return preg_match(CODE_REGEX, $code) ? $code : null;
}

function generate_code(): string
{
    $chars = 'abcdefghijklmnopqrstuvwxyz';
    $pick = static function (int $n) use ($chars): string {
        $s = '';
        for ($i = 0; $i < $n; $i++) {
            $s .= $chars[random_int(0, strlen($chars) - 1)];
        }
        return $s;
    };
    return $pick(3) . '-' . $pick(4) . '-' . $pick(3);
}

function room_path(string $code): string
{
    return ROOM_DIR . '/' . $code . '.json';
}

function create_room_file(string $code): bool
{
    if (!is_dir(ROOM_DIR) && !@mkdir(ROOM_DIR, 0775, true)) {
        return false;
    }
    $room = [
        'code' => $code,
        'created' => time(),
        'seq' => 0,
        'participants' => new stdClass(),
        'signals' => new stdClass(),
        'events' => [],
    ];
    $fp = @fopen(room_path($code), 'c+');
    if (!$fp) {
        return false;
    }
    flock($fp, LOCK_EX);
    if (fstat($fp)['size'] === 0) {
        fwrite($fp, json_encode($room));
    }
    flock($fp, LOCK_UN);
    fclose($fp);
    return true;
}

function base_url(): string
{
    $https = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off')
        || (($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https');
    $scheme = $https ? 'https' : 'http';
    $host = $_SERVER['HTTP_HOST'] ?? 'localhost';
    $dir = rtrim(str_replace('\\', '/', dirname(dirname($_SERVER['SCRIPT_NAME'] ?? '/api/room.php'))), '/');
    return $scheme . '://' . $host . $dir;
}

function room_url(string $code): string
{
    return base_url() . '/room.php?code=' . $code;
}

/** Remove room files that have been idle for more than 24 hours (housekeeping). */
function prune_old_rooms(): void
{
    foreach (glob(ROOM_DIR . '/*.json') ?: [] as $file) {
        if (time() - (int)@filemtime($file) > 86400) {
            @unlink($file);
        }
    }
}

$body = json_decode((string)file_get_contents('php://input'), true);
if (!is_array($body)) {
    $body = [];
}
$action = (string)($body['action'] ?? $_GET['action'] ?? '');

try {
    switch ($action) {
        case 'create':
            if (mt_rand(1, 20) === 1) {
                prune_old_rooms();
            }
            $code = '';
            for ($i = 0; $i < 20; $i++) {
                $candidate = generate_code();
                if (!file_exists(room_path($candidate))) {
                    $code = $candidate;
                    break;
                }
            }
            if ($code === '' || !create_room_file($code)) {
                respond(['ok' => false, 'error' => 'Could not create the meeting room. Check that data/rooms is writable.'], 500);
            }
            respond(['ok' => true, 'code' => $code, 'url' => room_url($code)]);

        case 'validate':
            $code = normalize_code((string)($body['code'] ?? $_GET['code'] ?? ''));
            if ($code === null) {
                respond(['ok' => false, 'error' => 'Check the meeting code and try again.'], 400);
            }
            // A valid code without a room file gets its room created on demand.
            if (!file_exists(room_path($code)) && !create_room_file($code)) {
                respond(['ok' => false, 'error' => 'Could not open the meeting room.'], 500);
            }
            respond(['ok' => true, 'code' => $code, 'url' => room_url($code)]);

        default:
            respond(['ok' => false, 'error' => 'Unknown action.'], 400);
    }
} catch (Throwable $e) {
    respond(['ok' => false, 'error' => 'Server error.'], 500);
}
