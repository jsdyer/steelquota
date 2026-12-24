"""Independent checks on the scope and units of the published data."""
from pathlib import Path
import json,unittest
class Data(unittest.TestCase):
    def test_published_values(self):
        text=(Path(__file__).resolve().parents[1]/'web/data.js').read_text()
        data=json.loads(text.split('=',1)[1].strip().removesuffix(';'))
        self.assertTrue(data)
        keys=set()
        for row in data:
            key=row['group'],row['start'],row['number']
            assert key not in keys
            keys.add(key)
            assert row['quota_kg']==row['used_kg']+row['remaining_kg']
            assert row['remaining_kg']>=0
            assert row['start']<=row['end']
            assert row['url'].startswith('https://www.eics-scei.gc.ca/')
        assert len(set(row['group']for row in data))==2
