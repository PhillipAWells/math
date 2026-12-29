import { Dot } from '../vectors/internal.js';

export function Norm(vector: readonly number[]): number {
	return Math.sqrt(Dot(vector, vector));
}

export function MaxAbs(matrix: readonly (readonly number[])[]): number {
	let max = 0;
	for (const row of matrix) for (const value of row) max = Math.max(max, Math.abs(value));
	return max;
}

export function Column(matrix: readonly (readonly number[])[], index: number): number[] {
	return matrix.map((row) => row[index]);
}

/** Removes from `vector` its components along the orthonormal `basis`, twice for accuracy. */
export function Orthogonalize(vector: readonly number[], basis: readonly (readonly number[])[]): number[] {
	const result = [...vector];
	for (let pass = 0; pass < 2; pass++) {
		for (const unit of basis) {
			const dot = Dot(result, unit);
			for (let i = 0; i < result.length; i++) result[i] -= dot * unit[i];
		}
	}
	return result;
}

/** A unit vector of size `size` that is orthogonal to an orthonormal `basis` of fewer than `size` vectors. */
export function OrthonormalComplement(basis: readonly (readonly number[])[], size: number): number[] {
	let best: number[] = [];
	let bestNorm = 0;
	for (let trial = 0; trial < size; trial++) {
		const unit = new Array<number>(size).fill(0);
		unit[trial] = 1;
		const candidate = Orthogonalize(unit, basis);
		const norm = Norm(candidate);
		if (norm > bestNorm) {
			best = candidate;
			bestNorm = norm;
		}
	}
	return best.map((value) => value / bestNorm);
}
