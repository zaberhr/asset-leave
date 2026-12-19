# Asset Leave Management System

Static web app (HTML + JavaScript) with Supabase (PostgreSQL) database. No build step needed.

## Files
- index.html, app.js : the application
- config.js : Supabase URL, publishable key, PIN salt (never put the secret key here)
- sw.js, manifest.webmanifest, offline.html, icon-*.png : PWA (installable on mobile)

## Setup
1. Supabase: run `schema.sql`, then `patch1.sql` in SQL Editor. Turn off "Confirm email".
2. Upload all files in this folder to a GitHub repository.
3. Vercel: Add New > Project > Import the repository > Framework "Other" > Deploy.
4. Register the HR user in the app (ID HR001), then run in SQL Editor:
   update profiles set role = 'hr_admin', status = 'active' where emp_id = 'HR001';

## Security notes
- Row Level Security protects every table. Approvals and leave deduction run only through database functions.
- Do not change `salt` in config.js after users register.
