<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

- Keep imported page markup and interaction state in its route file, with separate CSS and local captured assets, to preserve source fidelity during repairs.
- Import generated illustrative Social Media photos directly into the landing route, separate from real portfolio photos, to keep examples independent of managed client work.
- Keep portfolio service groups and gallery interaction state in the portfolio route, with uploaded media referenced through CDN asset pointers and gallery styling in a separate stylesheet, to preserve the imported page while supporting real work galleries.
- Portfolio photos live in the portfolio_photos table (public read, admin-only writes via has_role); /admin manages them with uploads in the private 'portfolio' bucket using long-lived signed URLs, because public buckets are blocked in this workspace.
- Administrative credential changes use an isolated nonpersistent Auth client to reauthenticate the current identity and verify has_role before updateUser; this preserves the account, portfolio ownership, and active session until password-change sign-out.
- Preserve CDN asset pointers and materialize their public image bytes at build time for external hosting; this keeps source lightweight while serving the same relative paths on Vercel without changing storage permissions.
- Extra admins (max 5) come from the admin_invites e-mail allowlist; a signup/Google trigger and invite trigger grant the role, so admin access never depends on client checks.
