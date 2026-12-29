import { expect } from 'vitest';

import { MatrixMultiply, MatrixTranspose } from '../src/index.js';

/** Deterministic pseudo-random numbers in [-5, 5). */
export function Random(seed: number): () => number {
	let state = seed;
	return () => {
		state = (state * 48271) % 2147483647;
		return (state / 2147483647) * 10 - 5;
	};
}

export function RandomMatrix(next: () => number, rows: number, cols: number): number[][] {
	return Array.from({ length: rows }, () => Array.from({ length: cols }, next));
}

export function ExpectClose(actual: number[][] | number[], expected: number[][] | number[], tolerance = 1e-9): void {
	const flatActual = actual.flat();
	const flatExpected = expected.flat();
	expect(actual.length).toBe(expected.length);
	expect(flatActual.length).toBe(flatExpected.length);
	flatActual.forEach((value, i) => expect(Math.abs(value - flatExpected[i])).toBeLessThanOrEqual(tolerance));
}

export function ExpectOrthonormalColumns(matrix: number[][]): void {
	const gram = MatrixMultiply(MatrixTranspose(matrix), matrix);
	ExpectClose(
		gram,
		gram.map((row, i) => row.map((_, j) => (i === j ? 1 : 0))),
	);
}
