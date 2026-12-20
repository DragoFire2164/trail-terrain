TRAIL & TERRAIN HOMEPAGE UPDATE

Files in this package:
- index.html          Complete replacement for the current homepage.
- youtube-embed.js    The single YouTube player controller loaded by index.html.

Install:
1. Open the trail-terrain GitHub repository.
2. Upload BOTH files to the repository root (the same folder as the existing index.html).
3. Replace the existing index.html when GitHub asks, and add youtube-embed.js as a new file.
4. Commit the changes to the main branch.

No CSS, catalog, product, image, or other site files are replaced.

What changed:
- Removed the duplicate YouTube player initialization and duplicate sound-button listener.
- Uses one IFrame API player instance.
- Keeps the existing video ID, autoplay muted, looping, and the Sound off/on button.
- Uses the standard youtube.com embed with the site's origin set for the IFrame API.

Important limitation:
This does not dismiss or bypass YouTube's "not a bot" / sign-in verification. That check is controlled by YouTube and cannot be safely or reliably clicked away by website code. The player code will not try to interact with verification prompts.
