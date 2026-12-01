"""Generate a two-page, 1920×1080 browser preview (no video render)."""

import argparse
import re
from pathlib import Path

from illustrations import (badge, burst, client, config_panel, database, glass_tile, job,
                           queue_lane, server_rack, title_word, worker)

KIT = Path(__file__).resolve().parent
OUTPUT = Path('/private/tmp/claude-501/-Users-hnam-orca-projects-springboot-interview/'
              'c087c8d3-28e2-41a2-bb7c-a8f314b55758/scratchpad/illus-preview.html')


def preview():
    template = (KIT / 'template.html').read_text(encoding='utf-8')
    base_css = re.search(r'<style>(.*?)</style>', template, re.S)[1]
    fonts = '\n'.join(re.findall(r'<link\b[^>]*https://fonts\.(?:googleapis|gstatic)\.com[^>]*>', template))
    theme = (KIT / 'themes/neon.css').read_text(encoding='utf-8')
    hardware = (
        title_word('hardware-title', 'Hardware & Clients', accent='Clients')
        + glass_tile('gateway', 280, 332, 144, 'network', 'Gateway')
        + glass_tile('api', 505, 332, 144, 'layers', 'API', tone='violet')
        + server_rack('idle-rack', 750, 310, label='Idle rack')
        + server_rack('busy-rack', 985, 310, label='Busy rack', tone='green', state='busy')
        + database('db', 1225, 332, label='Database')
        + config_panel('store-config', 1440, 310, 300, [('Replicas', '3', 'pill'), ('Read only', False, 'toggle')],
                       title='Storage', tone='violet')
        + client('laptop', 360, 680, 'laptop', 'Laptop', size=130)
        + client('phone', 598, 680, 'phone', 'Phone', tone='violet', size=130)
        + client('monitor', 836, 680, 'monitor', 'Monitor', size=130)
        + client('users', 1074, 680, 'users', 'Users', tone='amber', size=130)
        + badge('clock', 1310, 695, 'clock', 'Queued')
        + badge('ok', 1480, 695, 'ok', 'Ready')
        + badge('error', 1310, 765, 'error', 'Rejected')
        + badge('warn', 1480, 765, 'warn', 'Saturated')
    )
    states = (
        title_word('pool-title', 'Thread Pool', accent='Pool', tone='green')
        + worker('running', 272, 275, label='Active worker')
        + worker('new', 512, 275, label='Not created', dashed=True)
        + job('in-flight', 333, 406, 1, tone='green')
        + config_panel('pool-config', 1070, 275, 520,
                       [('Core threads', (.3, 4), 'slider'), ('Max threads', (.75, 12), 'slider'),
                        ('Allow core timeout', True, 'toggle'), ('Reject policy', 'AbortPolicy', 'pill')],
                       title='Pool settings', tone='violet')
        + queue_lane('bounded', 270, 597, cells=8, label='Bounded queue')
        + ''.join(job(f'waiting-{n}', 289 + n*86, 616, n+2) for n in range(4))
        + burst('impact', 1000, 609)
        + job('rejection', 1105, 616, 9, tone='red')
        + badge('reject-state', 1184, 624, 'error', 'Rejected')
        + queue_lane('unbounded', 270, 785, cells=12, label='Unbounded queue', tone='violet', unbounded=True)
        + ''.join(job(f'backlog-{n}', 289 + n*86, 804, n+2, tone='violet') for n in range(6))
    )
    return f'''<!doctype html>
<html lang="en">
<meta charset="utf-8">
<title>Lesson illustration preview</title>
{fonts}
<style>{base_css}</style>
<style>{theme}</style>
<style>
.r {{ opacity:1 !important; visibility:visible !important; }}
.preview-page {{ position:absolute; inset:0; }}
#states {{ display:none; }}
#states:target {{ display:block; }}
#root:has(#states:target) #hardware {{ display:none; }}
.preview-nav {{ position:absolute; top:46px; left:64px; display:flex; gap:24px; z-index:1; }}
.preview-nav a {{ color:#c6cdf5; font:600 18px var(--font); text-underline-offset:4px; }}
</style>
<div id="root">
  <nav class="preview-nav" aria-label="Preview pages"><a href="#hardware">01 · Hardware</a><a href="#states">02 · Pool states</a></nav>
  <section id="hardware" class="preview-page" aria-label="Hardware and clients">{hardware}</section>
  <section id="states" class="preview-page" aria-label="Thread pool states">{states}</section>
</div>
</html>
'''


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('output', nargs='?', type=Path, default=OUTPUT)
    output = parser.parse_args().output
    output.write_text(preview(), encoding='utf-8')
    print(output)
