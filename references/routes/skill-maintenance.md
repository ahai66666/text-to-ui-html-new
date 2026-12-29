# Skill maintenance

Maintain this text-to-ui-html-new repository. Edit canonical sources, run `node scripts/rebuild-skill.mjs`, then verify with `node scripts/rebuild-skill.mjs --check` and run the tests before packing a runtime ZIP. Development commands operate only in this repository. Layout screenshots, tests and history are excluded from runtime delivery.

Use `query-resources.mjs --workflow skill-maintenance --stage intake`, then validation. This workflow does not require a page Context Packet, Task, Pattern or Blueprint. Query individual normative resources with --resource only when needed. Validation commands rebuild and check the skill itself; no page generator is suggested.
