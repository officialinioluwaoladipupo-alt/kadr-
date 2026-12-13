# Run once

Files in this folder are not migrations. Run each one by hand, one time, on the live Supabase project. They are here so they are easy to find on a phone.

## `delete_account.sql`

1. Open the Supabase dashboard, project `Kadr`.
2. Open **SQL Editor**, then **New query**.
3. Open `delete_account.sql` on your phone and copy all of it.
4. Paste it into the editor and press **Run**.
5. It shows "Success. No rows returned". That is correct.

The app now gives each signed-in user a `delete_my_account()` function. The Settings delete button calls it.

To check it: sign in as a test account, open Settings, then Danger zone, type the handle and confirm. The account and its rows go at once. Do not run it on your own account.
