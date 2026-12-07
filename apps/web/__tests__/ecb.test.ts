import { parseEcbRates } from '../lib/ecb';

const sample = `<?xml version="1.0" encoding="UTF-8"?>
<gesmes:Envelope xmlns:gesmes="http://www.gesmes.org/xml/2002-08-01">
  <Cube>
    <Cube time='2026-12-05'>
      <Cube currency='USD' rate='1.0512'/>
      <Cube currency='JPY' rate='158.27'/>
      <Cube currency='TRY' rate='36.4210'/>
    </Cube>
  </Cube>
</gesmes:Envelope>`;

describe('ECB rates (Phase 3 spec §5.6)', () => {
  it('reads the day and the rates against the euro', () => {
    expect(parseEcbRates(sample)).toEqual({
      date: '2026-12-05',
      perEuro: { USD: 1.0512, JPY: 158.27, TRY: 36.421 },
    });
  });

  it('gives nothing for a file without a date or rates', () => {
    expect(parseEcbRates('<html>error</html>')).toBeUndefined();
    expect(parseEcbRates("<Cube time='2026-12-05'></Cube>")).toBeUndefined();
  });
});
