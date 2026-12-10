# Reproducible public-data decision case

Run the bundled synthetic example from the suite directory.

~~~sh
npm run evidence -- --case examples/trade-evidence-case.json --out-dir .cache/evidence-demo
node scripts/check-evidence.mjs
~~~

The command writes evidence.json and decision-brief.md. Use the example as a template. Declare a question, verification date, two periods, sources and readings. The optional intent supplies configurable region and measure names. The engine compares matching units and statistical scopes and reports gaps. Policy observations declare joint coverage of region, period, market and policy scope. A share requires a cited same-scope denominator. Candidate policies rank by comparable city pair, one city, province and checklist. Use source locators for reproducibility and one upstream ID for syndicated news.
