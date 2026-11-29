<?php
// Health check: confirms PHP and the database are reachable. No login needed, no data returned.
require __DIR__ . '/../../src/bootstrap.php';
try {
    $conn->query('SELECT 1')->fetchColumn();
    json_response(['ok' => true, 'database' => 'up']);
} catch (PDOException $e) {
    error_log('Health check failed: ' . $e->getMessage());
    json_response(['ok' => false, 'database' => 'down'], 503);
}
