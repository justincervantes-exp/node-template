// Minimal type declaration for `datadog-winston` (ships no types).
// Covers the option surface used by src/common/logger.ts.
declare module "datadog-winston" {
  import TransportStream from "winston-transport";

  interface DatadogWinstonOptions {
    apiKey: string;
    service?: string;
    ddsource?: string;
    ddtags?: string;
    hostname?: string;
    intakeRegion?: string;
    [key: string]: unknown;
  }

  class DatadogWinston extends TransportStream {
    constructor(options: DatadogWinstonOptions);
  }

  export default DatadogWinston;
}
