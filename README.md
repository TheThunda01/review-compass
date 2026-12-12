# Review Compass

**Plan an evidence review, test the screening counts and export the draft for discussion.**

[View a sample plan](examples/sample-plan.md) · [Run the planner](#quick-start) · [Inspect a search record](examples/search-record.json)

The sample asks how food insecurity relates to college students’ academic outcomes. Follow the question through a draft PubMed search and see why a matching keyword still leaves the example abstract marked **Needs human review**.

## Why this project

The same study may appear in more than one report. In the [worked example](review-compass-showcase/src/flowModel.mjs), 144 records lead to 126 screened records, 44 reports sought, 40 assessed and 19 remaining. To count studies, link reports about the same study first. See [Cochrane Handbook, chapter 5](https://www.cochrane.org/authors/handbooks-and-manuals/handbook/current/chapter-05) and the [PRISMA 2020 flow diagrams](https://www.prisma-statement.org/prisma-2020-flow-diagram).

The [background](docs/project-context.md) and [review concepts](docs/biology-and-concepts.md) explain what to discuss with a librarian or the review team.

## What it does

The [browser planner](review-compass-showcase/) organizes a question, eligibility criteria, draft searches and extraction fields. It highlights literal keywords and checks the arithmetic of a simplified screening flow. The reviewer decides whether a record qualifies.

The [command-line tools](tools/) check the query structure and preserve the exact text, file fingerprints and search details supplied by the operator. A draft keeps an unknown result count as `null`. Neither tool executes a database search or verifies a reported count.

## Quick start

From the repository root, use Python 3 to serve the static files:

```sh
python -m http.server 8000 --bind 127.0.0.1 --directory review-compass-showcase
```

Open <http://127.0.0.1:8000/> and choose **Open the planner**. No Node dependencies need to be installed to use the app.

1. Enter your review question components and draft eligibility rules.
2. Inspect the generated search draft and the method prompts. Test the draft against known records in the actual database.
3. Open **Flow**. Change reports excluded from 21 to 41. Only 40 were assessed, so the chart gives way to a warning. Set the field back to 21 to restore the chart.
4. In **Screen**, paste a title and abstract to inspect literal keyword signals. Every record remains **Needs human review**, including empty text and records with potential exclusion cues.
5. Use **Export** to save the current draft and keyword notes as Markdown. It does not record an automated inclusion decision.

Create an example search record with Node.js 22 or later:

```sh
node tools/record-search.mjs --query examples/search-draft.txt --metadata examples/search-record-metadata.json --output my-search-record.json
```

The example metadata describes a synthetic draft. The command does not execute a search. Choose a new output path; the recorder will not overwrite an existing file.

To preserve a revision as a new file, supply the prior record and a reason:

```sh
node tools/record-search.mjs --query examples/search-revision.txt --metadata examples/search-revision-metadata.json --predecessor examples/search-record.json --reason "Add a teaching synonym; this remains an unexecuted draft." --output my-search-revision.json
```

The new record must have a different `recordId`. The predecessor is never rewritten, and a revision requires a new output path.

## Example results

The [editable search-handoff diagram](docs/search-workflow.md) shows where drafting ends, where an operator executes a search, and what the exported record does and does not establish.

The [example search record](examples/search-record.json) retains the synthetic query, its SHA-256 fingerprint of exact file bytes, a structural audit, and `executionStatus: "draft"` with `resultCount: null`. The app's built-in screening examples all remain **Needs human review**, including apparently relevant text, missing text, and exclusion cues. No recall, precision, or time-saving claim follows from those examples.

## Practical use and limitations

### What the indicators mean

The planner shows how many fields contain text and whether certain words were mentioned. It does not score protocol quality, certify search coverage, or establish that screening or piloting has happened. For example, writing “we will pilot the form” produces a mention prompt, not a completed-pilot status.

Keyword matching recognizes complete words and literal phrases. It can show “animal study” even in “this was not an animal study,” because it does not interpret negation or context. It also misses relevant synonyms that are not in your configured phrases. These limitations are visible in the app and export. [Methods and limitations](docs/methods-and-limitations.md) explain the behavior and its rationale.

Open **Flow** to see where records leave screening. Replace the example counts with whole numbers, including zero. The chart appears once the counts reconcile. It assumes one retained record per report, so check report-to-study links separately. The manual search checklist records which boxes you checked.

### Inspect a search draft

The standalone [search checker](docs/search-audit.md) records the input fingerprint and flags a small set of structural issues without sending the query anywhere:

```sh
node tools/audit-search.mjs --input examples/search-draft.txt
```

It checks quotes, delimiters, empty groups, and selected text hazards. A clean result does not validate the strategy or the database syntax. The planner now also retains concept terms beyond the previous six-term cap, so user-supplied alternatives are not silently omitted.

An operator-reported search record is a handoff format, not a full PRISMA-S report. It does not capture every source, query revision, deduplication procedure, or independent review decision. See the [practical-use contract](docs/practical-use.md) for its fields and failure behavior.

The optional revision block links a record to the previous version through its record ID and exact file SHA-256, and includes your reason for the change. This link does not prove that the history is complete, identify the author, or verify that a search ran. The search date describes the search, not the revision, so a corrected historical record can retain its earlier search date.

## Documentation

| Page | Purpose |
| --- | --- |
| [Glossary](docs/glossary.md) | Definitions of scientific, statistical, and software terms |
| [Assumptions](docs/assumptions.md) | Rationale, checks, and consequences of each material assumption |
| [Reference list](docs/references.md) | Complete citations and the role of each source |
| [Reference audit](docs/reference-audit.json) | Source checks, access levels, and remaining limitations |
| [Documentation and workflow review](docs/review-2026-10-26.md) | Support, contribution guidance, and current validation |
| [Maintenance and source review](docs/review-2026-10-21.md) | Static-tool cleanup, source checks, validation, and remaining limits |
| [Editorial review](docs/review-2026-10-20.md) | Corrections and checks completed on October 20, 2026 |
| [Project context](docs/project-context.md) | Background, rationale, and themes |
| [Biology and concepts](docs/biology-and-concepts.md) | Evidence-review concepts and boundaries |
| [Methods and limitations](docs/methods-and-limitations.md) | Literal matching and planning semantics |
| [Data provenance](docs/data-provenance.md) | Synthetic fixtures and operator-supplied content |
| [Practical use](docs/practical-use.md) | Search record contract and worked example |
| [References](review-compass-showcase/references.html) | Educational sources and reporting guidance |
| [Rapid literature review](docs/literature-review.md) | Exact search log and source-to-code decisions |
| [Search audit](docs/search-audit.md) | Query scanner, offsets, and exit codes |

## Development and reuse

### Static application and development tools

The [planner](review-compass-showcase/) runs directly from HTML, CSS and JavaScript.
Use the [quick start](#quick-start) to serve it locally. The [development container](.devcontainer/devcontainer.json)
runs `npm test` when it starts for the first time. Start the Python server separately when you want to use the planner.

The [package manifest](package.json) defines a test command with no npm dependencies.
The [lockfile](package-lock.json) contains only this project. You can run the tests
without installing packages. With npm available, `npm test` runs the same command shown below.

### Run the tests

With Node.js 22 or later:

```sh
node --test tests/*.test.mjs
```

The tests cover relevant and empty records, absent keywords, negation, exclusion cues, partial-word errors such as `rat` matching `rate`, Unicode phrases, literal regular-expression characters, exports, and the separation between entered text and completed work. GitHub Actions runs these checks and checks the two UI modules for JavaScript syntax errors.

### Sources and scope

The project uses published reporting guidance as a reference for planning prompts. PRISMA-S supports transparent reporting of search methods; it does not validate this app or convert a checklist into a measure of review quality. An established research tool such as ASReview LAB uses trained models and reviewer labels for a different screening workflow. This app neither implements that system nor claims comparable performance.

- Rethlefsen ML et al. (2021). PRISMA-S: an extension to the PRISMA Statement for Reporting Literature Searches in Systematic Reviews. *Systematic Reviews*, 10, 39. [Rethlefsen et al. (2021): doi:10.1186/s13643-020-01542-z](https://doi.org/10.1186/s13643-020-01542-z).
- de Bruin J et al. (2025). ASReview LAB v.2: Open-source text screening with multiple agents and a crowd of experts. *Patterns*, 6(7), 101318. [doi:10.1016/j.patter.2025.101318](https://doi.org/10.1016/j.patter.2025.101318).

The 2025 ASReview citation concerns version 2; its current repository advertises version 3. Results and capabilities must be attributed to the evaluated version. The [in-app reference page](review-compass-showcase/references.html) includes the broader educational sources. No sensitivity, specificity, recall, reliability, or time-saving estimate has been established for Review Compass.

### Data handling and repository history

The static app does not send entered text to a server. When served from `localhost` or `127.0.0.1` (or opened as a local file if the browser permits storage), the planner may save project text, record text, and notes in browser local storage so they survive a reload. On other hosts, those fields use tab memory. Exports contain your entered information, so inspect them before sharing. The manual audit and flow inputs use in-memory state.

Review Compass began with Microsoft's JavaScript portfolio template. The [template history](TEMPLATE_ORIGIN.md) links to the original React example and tutorials. The [MIT license and copyright notice](LICENSE) remain in this repository. No source code was copied from PRISMA-S or ASReview.

See [support](SUPPORT.md) for questions and bug reports, the [security policy](SECURITY.md) for private vulnerability reports, and the [conduct notice](CODE_OF_CONDUCT.md) for context on the upstream policy.

The [rapid practice review](docs/literature-review.md) records the sources behind the new search handoff format. Its fields were written for this project; no third-party search or screening code was copied.
