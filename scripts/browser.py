import json
from pathlib import Path
conflicts=json.loads((Path(__file__).resolve().parents[1]/'data/conflicts.json').read_text(encoding='utf-8'))
resolved=sum(c['resolution']=='resolved' for c in conflicts)
pending=sum(c['resolution']=='pending' for c in conflicts)
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
 for w in [390,1366]:
  a=b.new_page(viewport=dict(width=w,height=850));a.set_default_timeout(4000);errors=[];a.on('pageerror',lambda e:errors.append(e));a.goto('http://127.0.0.1:8765');a.wait_for_selector('#general-list button')
  print(w,a.inner_text('#result-count'));a.select_option('#faction',value='漢');print(a.inner_text('#result-count'));a.click('#general-list button');a.click('#theme-toggle');a.click('#reset')
  for v in ['compare','ranking','quality']:
   a.click('[data-view='+v+']');print(v,a.evaluate('document.body.scrollWidth'),a.inner_text('#'+v)[:45])
  a.click('[data-view=ranking]');a.fill('#level','1');a.press('#level','Enter');print(a.inner_text('#ranking-count'))
  a.click('[data-view=events]')
  a.fill('#event-query','リンホウケッ')
  a.click('#event-results summary')
  a.click('#event-results .tactic summary')
  a.select_option('#event-results select','5')
  assert '一計害三賢' in a.inner_text('#event-results') and '蜀・姜維' in a.inner_text('#event-results')
  assert '41.11' in a.inner_text('#event-results')
  assert a.evaluate('document.body.scrollWidth<=innerWidth')
  a.select_option('#event-type','兵種')
  assert a.locator('#event-results details').count()==0
  a.click('[data-view=quality]')
  assert '戦法詳細の未確認 0件' in a.inner_text('#quality')
  assert f'解決済み {resolved}件 / 要確認 {pending}件' in a.inner_text('#quality')
  assert not errors, errors
