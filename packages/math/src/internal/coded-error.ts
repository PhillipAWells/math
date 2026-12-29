/** Metadata carried by the errors of this library. */
export interface IErrorMetadata {
	code?: string;
	cause?: Error;
}

/** Base class of the errors of this library. */
export class CodedError extends Error {
	/** The error code and cause passed to the constructor. */
	public readonly Metadata: IErrorMetadata;

	constructor(message: string, metadata: IErrorMetadata) {
		super(message, { cause: metadata.cause });
		this.name = new.target.name;
		this.Metadata = metadata;
	}

	/** Machine-readable error code. */
	public get Code(): string | undefined {
		return this.Metadata.code;
	}

	/** The error that caused this one, if any. */
	public get Cause(): Error | undefined {
		return this.Metadata.cause;
	}
}
