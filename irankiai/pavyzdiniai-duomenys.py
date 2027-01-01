"""Create deterministic, entirely invented aggregates. No external inputs."""
import datetime as dt
import json
import random
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
START = dt.date(2026, 9, 1)
END = dt.date(2026, 12, 4)
ANCHOR = dt.date(2026, 11, 27)
SOURCES = {
    'meta_ads': ('Meta Ads', 'ads', 6, 5),
    'google_ads': ('Google Ads', 'ads', 4, 3),
    'instagram': ('Instagram', 'organic', 1, 2),
    'facebook': ('Facebook', 'organic', 1, 1),
    'linkedin': ('LinkedIn', 'organic', 3, 2),
    'youtube': ('YouTube', 'organic', 1, 0),
    'tiktok': ('TikTok', 'organic', 0, 1),
    'newsletter': ('Naujienlaiškis', 'newsletter', 2, 1),
    'google_organic': ('Google paieška', 'search', 2, 2),
    'referral': ('Rekomendacijos', 'networking', 1, 2),
    'event': ('Renginiai', 'networking', 1, 0),
    'direct': ('Tiesiogiai', 'direct', 2, 1),
}
BUSINESS = ('enquiries', 'qualified', 'conversations', 'agreements',
            'workshopEnquiries', 'assistantEnquiries', 'workshops', 'installs', 'trained')
days = {}
cursor = START
while cursor <= END:
    days[cursor.isoformat()] = {'date': cursor.isoformat(), 'sources': {}}
    for sid in SOURCES:
        days[cursor.isoformat()]['sources'][sid] = {key: 0 for key in BUSINESS}
    cursor += dt.timedelta(days=1)

for week in range(-13, 2):
    first = ANCHOR + dt.timedelta(days=week * 7)
    rng = random.Random(5700 + week)
    events = []
    for index, (sid, (_, _, current, previous)) in enumerate(SOURCES.items()):
        count = current if week == 0 else previous if week == -1 else max(0, current + (week + index) % 3 - 1)
        for i in range(count):
            # Business-day weighting within a Friday to Thursday week.
            offset = [0, 3, 4, 5, 6, 4, 3][(i + index + week) % 7]
            events.append((first + dt.timedelta(days=offset), sid))
    rng.shuffle(events)
    size = len(events)
    agreed = 7 if week == 0 else 5 if week == -1 else round(size * .25)
    conversations = 12 if week == 0 else round(size * .5)
    qualified = 17 if week == 0 else round(size * .7)
    for i, (day, sid) in enumerate(events):
        if day.isoformat() not in days:
            continue
        row = days[day.isoformat()]['sources'][sid]
        assistant = (i in (5, 6) if i < agreed else (i - agreed) % 4 == 0)
        row['enquiries'] += 1
        row['assistantEnquiries' if assistant else 'workshopEnquiries'] += 1
        row['qualified'] += int(i < qualified)
        row['conversations'] += int(i < conversations)
        row['agreements'] += int(i < agreed)
        if i < agreed:
            row['installs' if assistant else 'workshops'] += 1
    # Training delivery is a separate period activity, not an enquiry cohort stage.
    for i in range(3 if week % 3 == 0 else 2):
        date = (first + dt.timedelta(days=3 + i)).isoformat()
        if date in days:
            days[date]['sources'][list(SOURCES)[(i + week) % len(SOURCES)]]['trained'] += 1

for record in days.values():
    day = dt.date.fromisoformat(record['date'])
    ordinal = day.toordinal()
    for i, (sid, row) in enumerate(record['sources'].items()):
        factor = .48 if day.weekday() > 4 else 1
        row['impressions'] = round((230 + i * 19 + (ordinal * (i + 2)) % 147) * factor)
        row['clicks'] = round(row['impressions'] * (.027 + i * .002))
        row['views'] = round(row['impressions'] * (.55 + i * .015))
        row['interactions'] = round(row['views'] * .055)
        row['newFollowers'] = int((ordinal + i) % 3 == 0) + int(day.weekday() == 1)
        row['profileVisits'] = round(row['views'] * .08)
        row['landingViews'] = round(row['clicks'] * .83)
        row['spendCents'] = round((1190 + ordinal % 233 + i * 230) * factor) if sid in ('meta_ads', 'google_ads') else 0
        row['connections'] = (ordinal + i) % 4 if sid in ('referral', 'event') else 0
        row['positionSum'] = 7 + (ordinal % 12) / 10
        row['positionCount'] = 1
    # A weekly send, not a fictional daily mailing.
    email = record['sources']['newsletter']
    sent = day.weekday() == 1
    email.update(sends=int(sent), delivered=438 if sent else 0,
                 uniqueClicks=29 + ordinal % 7 if sent else 0,
                 opens=215 if sent else 0, replies=3 if sent else 0,
                 unsubscribes=1 if sent else 0, bounces=2 if sent else 0)
    # GA4 is an observation surface over the same enquiries, never an extra source.
    enquiries = sum(r['enquiries'] for r in record['sources'].values())
    sessions = round((143 + ordinal % 57) * (.5 if day.weekday() > 4 else 1))
    record['website'] = dict(sessions=sessions, engagedSessions=round(sessions * .68),
                             enquiries=enquiries, formStarts=enquiries + ordinal % 4)

payload = dict(asOf=END.isoformat(), selectableFrom='2026-10-01',
               dataFrom=START.isoformat(), defaultFrom='2026-11-27', defaultTo='2026-12-03',
               sources=[dict(id=k, label=v[0], group=v[1]) for k, v in SOURCES.items()],
               days=list(days.values()))
# Plain numbers never go into docs/ (the public folder). They are written to duomenys/ (ignored by git)
# and then encrypted into docs/data.enc.js with: node irankiai/uzsifruoti.mjs duomenys/data.json
out = ROOT / 'duomenys' / 'data.json'
out.parent.mkdir(exist_ok=True)
out.write_text(json.dumps(payload, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')
print(f'Created {len(days)} synthetic daily aggregates in {out.relative_to(ROOT)}.')
