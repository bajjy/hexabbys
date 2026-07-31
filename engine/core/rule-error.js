export class RuleError extends Error {
  constructor(code, message, corrections = []) {
    super(message);
    this.name = "RuleError";
    this.code = code;
    this.corrections = corrections;
  }
}
