"""Exercise LocalOps in a disposable Chromium profile and local production server."""
from pathlib import Path
import json, os, socket, subprocess, sys, time, urllib.request
from playwright.sync_api import sync_playwright, expect

ROOT = Path(__file__).resolve().parents[1]
OUT = Path(os.environ.get('LOCALOPS_BROWSER_OUTPUT', ROOT / 'verification-browser')).resolve()
PORT = int(os.environ.get('LOCALOPS_BROWSER_PORT', '5583'))
URL = f'http://127.0.0.1:{PORT}'
OUT.mkdir(parents=True, exist_ok=True)
if any(OUT.iterdir()):
    raise SystemExit('Use a new empty output directory; existing evidence is not replaced.')
with socket.socket() as probe:
    if probe.connect_ex(('127.0.0.1', PORT)) == 0:
        raise SystemExit('Verification port is occupied; no existing server will be reused.')
log = (OUT / 'server.log').open('wb')
env = {**os.environ, 'NEXT_TELEMETRY_DISABLED': '1'}
server = subprocess.Popen(['node', 'node_modules/next/dist/bin/next', 'start', '--hostname', '127.0.0.1', '--port', str(PORT)], cwd=ROOT, env=env, stdout=log, stderr=subprocess.STDOUT, creationflags=getattr(subprocess, 'CREATE_NO_WINDOW', 0))
checks = []

def state(page):
    return page.evaluate("""() => new Promise((resolve,reject) => {
      const open=indexedDB.open('localops-ledger-v3',1);
      open.onerror=()=>reject(open.error);
      open.onsuccess=()=>{const db=open.result;const tx=db.transaction('workspace','readonly');const request=tx.objectStore('workspace').get('current');let value;request.onsuccess=()=>value=request.result;tx.oncomplete=()=>{db.close();resolve(value??null);};tx.onabort=()=>reject(tx.error);};
    })""")

def saved(page):
    expect(page.get_by_role('region', name='Record editor')).to_have_count(0, timeout=60000)
    expect(page.get_by_role('status')).to_contain_text('Saved to this browser.', timeout=60000)

def nav(page, name):
    page.bring_to_front()
    page.get_by_role('navigation', name='Workspace sections').get_by_role('button', name=name, exact=True).click()

def form(page):
    return page.get_by_role('region', name='Record editor')

def create(page, section, values):
    nav(page, section)
    page.get_by_role('button', name='New record', exact=True).click()
    editor = form(page)
    for label, value in values.items():
        control = editor.get_by_label(label, exact=True)
        if control.evaluate('(e)=>e.tagName') == 'SELECT':
            control.select_option(label=value)
        else:
            control.fill(value)
    editor.get_by_role('button', name='Save record', exact=True).click()
    saved(page)

def row(page, title):
    return page.locator('article.record').filter(has=page.get_by_role('heading', name=title, exact=True))

def snapshot(page, name):
    page.screenshot(path=str(OUT / name), full_page=True)
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth + 1'), 'Horizontal overflow'

def check(name, fn):
    try:
        fn()
        checks.append({'name': name, 'passed': True})
    except Exception as error:
        checks.append({'name': name, 'passed': False, 'error': str(error)})
        for index, target in enumerate(context.pages):
            try:
                if not target.is_closed():
                    target.screenshot(path=str(OUT / f'failure-tab-{index}.png'), full_page=True)
                    (OUT / f'failure-tab-{index}.html').write_text(target.content(), encoding='utf-8')
            except Exception:
                pass
        raise

try:
    deadline = time.monotonic() + 300
    while True:
        if server.poll() is not None:
            raise RuntimeError('Verification server exited; inspect server.log')
        try:
            with urllib.request.urlopen(URL, timeout=5) as response:
                if response.status == 200:
                    break
        except Exception:
            if time.monotonic() > deadline:
                raise RuntimeError('Server readiness timeout')
            time.sleep(1)
    with sync_playwright() as pw:
        executable = os.environ.get('ASTRA_BROWSER_EXECUTABLE')
        browser = pw.chromium.launch(headless=True, **({'executable_path': executable} if executable else {}))
        context = browser.new_context(viewport={'width': 1440, 'height': 1000}, accept_downloads=True)
        context.set_default_timeout(60000)
        page = context.new_page()
        page.on('dialog', lambda dialog: dialog.accept())
        page.goto(URL, wait_until='networkidle', timeout=180000)

        def initialize():
            expect(page.get_by_role('button', name='Review empty workspace')).to_be_enabled()
            assert state(page) is None
            page.get_by_role('button', name='Review empty workspace').click()
            assert state(page) is None, 'Preview wrote data'
            page.get_by_role('button', name='Use reviewed workspace').click()
            expect(page.get_by_role('status')).to_contain_text('Reviewed workspace saved')
            assert len(state(page)['transactions']) == 0
        check('explicit empty initialization and read-only preview', initialize)

        def contacts():
            page.evaluate('''() => {
              window.__localopsNotifications = 0;
              window.__localopsObserver = new BroadcastChannel('localops-changes');
              window.__localopsObserver.onmessage = () => window.__localopsNotifications++;
            }''')
            create(page, 'People', {'Name': 'Mira Supply', 'Role': 'supplier', 'Phone': '555-0100'})
            row(page, 'Mira Supply').get_by_role('button', name='Edit', exact=True).click()
            form(page).get_by_label('Phone', exact=True).fill('555-0101')
            form(page).get_by_role('button', name='Save record', exact=True).click()
            saved(page)
            assert state(page)['contacts'][0]['version'] == 2
            assert state(page)['contacts'][0]['phone'] == '555-0101'
            page.wait_for_function('window.__localopsNotifications >= 2')
            expect(page.get_by_text('Another tab saved changes.', exact=False)).to_have_count(0)
            page.evaluate('window.__localopsObserver.close()')
        check('contact create edit and accepted version', contacts)

        def payments():
            create(page, 'Money', {'Date': '2026-09-09', 'Description': 'Market sale', 'Category': 'Sales', 'Total amount': '10.50', 'Contact': 'Mira Supply'})
            w = state(page)
            assert w['transactions'][0]['amountCents'] == 1050 and w['payments'] == []
            row(page, 'Market sale').get_by_role('button', name='Add payment').click()
            form(page).get_by_label('Date', exact=True).fill('2026-09-09')
            form(page).get_by_label('Payment amount', exact=True).fill('3.01')
            form(page).get_by_role('button', name='Save record', exact=True).click()
            saved(page)
            assert state(page)['payments'][0]['amountCents'] == 301
            expect(row(page, 'Market sale')).to_contain_text('$7.49 outstanding')
            before = state(page)
            row(page, 'Market sale').get_by_role('button', name='Add payment').click()
            form(page).get_by_label('Date', exact=True).fill('2026-09-09')
            form(page).get_by_label('Payment amount', exact=True).fill('7.50')
            form(page).get_by_role('button', name='Save record', exact=True).click()
            expect(page.get_by_role('status')).to_contain_text('Payments cannot exceed')
            assert state(page) == before
            expect(form(page).get_by_label('Payment amount', exact=True)).to_have_value('7.50')
            snapshot(page, '01-payment-rejection.png')
            form(page).get_by_role('button', name='Close editor').click()
        check('exact payment cash and retained overpayment draft', payments)

        def stock():
            create(page, 'Inventory', {'Name': 'Rice', 'Category': 'Food', 'Unit (kg, pieces, litres)': 'kg', 'Opening quantity': '2.500', 'Reorder at or below': '1.000', 'Unit cost': '1.25', 'Supplier': 'Mira Supply'})
            row(page, 'Rice').get_by_role('button', name='Adjust stock').click()
            form(page).get_by_label('Quantity change (negative to remove)', exact=True).fill('-0.125')
            form(page).get_by_label('Reason', exact=True).fill('Measured use')
            form(page).get_by_role('button', name='Save record', exact=True).click()
            saved(page)
            expect(row(page, 'Rice')).to_contain_text('2.375 kg')
            before = state(page)
            row(page, 'Rice').get_by_role('button', name='Adjust stock').click()
            form(page).get_by_label('Quantity change (negative to remove)', exact=True).fill('-2.376')
            form(page).get_by_label('Reason', exact=True).fill('Rejected overdraw')
            form(page).get_by_role('button', name='Save record', exact=True).click()
            expect(page.get_by_role('status')).to_contain_text('Stock must stay')
            assert state(page) == before
            form(page).get_by_role('button', name='Close editor').click()
            snapshot(page, '02-inventory.png')
        check('fractional stock movement and atomic overdraw rejection', stock)

        def references():
            nav(page, 'People')
            before = state(page)
            row(page, 'Mira Supply').get_by_role('button', name='Delete', exact=True).click()
            expect(page.get_by_role('status')).to_contain_text('references a missing record')
            assert state(page) == before
            create(page, 'People', {'Name': 'Temporary person'})
            row(page, 'Temporary person').get_by_role('button', name='Delete', exact=True).click()
            expect(page.get_by_role('status')).to_contain_text('Change saved')
            assert len(state(page)['contacts']) == 1
        check('reference-protected and ordinary delete paths', references)

        def asset_log_budget():
            create(page, 'Assets', {'Name': 'Mill', 'Asset type': 'Machine', 'Quantity': '1', 'Recorded value': '200.00', 'Acquired date': '2026-01-01', 'Responsible contact': 'Mira Supply'})
            create(page, 'Daily log', {'Title': 'Belt checked', 'Category': 'Maintenance', 'Related asset': 'Mill', 'Notes': 'No repair needed.'})
            create(page, 'Budgets', {'Category': 'Feed', 'Monthly target': '100.00'})
            w = state(page)
            assert w['logs'][0]['linkedAssetId'] == w['assets'][0]['id']
            assert w['budgets'][0]['monthlyLimitCents'] == 10000
        check('asset log and budget forms retain valid relationships', asset_log_budget)

        def recurring():
            create(page, 'Reminders', {'Title': 'Monthly review', 'Due date': '2026-01-31', 'Repeat': 'Monthly'})
            row(page, 'Monthly review').get_by_role('button', name='Complete', exact=True).click()
            expect(page.get_by_role('status')).to_contain_text('Change saved')
            w = state(page)
            assert len(w['reminders']) == 2 and w['reminders'][1]['dueDate'] == '2026-02-28'
            snapshot(page, '03-reminders.png')
        check('calendar recurrence creates one linked occurrence', recurring)

        def conflicts():
            nav(page, 'People')
            second = context.new_page()
            second.on('dialog', lambda d: d.accept())
            second.goto(URL, wait_until='networkidle')
            nav(second, 'People')
            page.bring_to_front()
            row(page, 'Mira Supply').get_by_role('button', name='Edit', exact=True).click()
            second.bring_to_front()
            row(second, 'Mira Supply').get_by_role('button', name='Edit', exact=True).click()
            page.bring_to_front()
            form(page).get_by_label('Phone', exact=True).fill('555-0200')
            second.bring_to_front()
            form(second).get_by_label('Phone', exact=True).fill('555-0300')
            page.bring_to_front()
            form(page).get_by_role('button', name='Save record', exact=True).click()
            saved(page)
            expect(page.get_by_text('Another tab saved changes.', exact=False)).to_have_count(0)
            second.bring_to_front()
            expect(second.get_by_text('Another tab saved changes.', exact=False)).to_be_visible(timeout=60000)
            form(second).get_by_role('button', name='Save record', exact=True).click()
            expect(second.get_by_role('status')).to_contain_text('Another tab changed')
            expect(form(second).get_by_label('Phone', exact=True)).to_have_value('555-0300')
            assert state(second)['contacts'][0]['phone'] == '555-0200'
            with second.expect_download() as event:
                form(second).get_by_role('button', name='Export draft').click()
            draft = json.loads(Path(event.value.path()).read_text())
            assert draft['values']['phone'] == '555-0300'
            snapshot(second, '04-conflict-draft.png')
            second.close()
        check('two tabs reject stale edits and export retained drafts', conflicts)

        def malformed_import():
            nav(page, 'Backups')
            before = state(page)
            page.get_by_label('Review backup file', exact=True).set_input_files({'name': 'bad.json', 'mimeType': 'application/json', 'buffer': b'{broken'})
            expect(page.get_by_role('status')).to_contain_text('not valid JSON')
            assert state(page) == before
            expect(page.get_by_role('button', name='Use reviewed workspace')).to_have_count(0)
            page.get_by_role('button', name='Cancel review').click()
        check('malformed import preserves current workspace', malformed_import)

        def export_reload():
            before = state(page)
            with page.expect_download() as event:
                page.get_by_role('button', name='Export workspace', exact=True).click()
            assert json.loads(Path(event.value.path()).read_text()) == before
            page.reload(wait_until='networkidle')
            expect(page.get_by_role('status')).to_contain_text('Local records loaded')
            assert state(page) == before
            snapshot(page, '05-overview.png')
        check('backup export is read-only and accepted records survive reload', export_reload)

        def responsive():
            nav(page, 'People')
            page.get_by_role('button', name='New record', exact=True).click()
            form(page).get_by_label('Name', exact=True).fill('Keep this draft')
            for width in [1440, 800, 390]:
                page.set_viewport_size({'width': width, 'height': 1000})
                snapshot(page, f'06-form-{width}.png')
                expect(form(page).get_by_label('Name', exact=True)).to_have_value('Keep this draft')
            page.set_viewport_size({'width': 1440, 'height': 1000})
            form(page).get_by_role('button', name='Close editor').click()
        check('responsive editor retains draft at desktop tablet and phone widths', responsive)

        def failed_write():
            nav(page, 'People')
            page.get_by_role('button', name='New record', exact=True).click()
            form(page).get_by_label('Name', exact=True).fill('Retained after abort')
            before = state(page)
            page.evaluate("""() => {window.__localopsPut=IDBObjectStore.prototype.put;IDBObjectStore.prototype.put=function(...args){const request=window.__localopsPut.apply(this,args);this.transaction.abort();return request;};}""")
            try:
                form(page).get_by_role('button', name='Save record', exact=True).click()
                expect(page.get_by_role('status')).to_contain_text('Storage did not accept')
                expect(form(page).get_by_label('Name', exact=True)).to_have_value('Retained after abort')
                assert state(page) == before
            finally:
                page.evaluate('IDBObjectStore.prototype.put=window.__localopsPut;delete window.__localopsPut;')
            form(page).get_by_role('button', name='Save record', exact=True).click()
            saved(page)
        check('real IndexedDB abort retains draft and permits explicit later retry', failed_write)

        def pagination_csv():
            for index in range(12):
                create(page, 'People', {'Name': f'Practice {index:02d}'})
            create(page, 'People', {'Name': '=SUM(A1)', 'Notes': 'literal .* search'})
            expect(page.get_by_text('Page 1 of 2', exact=True)).to_be_visible()
            page.get_by_role('button', name='Next', exact=True).click()
            expect(page.get_by_text('Page 2 of 2', exact=True)).to_be_visible()
            page.get_by_label('Search records', exact=True).fill('.*')
            expect(page.locator('article.record')).to_have_count(1)
            expect(page.get_by_text('Page 1 of 1', exact=True)).to_be_visible()
            with page.expect_download() as event:
                page.get_by_role('button', name='Export matching CSV').click()
            raw = Path(event.value.path()).read_text()
            assert "'=SUM(A1)" in raw and len(raw.splitlines()) == 2
            page.get_by_label('Search records', exact=True).fill('')
        check('literal search pagination and formula-safe matching CSV', pagination_csv)

        def replacement():
            old_tab = context.new_page()
            old_tab.on('dialog', lambda d: d.accept())
            old_tab.goto(URL, wait_until='networkidle')
            nav(old_tab, 'People')
            row(old_tab, 'Mira Supply').get_by_role('button', name='Edit', exact=True).click()
            form(old_tab).get_by_label('Phone', exact=True).fill('Old workspace draft')
            nav(page, 'Backups')
            before = state(page)
            page.get_by_role('button', name='Review practice template').click()
            assert state(page) == before
            page.get_by_role('button', name='Use reviewed workspace').click()
            expect(page.get_by_role('status')).to_contain_text('Reviewed workspace saved')
            after = state(page)
            assert after['workspaceId'] != before['workspaceId'] and after['revision'] == before['revision'] + 1
            nav(page, 'Backups')
            with page.expect_download() as event:
                page.get_by_role('button', name='Export recovery snapshots').click()
            snapshots = json.loads(Path(event.value.path()).read_text())
            assert json.loads(snapshots[-1]['raw']) == before
            old_tab.bring_to_front()
            old_tab.get_by_role('button', name='Refresh records', exact=True).click()
            expect(old_tab.get_by_role('status')).to_contain_text('Current records loaded')
            form(old_tab).get_by_role('button', name='Use reviewed revision').click()
            expect(old_tab.get_by_role('status')).to_contain_text('workspace that was replaced')
            expect(form(old_tab).get_by_label('Phone', exact=True)).to_have_value('Old workspace draft')
            assert state(old_tab) == after
            old_tab.close()
        check('reviewed replacement retains exact prior workspace snapshot', replacement)

        def legacy_migration():
            legacy = {'schemaVersion': 2, 'profile': {'name': 'Earlier shop', 'ownerName': 'Owner', 'location': '', 'currency': 'USD', 'mode': 'simple_local', 'operationType': 'custom'}, 'transactions': [{'id': 'txn-old', 'date': '2026-09-09', 'type': 'income', 'category': 'Sales', 'description': 'Earlier partial sale', 'amount': 10, 'party': '', 'status': 'partial', 'notes': ''}], 'inventory': [], 'movements': [], 'assets': [], 'logs': [], 'reminders': [], 'contacts': [], 'budgets': [], 'auditEvents': [], 'settings': {'lowCashReserve': 0, 'monthlySavingsTarget': 0, 'dataSteward': 'Owner', 'checklistDate': '2026-09-09', 'closingChecklist': []}}
            raw = json.dumps(legacy, indent=2)
            migration_context = browser.new_context(viewport={'width': 1440, 'height': 1000})
            migration_context.set_default_timeout(60000)
            migration_context.add_init_script(f'localStorage.setItem("local-operation-ledger-v1", {json.dumps(raw)});')
            migration_page = migration_context.new_page()
            migration_page.on('dialog', lambda d: d.accept())
            migration_page.goto(URL, wait_until='networkidle')
            migration_page.get_by_role('button', name='Review earlier records').click()
            expect(migration_page.get_by_label('Already paid: Earlier partial sale', exact=True)).to_be_visible()
            assert state(migration_page) is None
            migration_page.get_by_label('Already paid: Earlier partial sale', exact=True).fill('3.00')
            migration_page.get_by_role('button', name='Validate reconciliation').click()
            migration_page.get_by_role('button', name='Use reviewed workspace').click()
            expect(migration_page.get_by_role('status')).to_contain_text('Reviewed workspace saved')
            migrated = state(migration_page)
            assert migrated['transactions'][0]['openingPaidCents'] == 300 and migrated['payments'] == []
            assert migration_page.evaluate('localStorage.getItem("local-operation-ledger-v1")') == raw
            snapshot(migration_page, '07-migrated-overview.png')
            migration_context.close()
        check('reviewed legacy partial reconciliation preserves original raw text', legacy_migration)
        context.close()
        browser.close()
finally:
    result = {'passed': len(checks) == 15 and all(c['passed'] for c in checks), 'total': len(checks), 'checks': checks}
    (OUT / 'results.json').write_text(json.dumps(result, indent=2), encoding='utf-8')
    if server.poll() is None:
        server.terminate()
        try:
            server.wait(timeout=30)
        except subprocess.TimeoutExpired:
            server.kill()
            server.wait(timeout=30)
    log.close()
    print(json.dumps(result, indent=2))
if not result['passed']:
    sys.exit(1)
