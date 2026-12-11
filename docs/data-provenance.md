# Data provenance and repository origin

Terminology: [glossary](glossary.md). For assumptions and their limits, see [assumptions](assumptions.md).

The planner uses user-entered text and bundled teaching examples, not a research dataset. `examples/search-draft.txt` and `examples/search-record-metadata.json` are synthetic fixtures. Their [generated record](../examples/search-record.json) explicitly says `draft`, leaves the result count unknown, and reports no executed database search.

The standalone recorder preserves query text and SHA-256 fingerprints of the original query and metadata files. Those fingerprints identify bytes; database, platform, date, limits, and counts remain the operator's statements. The app does not verify an external database response.

The repository began with Microsoft's JavaScript portfolio template. [Template attribution](../TEMPLATE_ORIGIN.md) links to a historical snapshot of the React sample and teaching materials. The [original MIT license](../LICENSE) remains in the repository. The working app lives in [review-compass-showcase](../review-compass-showcase/). The search recorder uses no external packages. See the [methods](methods-and-limitations.md) and [rapid review](literature-review.md) for sources.
