<?php
// Rebuilds database/app.db from schema.sql and inserts the eight Assignment 1
// sample reports plus fictional demo accounts. Run again any time to reset.
date_default_timezone_set('Asia/Karachi');
require __DIR__ . '/../config/db.php';   // gives $conn

$conn->exec('PRAGMA foreign_keys = OFF');
foreach (['audit_log', 'notes', 'reports', 'users'] as $table) {
    $conn->exec("DROP TABLE IF EXISTS $table");
}
$conn->exec('PRAGMA foreign_keys = ON');
$conn->exec(file_get_contents(__DIR__ . '/schema.sql'));

// Fictional demo accounts (username => [password, role])
$users = [
    'ayesha' => ['ayesha123', 'student'],
    'bilal'  => ['bilal123',  'student'],
    'sara'   => ['sara123',   'student'],
    'staff'  => ['staff123',  'staff'],
];

// Reports from Assignment 1: [owner, category, location, date, severity, description, status, notes[]]
$reports = [
    ['ayesha', 'Lighting', 'Parking lot B', '2026-10-02', 'Medium',
     'Two lamp posts near the east entrance have been off for a week.', 'In review',
     [['Work order sent to facilities.', '2026-10-03 09:10']]],
    ['bilal', 'Theft', 'Library, ground floor', '2026-10-05', 'Medium',
     'A backpack left at a study desk was gone after a 10 minute break.', 'New', []],
    ['sara', 'Facilities hazard', 'Block C stairwell', '2026-10-07', 'High',
     'A handrail is loose on the second landing and moves when pulled.', 'In review',
     [['Area coned off. Repair booked.', '2026-10-07 14:30']]],
    ['ayesha', 'Harassment', 'Cafeteria entrance', '2026-10-09', 'High',
     'A group repeatedly made unwanted comments toward people queuing at lunch.', 'New', []],
    ['bilal', 'Medical', 'Sports ground', '2026-10-12', 'High',
     'A player fainted and there was no first aid kit at the pavilion.', 'Resolved',
     [['Kit placed at pavilion. Checked.', '2026-10-13 11:00']]],
    ['sara', 'Lighting', 'Hostel path', '2026-10-15', 'Low',
     'The path between the hostel and main gate is very dark after 8 pm.', 'New', []],
    ['ayesha', 'Facilities hazard', 'Lab 3', '2026-10-18', 'Medium',
     'A water leak near a power strip under the third bench.', 'Resolved',
     [['Pipe fixed, strip replaced.', '2026-10-19 16:45']]],
    ['bilal', 'Other', 'Bus stop', '2026-10-21', 'Low',
     'The shelter roof has a gap and rain lands directly on the bench.', 'New', []],
];

$conn->beginTransaction();
try {
    $ids = [];
    $ins = $conn->prepare('INSERT INTO users (username, password_hash, role) VALUES (:u, :p, :r)');
    foreach ($users as $name => [$pw, $role]) {
        $ins->execute([':u' => $name, ':p' => password_hash($pw, PASSWORD_DEFAULT), ':r' => $role]);
        $ids[$name] = (int) $conn->lastInsertId();
    }

    $insReport = $conn->prepare(
        'INSERT INTO reports (user_id, category, location, incident_date, severity, description, status, created_at)
         VALUES (:uid, :cat, :loc, :date, :sev, :descr, :status, :created)'
    );
    $setTrack = $conn->prepare('UPDATE reports SET tracking_id = :t WHERE id = :id');
    $insNote  = $conn->prepare('INSERT INTO notes (report_id, user_id, body, created_at) VALUES (:rid, :uid, :b, :at)');

    foreach ($reports as [$owner, $cat, $loc, $date, $sev, $descr, $status, $notes]) {
        $insReport->execute([
            ':uid' => $ids[$owner], ':cat' => $cat, ':loc' => $loc, ':date' => $date,
            ':sev' => $sev, ':descr' => $descr, ':status' => $status, ':created' => $date . ' 08:00',
        ]);
        $rid = (int) $conn->lastInsertId();
        $setTrack->execute([':t' => 'CSR-' . (1000 + $rid), ':id' => $rid]);
        foreach ($notes as [$body, $at]) {
            $insNote->execute([':rid' => $rid, ':uid' => $ids['staff'], ':b' => $body, ':at' => $at]);
        }
    }
    $conn->commit();
} catch (Throwable $e) {
    $conn->rollBack();
    fwrite(STDERR, 'Seed failed: ' . $e->getMessage() . PHP_EOL);
    exit(1);
}

echo 'Users: ' . $conn->query('SELECT COUNT(*) FROM users')->fetchColumn() . PHP_EOL;
echo 'Reports: ' . $conn->query('SELECT COUNT(*) FROM reports')->fetchColumn() . PHP_EOL;
echo 'Notes: ' . $conn->query('SELECT COUNT(*) FROM notes')->fetchColumn() . PHP_EOL;
