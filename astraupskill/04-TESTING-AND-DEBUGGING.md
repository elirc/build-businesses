# Test the invariant and the failure boundary

Run the project commands from its root after `npm ci`:

```powershell
npm test
npm run typecheck
npm run lint
npm run build
```

The test command uses Node's test runner through tsx, with test-file concurrency limited to one. [Domain tests](../tests/domain.test.ts) exercise pure commands and migrations. [Storage tests](../tests/storage.test.ts) use fake-indexeddb to exercise transaction control, competing connections and recovery behavior. A browser run is still needed to check actual Chromium storage, React forms, downloads, navigation and responsive presentation. The [verification record](VERIFICATION.md) records what was actually run.

## Reproduce the browser evidence

The delivery's browser run is reproducible; it is not part of `npm test`.

```powershell
python --version                      # 3.11+ used for the recorded run
pip install playwright
python -m playwright install chromium
npm run build
python scripts/verify_browser.py      # starts the built app, drives Chromium, writes evidence
```

Output lands under `Path(os.environ.get('LOCALOPS_BROWSER_OUTPUT', ROOT / 'verification-browser')).resolve()` (see the top of the script): `results.json` plus numbered screenshots (`01-payment-rejection.png`, `02-inventory.png`, `03-reminders.png`, `04-conflict-draft.png`) and `failure-tab-N.png` when a step fails. The recorded run took about 222 seconds on the delivery machine, most of it the build and the second-tab conflict scenario. If Chromium fails to launch, run `python -m playwright install --with-deps chromium` once.

## Make a rejected write observable

Start with 2.500 kg of stock. Export the workspace. Attempt an adjustment of -2.501 kg with a reason. Expect rejection. Export again and compare the item, movements, revision and activity history. All should match the state before the attempt. Checking only the visible stock label is insufficient: the original app clamped stock to zero while recording an inconsistent movement.

The storage suite also forces an abort after a put request has been issued. Request success and transaction completion are different events. The repository must reject that write and retain the previous workspace. A later explicit retry after the injected failure has been removed should succeed. This test does not simulate a real disk power failure; it proves the code's acknowledgement and rollback handling for the injected transaction failure.

## Debug a stale tab systematically

1. Open two tabs at the same exact origin and refresh both.
2. Open a contact editor in each and record the displayed workspace revision.
3. Save in the first tab, then submit the second tab's older draft.
4. Confirm the second draft remains intact and the persisted contact retains the first accepted change.
5. Refresh and compare the current values with your draft before choosing whether to reapply it.

If both saves succeed from the same expected revision, inspect whether the revision check happens inside the read/write transaction. A check performed before opening the transaction creates a time-of-check/time-of-use gap. If the second form vanishes on rejection, inspect the UI's success and catch paths; form clearing belongs after acceptance.

## Diagnose import failures without erasing evidence

Download the original raw text before editing a copy. First verify JSON syntax, then schema version, required fields, numeric precision and references. An empty contacts array is valid if no other record references a contact. A missing contacts field is not the same thing. A partial-payment record needs an explicitly reconciled paid amount. Unsupported older shapes are not automatically guessed into the new model.

Never “fix” an import test by adding sample contacts or defaulting a malformed amount to zero. That changes user data. Write a fixture showing the exact problem and the intended migration rule. If the information is missing, require review or reject the migration with a useful explanation.

## Separate evidence levels

Typechecking verifies static compatibility. Unit and repository tests verify selected behaviors. The production build verifies bundling. Browser tests verify selected real interactions. Screenshots show visual presentation. None of these alone proves all-browser compatibility, accessibility compliance, accounting correctness or recovery after hardware failure. A good completion report states both the evidence and its boundary.


## A browser-only notification mistake

A screenshot can reveal a correctness bug that record-count assertions miss. Consider a page that displays "Another tab saved changes" immediately after its own save. The persistence result may be correct, but the explanation shown to the user is wrong.

BroadcastChannel excludes the sending channel object from delivery; it does not exclude every channel object in the sending tab. Creating a new sender for each announcement means the same tab's separate listener receives that message. See the [BroadcastChannel contract](https://developer.mozilla.org/en-US/docs/Web/API/BroadcastChannel).

LocalOps keeps one channel object in a ref, creates it in the effect and uses that same object to announce accepted changes. Its cleanup closes that object and clears the ref. Another tab has a different object and still receives the notification. This is separate from IndexedDB concurrency: a notification is advisory, while the transactional revision check decides whether a write can be accepted.

The browser regression observes actual message delivery after ordinary contact saves and checks that the sending page does not show the warning. The two-tab scenario also checks that the other page does show it before attempting its stale save. Testing both directions prevents a misleading fix that simply disables notifications everywhere. When debugging a similar issue, identify the lifetime and identity of each channel object rather than assuming that a browser tab is the message source boundary.
