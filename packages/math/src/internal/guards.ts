export interface INumberConstraints {
	integer?: boolean;
	finite?: boolean;
	gt?: number;
	gte?: number;
	lt?: number;
}

/** Throws an `Error` with `message` unless `value` is a number that meets the constraints. */
export function AssertNumber(value: unknown, constraints: INumberConstraints, message: string): asserts value is number {
	const { integer, finite, gt, gte, lt } = constraints;
	if (
		typeof value !== 'number' ||
		(integer === true && !Number.isInteger(value)) ||
		(finite === true && !Number.isFinite(value)) ||
		(gt !== undefined && !(value > gt)) ||
		(gte !== undefined && !(value >= gte)) ||
		(lt !== undefined && !(value < lt))
	) {
		throw new Error(message);
	}
}

/** Turns an assertion function into a boolean type guard. */
export function MakeValidate<T>(assert: (value: unknown) => void): (value: unknown) => value is T {
	return (value: unknown): value is T => {
		try {
			assert(value);
			return true;
		} catch {
			return false;
		}
	};
}
