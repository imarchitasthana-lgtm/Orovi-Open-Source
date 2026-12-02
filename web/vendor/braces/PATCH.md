# Local braces hardening

This is the MIT-licensed `braces` 3.0.3 source with an Orovi-owned nesting guard, versioned `3.0.3-orovi.1`. The upstream copyright and license remain in LICENSE. It is not an upstream release.

The original advisory [GHSA-vfj7-8cjw-p6xm](https://github.com/advisories/GHSA-vfj7-8cjw-p6xm) was withdrawn on October 23, 2026 as not practically exploitable. The guard is retained as defensive resource bounding, not as a claim that upstream 3.0.3 has an active advisory or that changing the package version establishes security.

`lib/depth.js` caps recursive depth at 128. The parser checks structural opening delimiters before pushing; the compile, stringify and expand walkers enforce the same bound for direct AST callers. Expand's parent traversal is also bounded. Excessive depth throws a SyntaxError with code BRACES_MAX_DEPTH. Caller options cannot disable the bound. This deliberately rejects unusually deep patterns previously accepted by upstream.

Run `npm run test:dependencies`. The regression suite checks strings, direct ASTs, cycles, quoted and escaped delimiters, ordinary expansion, micromatch/fast-glob consumers, and Tailwind 3 compatibility with the patched selector parser. Changes to this fork require those checks and a production build. Reassess the fork when upgrading upstream; npm audit alone cannot verify a local patch.
