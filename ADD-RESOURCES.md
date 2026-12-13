# Add information links to Trail & Terrain

## Open the resource manager

`resources-manager.html` is the owner tool for the new Resource Library tab. It is separate from the product manager.

1. Paste a public HTTPS article, manual, map, safety page, video or other information URL.
2. Select **Fetch details** to read public page metadata when the source allows it.
3. Review the title, publisher, summary and image. Complete missing fields manually.
4. Choose a department and resource type, add tags, and save.
5. Mark the link as an affiliate link if you may earn a commission.
6. Choose **Export resources.json**.
7. Upload the exported `resources.json` file to the root of the GitHub Pages repository and commit it.

The public directory is `resources.html`. Links appear there after GitHub Pages publishes the updated JSON.

## Important limits

- Metadata import is best-effort. Some sites block automated reads, omit open-graph metadata, or rate-limit the free endpoint. Manual entry is always available.
- Do not copy protected text or images unless the source or rights holder permits republication. Prefer a short original summary and official source link.
- Uploaded images are resized and embedded in JSON. Use JSON, not CSV, to preserve them. CSV export intentionally omits embedded image data.
- Drafts are saved in this browser's local storage. They do not sync across devices and they are not published until `resources.json` is uploaded to GitHub.
- The manager has no login or server-side database. Keep the URL private; anyone who discovers it can use its local editing interface, but cannot publish changes to GitHub without repository access.
