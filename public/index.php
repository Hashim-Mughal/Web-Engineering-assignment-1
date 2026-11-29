<?php
require __DIR__ . '/../src/bootstrap.php';
require __DIR__ . '/../src/layout.php';
$user = require_login();
page_header($user['role'] === 'staff' ? 'Triage dashboard' : 'My reports', $user, 'role-' . $user['role']);
?>
  <main id="main" data-role="<?= e($user['role']) ?>">
<?php if ($user['role'] === 'student'): ?>
    <!-- REPORTER VIEW -->
    <div data-view="reporter">
      <section aria-labelledby="report-h" class="panel">
        <h2 id="report-h"><span id="form-title">Submit a demo report</span></h2>
        <form id="report-form" novalidate>
          <input type="hidden" id="edit-id" value="">
          <div class="field">
            <label for="category">Category</label>
            <select id="category" name="category" aria-describedby="category-err" required>
              <option value="">Choose a category</option>
            </select>
            <p class="error" id="category-err" role="alert"></p>
          </div>

          <div class="field">
            <label for="location">Location</label>
            <input id="location" name="location" aria-describedby="location-err" type="text" required minlength="3" maxlength="80" placeholder="e.g. Library, 2nd floor stairwell">
            <p class="error" id="location-err" role="alert"></p>
          </div>

          <div class="field">
            <label for="date">Date it happened</label>
            <input id="date" name="date" aria-describedby="date-err" type="date" required>
            <p class="error" id="date-err" role="alert"></p>
          </div>

          <fieldset class="field">
            <legend>Severity</legend>
            <div class="radios">
              <label><input type="radio" name="severity" value="Low" checked> Low</label>
              <label><input type="radio" name="severity" value="Medium"> Medium</label>
              <label><input type="radio" name="severity" value="High"> High</label>
            </div>
          </fieldset>

          <div class="field">
            <label for="description">What happened?</label>
            <textarea id="description" name="description" aria-describedby="description-hint description-err" rows="5" required minlength="20" maxlength="500"></textarea>
            <p class="hint" id="description-hint"><span id="count">0</span>/500 characters (minimum 20). Use fictional details only.</p>
            <p class="error" id="description-err" role="alert"></p>
          </div>

          <div class="actions">
            <button type="submit" class="btn" id="submit-btn">Submit report</button>
            <button type="button" class="btn secondary" id="cancel-edit" hidden>Cancel edit</button>
          </div>
        </form>
        <div id="confirm" class="confirm" role="status" hidden></div>
      </section>

      <div class="stack">
        <section aria-labelledby="track-h" class="panel">
          <h2 id="track-h">Check a report's status</h2>
          <form id="track-form">
            <div class="field">
              <label for="track-id">Tracking ID</label>
              <input id="track-id" type="text" required maxlength="20" placeholder="e.g. CSR-1001" autocomplete="off">
            </div>
            <button type="submit" class="btn secondary">Check status</button>
          </form>
          <p id="track-result" class="result" role="status"></p>
        </section>

        <section aria-labelledby="mine-h" class="panel">
          <h2 id="mine-h">My reports</h2>
          <p id="mine-state" class="state" role="status">Loading your reports...</p>
          <div id="mine-list" class="cards one"></div>
        </section>
      </div>
    </div>
<?php else: ?>
    <!-- STAFF VIEW -->
    <div data-view="staff">
      <section aria-labelledby="triage-h" class="panel">
        <h2 id="triage-h">Triage dashboard</h2>
        <form id="filters" class="filters" aria-label="Filter reports">
          <div class="field">
            <label for="f-search">Search</label>
            <input id="f-search" type="search" placeholder="ID, location or text">
          </div>
          <div class="field">
            <label for="f-category">Category</label>
            <select id="f-category"><option value="">All</option></select>
          </div>
          <div class="field">
            <label for="f-status">Status</label>
            <select id="f-status"><option value="">All</option></select>
          </div>
          <div class="field">
            <label for="f-severity">Severity</label>
            <select id="f-severity">
              <option value="">All</option>
              <option>High</option><option>Medium</option><option>Low</option>
            </select>
          </div>
          <div class="field">
            <label for="f-sort">Sort</label>
            <select id="f-sort">
              <option value="severity">Highest severity first</option>
              <option value="newest">Newest first</option>
            </select>
          </div>
          <button type="button" id="f-clear" class="btn secondary">Clear filters</button>
        </form>
        <p id="staff-count" class="hint" role="status"></p>
        <p id="staff-state" class="state" role="status">Loading reports...</p>
        <div id="staff-list" class="cards"></div>
      </section>

      <section aria-labelledby="audit-h" class="panel">
        <h2 id="audit-h">Audit trail</h2>
        <p id="audit-state" class="state" role="status">Loading audit trail...</p>
        <ol id="audit-list" class="audit"></ol>
      </section>
    </div>
<?php endif; ?>
  </main>
<?php page_footer(); ?>
