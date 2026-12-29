import { VectorError } from './errors.js';
import type { TVector, TVector2, TVector3 } from './types.js';

/** Asserts an array of numbers without `NaN`, of the given size if one is given. */
export function AssertVector(vector: unknown, size?: number): asserts vector is TVector {
	const label = size === undefined ? 'vector' : `${size}D vector`;
	if (!Array.isArray(vector)) {
		throw new VectorError(`Invalid ${label}: Expected array, received ${typeof vector}`);
	}
	if (size !== undefined && vector.length !== size) {
		throw new VectorError(`Invalid ${label}: Expected ${size} numbers, received ${vector.length}`);
	}
	for (const element of vector) {
		if (typeof element !== 'number' || Number.isNaN(element)) {
			throw new VectorError(`Invalid ${label}: Expected number, received ${Number.isNaN(element) ? 'nan' : typeof element}`);
		}
	}
}

export function AssertVector2(vector: unknown): asserts vector is TVector2 {
	AssertVector(vector, 2);
}

export function AssertVector3(vector: unknown): asserts vector is TVector3 {
	AssertVector(vector, 3);
}

export function Dot(a: readonly number[], b: readonly number[]): number {
	let sum = 0;
	for (let i = 0; i < a.length; i++) sum += a[i] * b[i];
	return sum;
}

export function Vector3Cross(a: TVector3, b: TVector3): TVector3 {
	return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
}

export function VectorNormalize(a: TVector): TVector {
	const magnitude = Math.sqrt(Dot(a, a));
	if (magnitude === 0) throw new VectorError(`Cannot Normalize a Zero Vector: [${a.join(', ')}]`);
	if (magnitude === Infinity) throw new VectorError(`Cannot Normalize a Vector with Infinite Magnitude: [${a.join(', ')}]`);
	return a.map((value) => value / magnitude);
}
