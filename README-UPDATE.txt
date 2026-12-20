TRAIL & TERRAIN HOMEPAGE FIX

Upload only index.html to the ROOT of your GitHub repository, replacing the existing index.html.

This version contains the YouTube player controller inline, so there is no second JavaScript file to upload. It keeps the existing page content and assets, uses one player initialization, and keeps muted autoplay, looping, and the sound toggle.

IMPORTANT: This cannot dismiss YouTube's “Sign in to confirm you’re not a bot” challenge. That decision is made by YouTube on its servers and cannot be safely or reliably automated by your site. If the challenge still appears after this replacement, the remaining issue is YouTube refusing that embed/session, not a missing script file.
