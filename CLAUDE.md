# react-web-kit

`@vigilant-parakeet/react-web-kit`, a public npm package. The [README](README.md) is its contract with its consumers and
ships with it. Run the npm scripts of `package.json` in the devcontainer.

- The kit never depends on consumer code: what is application-specific reaches it as a parameter.
- Breaking for consumers (`feat!:`): a removed or changed export or entry point, or a raised peer-dependency minimum.
- release-please keeps a release pull request with the next version; merging it publishes to npm. A change to what the
  package ships (`src/`, `README.md`) takes `fix:` or `feat:`, so installed copies, which the Claude Code plugin's skill
  reads, carry it. Everything else takes `docs:` or `chore:`.
- A change to the plugin's skill bumps `version` in `claude-plugin/.claude-plugin/plugin.json`.
