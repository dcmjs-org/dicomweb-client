/**
 * Rendered instances as PDF. The request goes to a blob URL that holds the
 * PDF, so these tests need no DICOMweb server.
 */
describe('Rendered instance as PDF', function() {
  const pdf = '%PDF-1.4\n%%EOF';
  const instanceOptions = {
    studyInstanceUID: '1.2.3',
    seriesInstanceUID: '1.2.3.4',
    sopInstanceUID: '1.2.3.4.5',
    mediaTypes: [{ mediaType: 'application/pdf' }],
  };
  let pdfUrl;

  /** Sends the request to the blob URL instead of the DICOMweb server */
  class PdfXMLHttpRequest extends XMLHttpRequest {
    open(method) {
      super.open(method, pdfUrl, true);
    }
  }

  beforeEach(function() {
    pdfUrl = URL.createObjectURL(new Blob([pdf], { type: 'application/pdf' }));
  });

  afterEach(function() {
    URL.revokeObjectURL(pdfUrl);
  });

  it('returns the bytes of the PDF', async function() {
    const dwc = new DICOMwebClient.api.DICOMwebClient({
      url: 'http://localhost:8008/dcm4chee-arc/aets/DCM4CHEE/rs',
    });

    const response = await dwc.retrieveInstanceRendered({
      ...instanceOptions,
      request: { instance: new PdfXMLHttpRequest() },
    });

    expect(response.length).toBe(1);
    expect(response[0] instanceof ArrayBuffer).toBe(true);
    expect(new TextDecoder().decode(response[0])).toBe(pdf);
    expect(response[0].contentType).toBe('application/pdf');
  });

  it('still rejects other application media types', function() {
    const dwc = new DICOMwebClient.api.DICOMwebClient({
      url: 'http://localhost:8008/dcm4chee-arc/aets/DCM4CHEE/rs',
    });

    expect(() =>
      dwc.retrieveInstanceRendered({
        ...instanceOptions,
        mediaTypes: [
          { mediaType: 'application/pdf' },
          { mediaType: 'application/dicom' },
        ],
      }),
    ).toThrowError(/is not supported for retrieval of rendered instance/);
  });
});
