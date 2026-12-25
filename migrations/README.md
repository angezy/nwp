# SQL Server migrations

Run the scripts in numeric order against the SQL Server database configured by `DB_USER`, `DB_PASSWORD`, `DB_SERVER`, and `DB_DATABASE`, after taking and testing a backup.

- `001_create_elecomp_leads.sql` creates the ELECOMP lead table.
- `002_create_project_review_leads.sql` creates the Persian project-review lead table.
- `003_upgrade_project_review_discovery.sql` additively upgrades the Persian project-review lead table with contact, structured answers, deterministic diagnosis, priority, complexity, status, JSON validation, and administrative indexes.
- `004_upgrade_project_review_discovery.sql` is a rerunnable compatibility repair for databases where the discovery columns were added but the JSON constraints were not. It also completes any missing JSON validation constraint.

Both discovery migrations are idempotent and tolerate either constraint naming convention. If an earlier execution added the columns but stopped on the JSON constraints, run the complete `004_upgrade_project_review_discovery.sql` script again.

The application writes only server-validated, parameterized values to `dbo.ElecompLead_tbl`. The `Source` value is enforced server-side as `ELECOMP`; UTM fields and the referring URL are stored with the lead rather than relying on analytics.

Set `PUBLIC_SITE_URL` in production if the canonical site origin is not `https://nickswebprojects.site` (`SITE_URL` is also supported for compatibility with the existing sitemap). No new browser-visible secret is required.
