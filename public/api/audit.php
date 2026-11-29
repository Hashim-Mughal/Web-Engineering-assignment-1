<?php
// Staff-only audit trail (latest 50 actions).
require __DIR__ . '/../../src/bootstrap.php';
require_role('staff');
if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    header('Allow: GET');
    json_response(['error' => 'Method not allowed'], 405);
}
$rows = $conn->query(
    'SELECT a.created_at, a.role, a.action, u.username
     FROM audit_log a LEFT JOIN users u ON u.id = a.user_id
     ORDER BY a.id DESC LIMIT 50'
)->fetchAll();
json_response(['audit' => array_map(fn(array $r): array => [
    'at' => $r['created_at'], 'role' => $r['role'], 'user' => $r['username'], 'action' => $r['action'],
], $rows)]);
