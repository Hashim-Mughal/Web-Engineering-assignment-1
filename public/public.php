<?php
// Public page: no login needed. Data comes from api/summary.php (counts only).
require __DIR__ . '/../src/bootstrap.php';
require __DIR__ . '/../src/layout.php';
$user = !empty($_SESSION['user_id']) ? require_login() : null;
page_header('Public summary', $user);
?>
  <main id="main">
    <section class="panel" aria-labelledby="public-h" data-view="public">
      <h2 id="public-h">Public safety status</h2>
      <p>Totals only. No descriptions, locations, or notes are shown here.</p>
      <p id="public-state" class="state" role="status">Loading totals...</p>
      <div id="public-status" class="stats"></div>
      <h3>Reports by category</h3>
      <table>
        <caption class="sr">Number of reports per category</caption>
        <thead><tr><th scope="col">Category</th><th scope="col">Reports</th></tr></thead>
        <tbody id="public-table"></tbody>
      </table>
    </section>
  </main>
<?php page_footer(); ?>
