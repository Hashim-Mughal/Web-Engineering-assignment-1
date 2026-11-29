<?php
// Public summary: counts only. No login needed, and no descriptions, locations or notes are returned.
require __DIR__ . '/../../src/bootstrap.php';
if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    header('Allow: GET');
    json_response(['error' => 'Method not allowed'], 405);
}
$byStatus = array_fill_keys(STATUSES, 0);
foreach ($conn->query('SELECT status, COUNT(*) AS n FROM reports GROUP BY status') as $r) {
    $byStatus[$r['status']] = (int) $r['n'];
}
$byCategory = array_fill_keys(CATEGORIES, 0);
foreach ($conn->query('SELECT category, COUNT(*) AS n FROM reports GROUP BY category') as $r) {
    $byCategory[$r['category']] = (int) $r['n'];
}
json_response(['byStatus' => $byStatus, 'byCategory' => $byCategory, 'total' => array_sum($byStatus)]);
