<?php
// Staff triage: change a report's status (PUT) or add a staff note (POST).
require __DIR__ . '/../../src/bootstrap.php';
$user = require_role('staff');                 // 401 if no session, 403 for students

// Allowed status changes (see docs/status-flow.png). A report must be reviewed before it can be resolved.
const TRANSITIONS = [
    'New'       => ['In review'],
    'In review' => ['New', 'Resolved'],
    'Resolved'  => ['In review'],          // reopen
];

$method = $_SERVER['REQUEST_METHOD'];
if (!in_array($method, ['POST', 'PUT'], true)) {
    header('Allow: POST, PUT');
    json_response(['error' => 'Method not allowed'], 405);
}
check_csrf();
$in = read_json_body();

$id = int_value($in['id'] ?? null);
if ($id === null || $id < 1) json_response(['error' => 'A valid report id is required.'], 422);

$stmt = $conn->prepare('SELECT id, tracking_id, status FROM reports WHERE id = :id');
$stmt->execute([':id' => $id]);
$report = $stmt->fetch();
if (!$report) json_response(['error' => 'Report not found.'], 404);

if ($method === 'PUT') {
    $status = isset($in['status']) && is_string($in['status']) ? $in['status'] : '';
    if (!in_array($status, STATUSES, true)) {
        json_response(['error' => 'Status must be New, In review or Resolved.'], 422);
    }
    if ($status !== $report['status']) {
        if (!in_array($status, TRANSITIONS[$report['status']], true)) {
            json_response(['error' => "A report cannot move from {$report['status']} to $status."], 409);
        }
        $conn->prepare('UPDATE reports SET status = :s WHERE id = :id')->execute([':s' => $status, ':id' => $id]);
        write_audit($conn, $user, "{$report['tracking_id']} status changed from {$report['status']} to $status");
    }
    json_response(['id' => $id, 'status' => $status]);
}

$note = isset($in['note']) && is_string($in['note']) ? trim($in['note']) : '';
$len = mb_strlen($note);
if ($len < 3 || $len > 200) {
    json_response(['error' => 'A note must be 3 to 200 characters.'], 422);
}
$conn->prepare('INSERT INTO notes (report_id, user_id, body) VALUES (:rid, :uid, :b)')
     ->execute([':rid' => $id, ':uid' => $user['id'], ':b' => $note]);
write_audit($conn, $user, "Note added to {$report['tracking_id']}");
json_response(['id' => $id, 'noteAdded' => true], 201);
