<?php
// Automated API tests. Partition strategy per endpoint:
//   input (valid / empty / out of range / wrong type), session (none / student / staff),
//   ownership (own / someone else's), CSRF (present / missing), status (each allowed and disallowed move).
// Usage:
//   php database/seed.php
//   php -S localhost:8000 -t public        (in another terminal)
//   php tests/run_tests.php http://localhost:8000
// Prints a table of expected vs actual HTTP status for each case.
$base = rtrim($argv[1] ?? 'http://localhost:8000', '/');

class Client
{
    public string $csrf = '';
    private string $jar;
    public function __construct(private string $base) { $this->jar = tempnam(sys_get_temp_dir(), 'csrjar'); }

    public function call(string $method, string $path, ?array $body = null, bool $csrf = true): array
    {
        $ch = curl_init($this->base . $path);
        $headers = ['Accept: application/json'];
        if ($body !== null) {
            $headers[] = 'Content-Type: application/json';
            curl_setopt($ch, CURLOPT_POSTFIELDS, json_encode($body));
        }
        if ($csrf && $this->csrf !== '') $headers[] = 'X-CSRF-Token: ' . $this->csrf;
        curl_setopt_array($ch, [
            CURLOPT_CUSTOMREQUEST => $method, CURLOPT_HTTPHEADER => $headers,
            CURLOPT_RETURNTRANSFER => true, CURLOPT_COOKIEJAR => $this->jar, CURLOPT_COOKIEFILE => $this->jar,
        ]);
        $raw = curl_exec($ch);
        $status = (int) curl_getinfo($ch, CURLINFO_RESPONSE_CODE);
        unset($ch);
        return [$status, (string) $raw, json_decode((string) $raw, true)];
    }

    public function login(string $user, string $pass): void
    {
        [, $html] = $this->call('GET', '/login.php');
        preg_match('/name="csrf" value="([a-f0-9]+)"/', $html, $m);
        $ch = curl_init($this->base . '/login.php');
        curl_setopt_array($ch, [
            CURLOPT_POST => true, CURLOPT_RETURNTRANSFER => true, CURLOPT_COOKIEJAR => $this->jar, CURLOPT_COOKIEFILE => $this->jar,
            CURLOPT_POSTFIELDS => http_build_query(['csrf' => $m[1], 'username' => $user, 'password' => $pass]),
        ]);
        curl_exec($ch);
        unset($ch);   // frees the handle so the cookie jar is written before the next request
        [, $page] = $this->call('GET', '/index.php');
        if (!preg_match('/name="csrf-token" content="([a-f0-9]+)"/', $page, $t)) {
            fwrite(STDERR, "Login failed for $user\n");
            exit(2);
        }
        $this->csrf = $t[1];
    }
}

$results = [];
function check(string $name, string $type, int $expected, array $res, ?callable $extra = null): void
{
    global $results;
    [$status, $raw, $json] = $res;
    $ok = $status === $expected && ($extra === null || $extra($json, $raw));
    $name = (count($results) + 1) . '. ' . preg_replace('/^\d+\.\s*/', '', $name);
    $results[] = [$name, $type, $expected, $status, $ok ? 'PASS' : 'FAIL', substr(trim($raw), 0, 90)];
}

$valid = ['category' => 'Lighting', 'location' => 'Test corridor', 'date' => date('Y-m-d'),
          'severity' => 'Low', 'description' => 'The corridor lamp flickers every evening and is hard to see by.'];

$anon = new Client($base);
$ayesha = new Client($base); $ayesha->login('ayesha', 'ayesha123');
$bilal = new Client($base);  $bilal->login('bilal', 'bilal123');
$staff = new Client($base);  $staff->login('staff', 'staff123');

// 1 invalid input
check('1. Create report with empty location', 'Invalid/missing input', 422,
    $ayesha->call('POST', '/api/reports.php', ['location' => ''] + $valid));
// 2 future date
check('2. Create report with a future date', 'Invalid input', 422,
    $ayesha->call('POST', '/api/reports.php', ['date' => '2999-01-01'] + $valid));
// 3 successful create then update
$created = $ayesha->call('POST', '/api/reports.php', $valid);
check('3. Create a valid report', 'Successful create', 201, $created, fn($j) => str_starts_with($j['report']['trackingId'] ?? '', 'CSR-'));
$newId = $created[2]['report']['id'] ?? 0;
check('4. Update own New report', 'Successful update', 200,
    $ayesha->call('PUT', '/api/reports.php', ['id' => $newId, 'severity' => 'High', 'location' => 'Test corridor, east end'] + $valid),
    fn($j) => $j['report']['severity'] === 'High' && $j['report']['location'] === 'Test corridor, east end');
// 5 unauthorized
check('5. List reports with no session', 'Unauthorized', 401, $anon->call('GET', '/api/reports.php'));
// 6 ownership
check("6. Bilal edits Ayesha's report", 'Invalid operation (ownership)', 404,
    $bilal->call('PUT', '/api/reports.php', ['id' => $newId] + $valid));
check("7. Bilal deletes Ayesha's report", 'Invalid operation (ownership)', 404,
    $bilal->call('DELETE', '/api/reports.php?id=' . $newId));
check("8. Bilal looks up Ayesha's tracking ID", 'Invalid operation (ownership)', 404,
    $bilal->call('GET', '/api/reports.php?id=CSR-' . (1000 + $newId)));
// 9 CSRF
check('9. Create report without CSRF token', 'CSRF protection', 403,
    $ayesha->call('POST', '/api/reports.php', $valid, false));
// 10 role
check('10. Student calls staff triage endpoint', 'Role check', 403,
    $ayesha->call('PUT', '/api/triage.php', ['id' => $newId, 'status' => 'Resolved']));
check('11. Student reads the audit trail', 'Role check', 403, $ayesha->call('GET', '/api/audit.php'));
check('12. Staff tries to create a report', 'Role check', 403, $staff->call('POST', '/api/reports.php', $valid));
// 13 staff status change
check('13. Staff moves the report to In review', 'Successful update', 200,
    $staff->call('PUT', '/api/triage.php', ['id' => $newId, 'status' => 'In review']));
check('14. Staff status change with invalid status', 'Invalid input', 422,
    $staff->call('PUT', '/api/triage.php', ['id' => $newId, 'status' => 'Closed']));
check('15. Staff adds a note', 'Successful create', 201,
    $staff->call('POST', '/api/triage.php', ['id' => $newId, 'note' => 'Facilities informed.']));
// 16 locked after review
check('17. Student edits a report already In review', 'Invalid operation', 409,
    $ayesha->call('PUT', '/api/reports.php', ['id' => $newId] + $valid));
check('18. Student withdraws a report already In review', 'Invalid operation', 409,
    $ayesha->call('DELETE', '/api/reports.php?id=' . $newId));
// 16 notes hidden from students
check('16. Student list never contains staff notes', 'Data protection', 200,
    $ayesha->call('GET', '/api/reports.php'), fn($j, $raw) => !str_contains($raw, 'Facilities informed') && !str_contains($raw, '"notes"'));
// status flow: a New report cannot jump straight to Resolved
$c2 = $bilal->call('POST', '/api/reports.php', $valid);
check('Staff skips review (New to Resolved)', 'Invalid operation (state machine)', 409,
    $staff->call('PUT', '/api/triage.php', ['id' => $c2[2]['report']['id'] ?? 0, 'status' => 'Resolved']));
// delete own New
check('19. Student withdraws own New report', 'Successful delete', 200,
    $bilal->call('DELETE', '/api/reports.php?id=' . ($c2[2]['report']['id'] ?? 0)));
// SQL injection / filters
check("20. Staff search for ' OR 1=1 -- (SQL injection attempt)", 'Prepared statements', 200,
    $staff->call('GET', '/api/reports.php?q=' . rawurlencode("' OR 1=1 --")), fn($j) => count($j['reports']) === 0);
check('21. Staff filter with invalid status', 'Invalid input', 422, $staff->call('GET', '/api/reports.php?status=Bogus'));
check('22. Staff sort value outside the whitelist', 'Invalid input', 422,
    $staff->call('GET', '/api/reports.php?sort=id;DROP%20TABLE%20reports'));
check('23. Public summary needs no login', 'Public data', 200, $anon->call('GET', '/api/summary.php'),
    fn($j, $raw) => isset($j['byStatus']) && !str_contains($raw, 'description'));
// audit
check('24. Staff reads the audit trail', 'Successful read', 200, $staff->call('GET', '/api/audit.php'),
    fn($j) => count($j['audit']) >= 3);

$w = max(array_map(fn($r) => strlen($r[0]), $results));
$fails = 0;
echo str_pad('Test', $w) . ' | Expected | Actual | Result' . PHP_EOL . str_repeat('-', $w + 30) . PHP_EOL;
foreach ($results as [$n, , $exp, $act, $res]) {
    echo str_pad($n, $w) . ' | ' . str_pad((string) $exp, 8) . ' | ' . str_pad((string) $act, 6) . ' | ' . $res . PHP_EOL;
    if ($res === 'FAIL') $fails++;
}
echo PHP_EOL . count($results) . ' tests, ' . $fails . ' failed' . PHP_EOL;
exit($fails ? 1 : 0);
