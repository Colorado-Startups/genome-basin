# Contributing

```mermaid
flowchart LR
  F["Fork and branch"] --> C["git commit -s"]
  C --> P["Pull request to main"]
  P --> K{"ci / ci-ok and DCO"}
  K -- red --> C
  K -- green --> R["A maintainer reads the whole diff"]
  R --> M["Squash merge"]
  M --> W["Live site builds from Colorado-Startups/website"]
```

Genome Basin is open to everyone. Corrections, primary sources, organisations, tooling fixes, and good questions all count. You do not need to be an engineer to help.

## Ways to help

[SUPPORT.md](SUPPORT.md) lists where each question, issue form, and security concern goes. A change ready for review arrives as a pull request against `main`.

Issues labelled `good first issue` on [Board #24](https://github.com/orgs/Colorado-Startups/projects/24) are a good place to start.

## Making a pull request

1. Fork `Colorado-Startups/genome-basin` and clone your fork.
2. Create a branch, make your change, and commit with a DCO sign-off: `git commit -s`.
3. Push to your fork and open a pull request against `main`. Fill in the pull request template.
4. Watch the checks (`ci / ci-ok` and `DCO`) and fix anything red.

### Sources and read dates

| Rule | Why |
| --- | --- |
| Every factual claim cites a public `https` URL with its publisher | Keep Fitzsimons, CU Anschutz, and regional facts verifiable |
| Record the ISO date (`YYYY-MM-DD`) you read the source | Make stale data easy to spot and refresh |
| Keep any direct quote to 15 words or fewer | Summarizing in plain language keeps data clear and clean |
| Zero em dashes or spaced en dashes in Markdown prose | Enforced by `.github/workflows/ci.yml` |

## Who decides

Paul (`@paul-co-startups`), founder of Colorado Startups, sets the product and the vision. Maintainers review and merge. A pull request merges when `ci / ci-ok` and `DCO` pass and a maintainer has read the whole diff. Disagreement goes to [Discussions](https://github.com/Colorado-Startups/genome-basin/discussions), and Paul makes the final call on product and vision.
