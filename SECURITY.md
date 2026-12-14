# Security

| Report | Where |
| --- | --- |
| Preferred | [GitHub private vulnerability reporting](https://github.com/Colorado-Startups/genome-basin/security/advisories/new) |
| Email | info@coloradostartups.org |
| Machine-readable | [`/.well-known/security.txt`](https://genomebasin.co/.well-known/security.txt) (RFC 9116) |
| Never | A public issue |

No bounty. Acknowledgement within seven days is the goal.

## Risks

Genome Basin is public documentation and regional data (`genomebasin.co`, built from `Colorado-Startups/website`): no user accounts, data-storing forms, or private credentials in normal operation.

| Realistic risk, in order | Guard |
| --- | --- |
| A credential committed by accident, such as a Cloudflare or GitHub token | Secret scanning and push protection |
| Unverified regional facts presented as settled claims | Primary-source URL and read-date checks in pull request review |
| Supply-chain drift in workflows or packages | SHA-pinned GitHub Actions and Dependabot cooldown |

## Posture

| Control | Status |
| --- | --- |
| Branch protection | Org ruleset protects `main`: no deletion or force-push; every change by pull request |
| Required status checks | `ci / ci-ok` (`.github/workflows/ci.yml`) and `DCO` |
| Secret scanning | GitHub secret scanning with push protection enabled |
| Fork pull requests | Read-only token, no secrets; first-time contributor runs wait for maintainer approval |
| Dependabot | Weekly updates for `github-actions` with a 14-day cooldown in `.github/dependabot.yml`, merged by hand |
| GitHub Actions | Every external action is pinned to a full 40-character commit SHA |

## Secrets

No repository secrets are required. CI runs read-only via `.github/workflows/ci.yml`.
