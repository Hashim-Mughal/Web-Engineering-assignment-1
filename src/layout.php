<?php
// Shared page header/footer so every page keeps the Assignment 1 look.
function page_header(string $title, ?array $user, string $bodyClass = ''): void
{ ?>
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title><?= e($title) ?> | Campus Safety Issue Reporter</title>
  <meta name="description" content="Report campus safety issues, triage them as staff, and view safe public status summaries. Demo with synthetic data.">
  <meta name="csrf-token" content="<?= e($_SESSION['csrf']) ?>">
  <link rel="stylesheet" href="style.css">
</head>
<body class="<?= e($bodyClass) ?>">
  <a class="skip" href="#main">Skip to main content</a>

  <header class="site-header">
    <div class="brand">
      <svg class="shield" viewBox="0 0 48 56" aria-hidden="true" focusable="false">
        <path d="M24 2 4 10v16c0 14 9 24 20 28 11-4 20-14 20-28V10z" />
        <path class="tick" d="M14 28l8 8 14-16" />
      </svg>
      <div class="brand-text">
        <h1>Campus Safety Issue Reporter</h1>
        <p>Submit a demo report, track its status, or view campus safety totals.</p>
      </div>
    </div>
    <nav class="account" aria-label="Account">
      <?php if ($user): ?>
        <p class="who">Signed in as <strong><?= e($user['username']) ?></strong> (<?= e($user['role']) ?>)</p>
        <div class="account-links">
          <a href="index.php">Dashboard</a>
          <a href="public.php">Public summary</a>
          <form method="post" action="logout.php">
            <input type="hidden" name="csrf" value="<?= e($_SESSION['csrf']) ?>">
            <button type="submit" class="btn secondary small">Log out</button>
          </form>
        </div>
      <?php else: ?>
        <div class="account-links">
          <a href="login.php">Log in</a>
          <a href="public.php">Public summary</a>
        </div>
      <?php endif; ?>
    </nav>
  </header>

  <p class="banner" role="note">
    Class demo. Enter fictional information only. Reports are stored in a local demo database.
  </p>
<?php }

function page_footer(?string $script = 'app.js'): void
{ ?>
  <footer class="site-footer">
    <p>CS-344 Web Engineering, Assignment 2. PHP, PDO and SQLite on the server, Fetch in the browser.</p>
  </footer>
  <?php if ($script): ?><script src="<?= e($script) ?>"></script><?php endif; ?>
</body>
</html>
<?php }
