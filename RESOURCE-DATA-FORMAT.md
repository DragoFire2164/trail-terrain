# Resource data format

`resources.json` uses schema version 1:

```json
{
  "schemaVersion": 1,
  "site": "Trail & Terrain",
  "exportedAt": "2026-12-13T00:00:00.000Z",
  "resources": [
    {
      "id": "unique-id",
      "title": "Official outdoor safety guide",
      "url": "https://example.org/guide",
      "sourceName": "Publisher",
      "summary": "Short original summary of the resource.",
      "description": "Optional additional context.",
      "image": "https://example.org/cover.jpg",
      "imageAlt": "Cover image description",
      "category": "camping",
      "type": "Official guide",
      "tags": ["official", "camping"],
      "author": "Publisher or author",
      "publishedAt": "2026",
      "affiliate": false,
      "active": true,
      "createdAt": "2026-12-13T00:00:00.000Z",
      "updatedAt": "2026-12-13T00:00:00.000Z"
    }
  ]
}
```

Categories: `camping`, `navigation`, `hunting`, `shooting-safety`, `preparedness`, `equipment`, `other`. Resource type is a display label. Only active items with a valid HTTPS URL and title appear publicly. Affiliate links are visibly labeled.
