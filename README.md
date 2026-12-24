# Genome Basin

<img src="https://raw.githubusercontent.com/Colorado-Startups/brand/v5.10.0/dist/crests/genome-basin-512.png" alt="Genome Basin crest" width="72">

The [Colorado Startups](https://coloradostartups.org) region spanning Fitzsimons Innovation Community and CU Anschutz in central Aurora west toward Denver. Core cities are **Aurora**, **Glendale**, and **Cherry Hills Village**, with **Sheridan** and **Commerce City** nearby.

[![Map of Genome Basin](https://coloradostartups.org/maps/genome-basin.svg)](https://coloradostartups.org/regions/genome-basin/)

## Overview

| Metric | Value |
| --- | --- |
| Primary site | [genomebasin.co](https://genomebasin.co) (`biosciencebasin.co` 301-redirects here) |
| Site runtime | Built from [Colorado-Startups/website](https://github.com/Colorado-Startups/website/tree/main/sites/genome-basin) (`@cs/region`) |
| MCP endpoint | [`genomebasin.co/mcp`](https://genomebasin.co/mcp) |
| Brand & Hero Agents | Pinned to [`Colorado-Startups/brand@v5.10.0`](https://github.com/Colorado-Startups/brand/releases/tag/v5.10.0) (Decision 147). Colorado Startups keepers and Colympus teammates on `genomebasin.co` are Hero Agents powered by AI and run by Colorado Startups, with human review. |
| Project board | [Board #24](https://github.com/orgs/Colorado-Startups/projects/24) |
| Region directory | [coloradostartups.org/regions/genome-basin/](https://coloradostartups.org/regions/genome-basin/) |
| Footprint | 95 sq mi / 1x Silicon Valley |
| Core cities | Aurora, Glendale, Cherry Hills Village (nearby: Sheridan, Commerce City) |
| Anchor corridor | Fitzsimons Innovation Community / CU Anschutz west toward central Denver |
| License | [CC0-1.0](LICENSE) |

## Data and publishing flow

```mermaid
flowchart LR
  Repo["Colorado-Startups/genome-basin<br/>Doctrine &amp; data/"] --> Web["Colorado-Startups/website<br/>region/ + sites/genome-basin/"]
  Hubs["6 Data Hubs + D1"] --> Web
  Web --> Site["genomebasin.co + /mcp"]
```

## Contributing and governance

| File | Purpose |
| --- | --- |
| [CONTRIBUTING.md](CONTRIBUTING.md) | Branching, `git commit -s` sign-off, source rules, and PR review |
| [SUPPORT.md](SUPPORT.md) | Where to send questions, ideas, corrections, and site bugs |
| [SECURITY.md](SECURITY.md) | Private vulnerability reporting and repository security posture |
| [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md) | Contributor Covenant 3.0 community standards |
| [AGENTS.md](AGENTS.md) | Instructions for coding agents working in this repository |

## License

Everything written by Colorado Startups in this repository is dedicated to the public domain under [CC0 1.0 Universal](LICENSE). `CODE_OF_CONDUCT.md` is adapted from [Contributor Covenant 3.0](https://www.contributor-covenant.org/version/3/0/) under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).
