# AGENTS.md: github.com/bajor/unpolar-website

## Rex Linux offload (`ADR-0100`)

`make check` and `make test` (Python and Node/Playwright site checks) are
Linux-testable and auto-offload from macOS (`floor-mac`) to `linux-opt-host`
over Rex whenever `UNPOLAR_LINUX_HOST` is set (`make check`, `make test`,
`make offload-check`, `make offload-test`, `tools/rex-offload`; set
`UNPOLAR_LOCAL_ONLY=1` only as an offline override). Local Mac work runs
`tools/rex-offload --mac-preflight` (enforcing zero local Rust on macOS and
auto-pruning `> 12h` stale caches/artifacts when free disk space is `< 15 GiB`,
failing closed `< 5 GiB`).

<!-- entire-agent:begin -->
Read .entire/agent-guide.md for this repository's workflow, source inspection, and verification guidance.
@.entire/agent-guide.md
<!-- entire-agent:end -->
