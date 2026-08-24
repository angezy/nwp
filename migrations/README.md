# ELECOMP lead migration

Run `001_create_elecomp_leads.sql` against the SQL Server database configured by `DB_USER`, `DB_PASSWORD`, `DB_SERVER`, and `DB_DATABASE` before enabling the printed QR code.

The application writes only server-validated, parameterized values to `dbo.ElecompLead_tbl`. The `Source` value is enforced server-side as `ELECOMP`; UTM fields and the referring URL are stored with the lead rather than relying on analytics.

Set `PUBLIC_SITE_URL` in production if the canonical site origin is not `https://nickswebprojects.site` (`SITE_URL` is also supported for compatibility with the existing sitemap). No new browser-visible secret is required.
