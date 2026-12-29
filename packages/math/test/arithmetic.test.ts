import { describe, expect, it } from 'vitest';

import {
	MatrixAdd,
	MatrixCombine,
	MatrixError,
	MatrixIdentity,
	MatrixMultiply,
	MatrixPad,
	MatrixSubmatrix,
	MatrixSubtract,
	MatrixTranspose,
} from '../src/index.js';
import { ExpectClose, Random, RandomMatrix } from './helpers.js';

const a = [
	[1, 2],
	[3, 4],
];
const b = [
	[5, 6],
	[7, 8],
];

describe('arithmetic', () => {
	it('adds and subtracts', () => {
		expect(MatrixAdd(a, b)).toEqual([
			[6, 8],
			[10, 12],
		]);
		expect(MatrixSubtract(MatrixAdd(a, b), b)).toEqual(a);
		expect(() => MatrixAdd(a, [[1]])).toThrow(MatrixError);
		expect(() => MatrixSubtract(a, [[1]])).toThrow(MatrixError);
	});

	it('multiplies by scalars, vectors and matrices', () => {
		expect(MatrixMultiply(a, 2)).toEqual([
			[2, 4],
			[6, 8],
		]);
		expect(MatrixMultiply(a, [1, 1])).toEqual([3, 7]);
		expect(MatrixMultiply(a, b)).toEqual([
			[19, 22],
			[43, 50],
		]);
		expect(MatrixMultiply([[1, 2, 3]], [[1], [2], [3]])).toEqual([[14]]);
		expect(() => MatrixMultiply(a, NaN)).toThrow('Scalar');
		expect(() => MatrixMultiply(a, [1])).toThrow(MatrixError);
		expect(() => MatrixMultiply(a, [[1, 2]])).toThrow('Cannot multiply');
	});

	it('has an identity and composes', () => {
		const next = Random(1);
		const x = RandomMatrix(next, 3, 4);
		const y = RandomMatrix(next, 4, 2);
		const z = RandomMatrix(next, 2, 5);
		ExpectClose(MatrixMultiply(MatrixIdentity(3), x), x);
		ExpectClose(MatrixMultiply(x, MatrixIdentity(4)), x);
		ExpectClose(MatrixMultiply(MatrixMultiply(x, y), z), MatrixMultiply(x, MatrixMultiply(y, z)));
		ExpectClose(MatrixTranspose(MatrixMultiply(x, y)), MatrixMultiply(MatrixTranspose(y), MatrixTranspose(x)));
	});

	it.each([32, 33, 64, 67])('multiplies large %i matrices like the direct method', (n) => {
		const next = Random(n);
		const x = RandomMatrix(next, n, n);
		const y = RandomMatrix(next, n, n);
		const expected = x.map((row) => y[0].map((_, j) => row.reduce((sum, value, k) => sum + value * y[k][j], 0)));
		ExpectClose(MatrixMultiply(x, y), expected, 1e-8);
	});
});

describe('blocks', () => {
	const m = [
		[1, 2, 3],
		[4, 5, 6],
	];

	it('extracts, pads and combines', () => {
		expect(MatrixSubmatrix(m, 1, 0, 2, 2)).toEqual([
			[2, 3],
			[5, 6],
		]);
		expect(MatrixPad(m, 3, 2)).toEqual([
			[1, 2],
			[4, 5],
			[0, 0],
		]);
		expect(MatrixCombine([[1]], [[2]], [[3]], [[4]])).toEqual(a);
	});

	it('rejects regions outside the matrix', () => {
		for (const [col, row, width, height] of [
			[2, 0, 2, 1],
			[0, 1, 1, 2],
			[-1, 0, 1, 1],
			[0, 0, 1.5, 1],
		]) {
			expect(() => MatrixSubmatrix(m, col, row, width, height)).toThrow(MatrixError);
		}
	});

	it('rejects quadrants that do not fit', () => {
		expect(() => MatrixCombine([[1, 2]], [[3, 4]], [[5, 6]], [[7, 8]])).toThrow('square');
		expect(() => MatrixCombine([[1]], a, [[1]], [[1]])).toThrow(MatrixError);
	});
});
