import { CodedError } from '../internal/coded-error.js';

/** Thrown when a vector argument is invalid. */
export class VectorError extends CodedError {
	public static readonly Code = Object.freeze({ VECTOR_ERROR: 'VECTOR_ERROR' });

	constructor(message: string, options?: { cause?: Error }) {
		super(message, { code: VectorError.Code.VECTOR_ERROR, cause: options?.cause });
	}
}
