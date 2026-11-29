<?php
declare(strict_types=1);

date_default_timezone_set('Asia/Karachi');

const CATEGORIES = ['Harassment', 'Theft', 'Facilities hazard', 'Lighting', 'Medical', 'Other'];
const STATUSES   = ['New', 'In review', 'Resolved'];
const SEVERITIES = ['Low', 'Medium', 'High'];

// Session cookie hardening
$https = !empty($_SERVER['HTTPS']) || ($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https';
session_set_cookie_params(['httponly' => true, 'samesite' => 'Lax', 'secure' => $https]);
session_start();

require __DIR__ . '/../config/db.php';   // gives $conn

// One CSRF token per session
if (empty($_SESSION['csrf'])) {
    $_SESSION['csrf'] = bin2hex(random_bytes(32));
}

// HTML-encode a value for output
function e(string $value): string
{
    return htmlspecialchars($value, ENT_QUOTES, 'UTF-8');
}

// Send a JSON response and stop
function json_response(array $data, int $status = 200): never
{
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode($data);
    exit;
}

function is_api(): bool
{
    return str_contains(str_replace('\\', '/', $_SERVER['SCRIPT_NAME'] ?? ''), '/api/');
}

// Returns the logged-in user as ['id' => int, 'username' => string, 'role' => string].
// Pages redirect to login; API calls get a 401.
function require_login(): array
{
    if (empty($_SESSION['user_id'])) {
        if (is_api()) {
            json_response(['error' => 'Not logged in'], 401);
        }
        header('Location: login.php');
        exit;
    }
    return [
        'id'       => (int) $_SESSION['user_id'],
        'username' => (string) $_SESSION['username'],
        'role'     => (string) $_SESSION['role'],
    ];
}

// Like require_login but also demands a role; other roles get 403.
function require_role(string $role): array
{
    $user = require_login();
    if ($user['role'] !== $role) {
        json_response(['error' => 'You do not have permission to do that.'], 403);
    }
    return $user;
}

// For POST/PUT/DELETE: token comes in the X-CSRF-Token header (fetch) or a form field
function check_csrf(): void
{
    $token = $_SERVER['HTTP_X_CSRF_TOKEN'] ?? ($_POST['csrf'] ?? '');
    if (!is_string($token) || !hash_equals($_SESSION['csrf'], $token)) {
        if (is_api()) {
            json_response(['error' => 'Invalid CSRF token'], 403);
        }
        http_response_code(403);
        exit('Invalid CSRF token.');
    }
}

// Decode the JSON request body (empty array if missing or invalid)
function read_json_body(): array
{
    $data = json_decode(file_get_contents('php://input') ?: '', true);
    return is_array($data) ? $data : [];
}

// Accepts 5 or "5"; rejects true, 5.5, "abc", arrays
function int_value(mixed $v): ?int
{
    if (is_int($v)) return $v;
    if (is_string($v) && ctype_digit($v)) return (int) $v;
    return null;
}

function write_audit(PDO $conn, array $user, string $action): void
{
    $stmt = $conn->prepare('INSERT INTO audit_log (user_id, role, action) VALUES (:uid, :role, :action)');
    $stmt->execute([':uid' => $user['id'], ':role' => $user['role'], ':action' => $action]);
}
