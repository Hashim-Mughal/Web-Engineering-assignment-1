<?php
// Reports API. Students: create, read, update and delete their own reports.
// Staff: read all reports (with filters). Staff cannot change report content.
require __DIR__ . '/../../src/bootstrap.php';
$user = require_login();                       // 401 JSON if there is no session

const SEVERITY_SORT = "CASE r.severity WHEN 'High' THEN 0 WHEN 'Medium' THEN 1 ELSE 2 END";

function report_select(): string
{
    return 'SELECT r.id, r.tracking_id, r.category, r.location, r.incident_date, r.severity,
                   r.description, r.status, r.created_at, u.username AS reporter
            FROM reports r JOIN users u ON u.id = r.user_id';
}

function format_report(PDO $conn, array $r, bool $withNotes): array
{
    $out = [
        'id'         => (int) $r['id'],
        'trackingId' => $r['tracking_id'],
        'category'   => $r['category'],
        'location'   => $r['location'],
        'date'       => $r['incident_date'],
        'severity'   => $r['severity'],
        'description'=> $r['description'],
        'status'     => $r['status'],
        'createdAt'  => $r['created_at'],
        'editable'   => $r['status'] === 'New',   // students may change/withdraw only untouched reports
    ];
    if ($withNotes) {                              // staff notes never leave the server for students
        $out['reporter'] = $r['reporter'];
        $stmt = $conn->prepare('SELECT n.body, n.created_at, u.username FROM notes n JOIN users u ON u.id = n.user_id WHERE n.report_id = :id ORDER BY n.id');
        $stmt->execute([':id' => $r['id']]);
        $out['notes'] = array_map(fn(array $n): array => ['text' => $n['body'], 'by' => $n['username'], 'at' => $n['created_at']], $stmt->fetchAll());
    }
    return $out;
}

// One report, but a student only gets it if they own it (ownership check)
function fetch_report(PDO $conn, int $id, array $user): ?array
{
    $sql = report_select() . ' WHERE r.id = :id';
    $params = [':id' => $id];
    if ($user['role'] !== 'staff') {
        $sql .= ' AND r.user_id = :uid';
        $params[':uid'] = $user['id'];
    }
    $stmt = $conn->prepare($sql);
    $stmt->execute($params);
    $row = $stmt->fetch();
    return $row ? format_report($conn, $row, $user['role'] === 'staff') : null;
}

// Validates the report fields; sends a 422 and stops if anything is wrong
function validated_report(array $in): array
{
    $str = fn(string $k): string => isset($in[$k]) && is_string($in[$k]) ? trim($in[$k]) : '';
    $category = $str('category');
    $location = $str('location');
    $date     = $str('date');
    $severity = $str('severity');
    $descr    = $str('description');

    $errors = [];
    if (!in_array($category, CATEGORIES, true)) $errors['category'] = 'Choose a category from the list.';
    $len = mb_strlen($location);
    if ($len < 3 || $len > 80) $errors['location'] = 'Location must be 3 to 80 characters.';
    $d = DateTime::createFromFormat('!Y-m-d', $date);
    if (!$d || $d->format('Y-m-d') !== $date) $errors['date'] = 'Enter a valid date.';
    elseif ($date > date('Y-m-d')) $errors['date'] = 'The date cannot be in the future.';
    if (!in_array($severity, SEVERITIES, true)) $errors['severity'] = 'Choose Low, Medium or High.';
    $len = mb_strlen($descr);
    if ($len < 20 || $len > 500) $errors['description'] = 'Description must be 20 to 500 characters.';

    if ($errors) {
        json_response(['error' => reset($errors), 'fields' => $errors], 422);
    }
    return [$category, $location, $date, $severity, $descr];
}

$method = $_SERVER['REQUEST_METHOD'];

// ---------- READ ----------
if ($method === 'GET') {
    if (isset($_GET['id'])) {                       // tracking lookup, e.g. ?id=CSR-1001
        $tid = strtoupper(trim((string) $_GET['id']));
        if (!preg_match('/^CSR-\d{1,8}$/', $tid)) {
            json_response(['error' => 'Tracking IDs look like CSR-1001.'], 422);
        }
        $rid = (int) substr($tid, 4) - 1000;
        $report = $rid > 0 ? fetch_report($conn, $rid, $user) : null;
        if ($report === null) {
            json_response(['error' => "No report found for $tid."], 404);   // same answer for "not yours"
        }
        json_response(['report' => $report]);
    }

    $where = [];
    $params = [];
    $order = 'r.id DESC';
    if ($user['role'] === 'staff') {
        $q = isset($_GET['q']) && is_string($_GET['q']) ? trim($_GET['q']) : '';
        if ($q !== '') {
            $like = '%' . addcslashes($q, '%_\\') . '%';
            $where[] = "(r.tracking_id LIKE :q ESCAPE '\\' OR r.location LIKE :q ESCAPE '\\' OR r.description LIKE :q ESCAPE '\\')";
            $params[':q'] = $like;
        }
        foreach (['category' => CATEGORIES, 'status' => STATUSES, 'severity' => SEVERITIES] as $field => $allowed) {
            $v = $_GET[$field] ?? '';
            if ($v === '' ) continue;
            if (!is_string($v) || !in_array($v, $allowed, true)) {
                json_response(['error' => "Invalid $field filter."], 422);
            }
            $where[] = "r.$field = :$field";
            $params[":$field"] = $v;
        }
        $sort = $_GET['sort'] ?? 'severity';
        if (!in_array($sort, ['severity', 'newest'], true)) {
            json_response(['error' => 'Invalid sort option.'], 422);
        }
        $order = $sort === 'severity' ? SEVERITY_SORT . ', r.id' : 'r.id DESC';   // fixed whitelist, never user text
    } else {
        $where[] = 'r.user_id = :uid';
        $params[':uid'] = $user['id'];
    }

    $sql = report_select() . ($where ? ' WHERE ' . implode(' AND ', $where) : '') . ' ORDER BY ' . $order;
    $stmt = $conn->prepare($sql);
    $stmt->execute($params);
    $rows = array_map(fn(array $r): array => format_report($conn, $r, $user['role'] === 'staff'), $stmt->fetchAll());
    $total = (int) ($user['role'] === 'staff' ? $conn->query('SELECT COUNT(*) FROM reports')->fetchColumn() : count($rows));
    json_response(['reports' => $rows, 'total' => $total]);
}

if (!in_array($method, ['POST', 'PUT', 'DELETE'], true)) {
    header('Allow: GET, POST, PUT, DELETE');
    json_response(['error' => 'Method not allowed'], 405);
}

check_csrf();                                       // 403 if the token is missing or wrong
if ($user['role'] !== 'student') {
    json_response(['error' => 'Only students can create, change or withdraw reports.'], 403);
}
$in = read_json_body();

// ---------- CREATE ----------
if ($method === 'POST') {
    [$category, $location, $date, $severity, $descr] = validated_report($in);
    try {
        $conn->beginTransaction();
        $stmt = $conn->prepare(
            'INSERT INTO reports (user_id, category, location, incident_date, severity, description)
             VALUES (:uid, :cat, :loc, :date, :sev, :descr)'
        );
        $stmt->execute([':uid' => $user['id'], ':cat' => $category, ':loc' => $location,
                        ':date' => $date, ':sev' => $severity, ':descr' => $descr]);
        $id = (int) $conn->lastInsertId();
        $conn->prepare('UPDATE reports SET tracking_id = :t WHERE id = :id')
             ->execute([':t' => 'CSR-' . (1000 + $id), ':id' => $id]);
        write_audit($conn, $user, "Report CSR-" . (1000 + $id) . " submitted ($category, $severity)");
        $conn->commit();
    } catch (PDOException $e) {
        if ($conn->inTransaction()) $conn->rollBack();
        error_log('Report insert failed: ' . $e->getMessage());
        json_response(['error' => 'Could not save the report.'], 500);
    }
    json_response(['report' => fetch_report($conn, $id, $user)], 201);
}

// ---------- UPDATE ----------
if ($method === 'PUT') {
    $id = int_value($in['id'] ?? null);
    if ($id === null || $id < 1) json_response(['error' => 'A valid report id is required.'], 422);
    [$category, $location, $date, $severity, $descr] = validated_report($in);

    $existing = fetch_report($conn, $id, $user);    // ownership enforced here
    if ($existing === null) json_response(['error' => 'Report not found.'], 404);
    if ($existing['status'] !== 'New') {
        json_response(['error' => 'Staff have already started reviewing this report, so it can no longer be changed.'], 409);
    }

    $stmt = $conn->prepare(
        "UPDATE reports SET category = :cat, location = :loc, incident_date = :date,
                severity = :sev, description = :descr
         WHERE id = :id AND user_id = :uid AND status = 'New'"
    );
    $stmt->execute([':cat' => $category, ':loc' => $location, ':date' => $date, ':sev' => $severity,
                    ':descr' => $descr, ':id' => $id, ':uid' => $user['id']]);
    write_audit($conn, $user, "Report {$existing['trackingId']} edited by reporter");
    json_response(['report' => fetch_report($conn, $id, $user)]);
}

// ---------- DELETE ----------
$id = int_value($_GET['id'] ?? ($in['id'] ?? null));
if ($id === null || $id < 1) json_response(['error' => 'A valid report id is required.'], 422);

$existing = fetch_report($conn, $id, $user);
if ($existing === null) json_response(['error' => 'Report not found.'], 404);
if ($existing['status'] !== 'New') {
    json_response(['error' => 'Staff have already started reviewing this report, so it can no longer be withdrawn.'], 409);
}
$stmt = $conn->prepare("DELETE FROM reports WHERE id = :id AND user_id = :uid AND status = 'New'");
$stmt->execute([':id' => $id, ':uid' => $user['id']]);
write_audit($conn, $user, "Report {$existing['trackingId']} withdrawn by reporter");
json_response(['deleted' => true, 'id' => $id]);
