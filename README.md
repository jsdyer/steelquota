# [Steel Quota](https://coolcode.ca/steelquota/)

By Jeffrey Dyer

Which Canadian steel import quotas still have room? Compare products, partner groups and earlier quarters in kilograms.

<!-- coolcode:guide -->
Choose coated steel sheet for free-trade partners. Check the remaining kilograms alongside the rounded percentage and switch quarters to compare the same product.
<!-- /coolcode:guide -->

## Sources and interpretation

Adapted from Global Affairs Canada’s [steel tariff rate quota reports](https://www.international.gc.ca/trade-commerce/controls-controles/steel-acier/trq_data-donnees_tarifaires.aspx?lang=eng). Independent analysis. No endorsement implied.

The December 24, 2026 archive includes 12 reports covering six quota periods in each partner group. It preserves 276 product rows and 1,714 country rows. The non-FTA series began on June 27, 2025 and the FTA series began on August 1. Periods differ in length, scope and quota. The first extract with just the two most recent periods remains archived.

## Reading the results

Compare observations within a quota period. The last recorded balance of a past period cannot reconstruct earlier days. A zero remaining balance means exhausted. A percentage rounded to 100 may still leave room. A country ceiling can bind earlier. The maximum country percentage is measured against the class allowance. The page calculates country bars from country kilograms divided by the class quota. The CSV retains the publisher’s percentages separately.

An explicit “Max Utilized” for a product with zero remaining is normalized to the full quota, with the label preserved. Unquantified country rows stay blank and retain their label in published_pct. A country subtotal can be absent when no number was published. The country sums for classes 5, 8, 15 and 20 of [Year 1 Quarter 2 FTA](https://www.eics-scei.gc.ca/report-rapport/TRQ_FTA-Q2.htm) differ from the product summary. The tool displays both totals and uses the summary for balances. No cause is assumed. Check eligibility and applicable exceptions against official notices. Quota utilization alone cannot measure tonnes delivered, duties paid or employment effects.

## Extending the archive

Run `python3 refresh.py` daily on Linux with Python 3.11+, curl, system timezone data and the packages in requirements.txt. It reads the latest two started periods for each group. Run `python3 refresh.py --backfill` for every started period on the index. Scheduled reads skip future reports. Review any changes to product counts, headings or partner categories before modifying the parser. UTC retrieval times and checksums are preserved alongside report timestamps in Eastern time.

Run `python3 build.py` offline to verify the extract hashes, merge periods, display the latest country breakdown and retain the last recorded balance per UTC capture day. First recorded zero is a sample date and may be later than exhaustion. Add a story by choosing an archived end date, group and product in app.js. Validate that the source row still illustrates the story after any retrospective revisions.


## Expand or customize

The website runs locally in the visitor's browser. Public files live in web/. The site's shared navigation and anonymous aggregate counters receive no selected values. The [public dataset](https://coolcode.ca/steelquota/data.json) is a JSON export of the same values used for the display. See [the last successful check](https://coolcode.ca/steelquota/status.json) for the UTC check time. Observation dates and report editions are separate.

Use Python 3.12 on Linux with curl, zoneinfo, Node 24 and the packages in requirements.txt if present. From a clean checkout run the following commands.

```sh
if test -f requirements.txt; then python3 -m pip install -r requirements.txt; fi
python3 scripts/sources.py
node --test tests/*.test.mjs
python3 -m unittest discover -s tests -v
python3 scripts/build.py
python3 -m pip install -r tests/browser-requirements.txt
python3 -m playwright install chromium
python3 tests/browser_smoke.py
python3 -m http.server 8000 --directory dist
```

For an offline build use the committed evidence and run only python3 scripts/build.py. To add a source, extend the appropriate parser and its domain checks, register a new program in collection.json if necessary, and update build.py and web/app.js to handle both the older and expanded data. Run scripts/sources.py to validate the extraction and rebuild the export. Do not edit saved editions. Review new classifications and suppression flags, inspect the diff, run the tests and commit the validated data with the code.

The refresh workflow checks daily at the UTC schedule in .github/workflows/refresh.yml. Its manual dispatch repeats the same check. Each validated run adds a dated receipt in checks/. An unrecognized edition, download error or failed test stops the workflow before the archive commit or Pages upload. The separate guard covers the collector and its own schedule. Update the hub operations inventory alongside any schedule change. Push main for GitHub Pages with Actions as the source. PRs only build and check. Never commit dist/.
