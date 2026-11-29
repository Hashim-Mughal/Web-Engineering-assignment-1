<?php
require __DIR__ . '/../src/bootstrap.php';
require __DIR__ . '/../src/layout.php';

if (!empty($_SESSION['user_id'])) {
    header('Location: index.php');
    exit;
}

$error = '';
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    check_csrf();
    $username = trim((string) ($_POST['username'] ?? ''));
    $password = (string) ($_POST['password'] ?? '');

    if ($username === '' || $password === '') {
        $error = 'Please enter your username and password.';
    } else {
        $stmt = $conn->prepare('SELECT id, username, password_hash, role FROM users WHERE username = :u');
        $stmt->execute([':u' => $username]);
        $u = $stmt->fetch();
        if ($u && password_verify($password, $u['password_hash'])) {
            session_regenerate_id(true);                         // prevent session fixation
            $_SESSION['user_id']  = (int) $u['id'];
            $_SESSION['username'] = $u['username'];
            $_SESSION['role']     = $u['role'];
            $_SESSION['csrf']     = bin2hex(random_bytes(32));   // fresh token after login
            header('Location: index.php');
            exit;
        }
        $error = 'Invalid username or password.';                // same message for both cases
    }
}
page_header('Log in', null);
?>
  <main id="main" class="narrow">
    <section class="panel" aria-labelledby="login-h">
      <h2 id="login-h">Log in</h2>
      <?php if ($error !== ''): ?>
        <div class="confirm bad" role="alert"><?= e($error) ?></div>
      <?php endif; ?>
      <form method="post" action="login.php">
        <input type="hidden" name="csrf" value="<?= e($_SESSION['csrf']) ?>">
        <div class="field">
          <label for="username">Username</label>
          <input id="username" name="username" type="text" required maxlength="50" autocomplete="username"
                 value="<?= e((string) ($_POST['username'] ?? '')) ?>">
        </div>
        <div class="field">
          <label for="password">Password</label>
          <input id="password" name="password" type="password" required autocomplete="current-password">
        </div>
        <button type="submit" class="btn">Log in</button>
      </form>
      <p class="hint">Demo accounts are listed in the README. Student: <code>ayesha</code> / <code>ayesha123</code>. Staff: <code>staff</code> / <code>staff123</code>.</p>
    </section>
  </main>
<?php page_footer(null); ?>
