import { expect, test } from 'vite-plus/test';

import { parseCountryRegionParam } from './index';

test('recognises persisted region country lists and validates typed filter inputs', () => {
   expect(parseCountryRegionParam('US,CA,MX,GT,BZ,HN,SV,NI,CR,PA,CU,JM,HT,DO,PR,TT,BS,BB,AG,DM,GD,KN,LC,VC')).toEqual({
      kind: 'region',
      region: 'NA'
   });
   expect(parseCountryRegionParam({ kind: 'countries', countries: ['AU'], ignored: true })).toEqual({ kind: 'countries', countries: ['AU'] });
});
