/**
 * Headers of the parts of a multipart response. The response is served from a
 * blob URL, so these tests need no DICOMweb server.
 */
describe('Multipart part headers', function() {
  const contentType = 'multipart/related; type="application/octet-stream"';

  async function retrieve(body) {
    const client = new DICOMwebClient.api.DICOMwebClient({
      url: 'http://localhost:8008/dcm4chee-arc/aets/DCM4CHEE/rs',
    });
    const BulkDataURI = URL.createObjectURL(
      new Blob([body], { type: contentType }),
    );
    try {
      return await client.retrieveBulkData({ BulkDataURI });
    } finally {
      URL.revokeObjectURL(BulkDataURI);
    }
  }

  const parts = [
    '--boundary',
    'Content-Type: image/jpeg; transfer-syntax=1.2.840.10008.1.2.4.50',
    'Content-Location: /instances/1/frames/1',
    '',
    'first',
    '--boundary',
    'Content-Type: application/octet-stream; transfer-syntax=1.2.840.10008.1.2.1',
    'Content-Location: /instances/1/frames/2',
    '',
    'second',
    '--boundary--',
  ].join('\r\n');

  ['', '\r\n', 'This is a preamble.\r\n'].forEach(preamble => {
    it(`gives each part its own headers after ${JSON.stringify(
      preamble,
    )}`, async function() {
      const result = await retrieve(preamble + parts);

      expect(result.map(part => new TextDecoder().decode(part))).toEqual([
        'first',
        'second',
      ]);
      expect(result.map(part => part.contentType)).toEqual([
        'image/jpeg',
        'application/octet-stream',
      ]);
      expect(result.map(part => part.transferSyntaxUID)).toEqual([
        '1.2.840.10008.1.2.4.50',
        '1.2.840.10008.1.2.1',
      ]);
      expect(result.map(part => part.headers.get('content-location'))).toEqual([
        ['/instances/1/frames/1'],
        ['/instances/1/frames/2'],
      ]);
    });
  });
});
