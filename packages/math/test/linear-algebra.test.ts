import { describe, expect, it } from 'vitest';

import {
	MatrixAdjoint,
	MatrixCofactor,
	MatrixCofactorElement,
	MatrixConditionNumber,
	MatrixDeterminant,
	MatrixError,
	MatrixGramSchmidt,
	MatrixIdentity,
	MatrixInverse,
	MatrixIsInvertible,
	MatrixKronecker,
	MatrixLeastSquares,
	MatrixMinor,
	MatrixMultiply,
	MatrixNullSpace,
	MatrixPower,
	MatrixPseudoInverse,
	MatrixTranspose,
} from '../src/index.js';
import { ExpectClose, ExpectOrthonormalColumns, Random, RandomMatrix } from './helpers.js';

const cycle = [
	[0, 1, 0, 0],
	[0, 0, 1, 0],
	[1, 0, 0, 0],
	[0, 0, 0, 1],
];
const singular = [
	[1, 2, 3],
	[4, 5, 6],
	[7, 8, 9],
];

describe('determinant and cofactors', () => {
	it('knows values for each size', () => {
		expect(MatrixDeterminant([[7]])).toBe(7);
		expect(
			MatrixDeterminant([
				[1, 2],
				[3, 4],
			]),
		).toBe(-2);
		expect(
			MatrixDeterminant([
				[2, 0, 1],
				[1, 3, 2],
				[1, 1, 1],
			]),
		).toBe(0);
		expect(MatrixDeterminant(MatrixIdentity(5))).toBe(1);
		expect(
			MatrixDeterminant([
				[1, 2, 3, 4],
				[2, 4, 6, 8],
				[0, 1, 0, 1],
				[1, 0, 1, 0],
			]),
		).toBe(0);
	});

	it('gets the sign of a permutation cycle right', () => {
		expect(MatrixDeterminant(cycle)).toBe(1);
	});

	it('is multiplicative', () => {
		const next = Random(3);
		const x = RandomMatrix(next, 5, 5);
		const y = RandomMatrix(next, 5, 5);
		const product = MatrixDeterminant(x) * MatrixDeterminant(y);
		expect(Math.abs(MatrixDeterminant(MatrixMultiply(x, y)) / product - 1)).toBeLessThan(1e-9);
	});

	it('computes minors, cofactors and the adjugate', () => {
		const a = [
			[1, 2],
			[3, 4],
		];
		expect(MatrixMinor(a, 1, 0)).toBe(3);
		expect(MatrixCofactorElement(a, 1, 0)).toBe(-3);
		expect(MatrixCofactor(a)).toEqual([
			[4, -3],
			[-2, 1],
		]);
		expect(MatrixAdjoint(a)).toEqual([
			[4, -2],
			[-3, 1],
		]);
		expect(MatrixCofactor([[5]])).toEqual([[1]]);
		expect(MatrixAdjoint([[5]])).toEqual([[1]]);
		expect(() => MatrixMinor([[1]], 0, 0)).toThrow('2x2');
		expect(() => MatrixMinor(a, 2, 0)).toThrow('Column');
		expect(() => MatrixMinor(a, 0, 0.5)).toThrow('Row');
	});
});

describe('inverse and power', () => {
	it.each([1, 2, 3, 4, 6, 10])('inverts a %i×%i matrix', (n) => {
		const x = RandomMatrix(Random(n + 10), n, n);
		ExpectClose(MatrixMultiply(x, MatrixInverse(x)), MatrixIdentity(n));
		ExpectClose(MatrixMultiply(MatrixInverse(x), x), MatrixIdentity(n));
	});

	it('inverts known matrices', () => {
		expect(MatrixInverse([[4]])).toEqual([[0.25]]);
		ExpectClose(MatrixInverse(cycle), MatrixTranspose(cycle));
	});

	it('rejects singular matrices with a code', () => {
		for (const matrix of [singular, MatrixIdentity(4).map(() => [1, 1, 1, 1])]) {
			expect(() => MatrixInverse(matrix)).toThrow(expect.objectContaining({ Code: MatrixError.Code.SINGULAR_MATRIX }));
		}
		expect(() => MatrixInverse([[1, 2]])).toThrow(MatrixError);
	});

	it('raises to integer powers', () => {
		const a = [
			[1, 1],
			[1, 0],
		];
		expect(MatrixPower(a, 0)).toEqual(MatrixIdentity(2));
		expect(MatrixPower(a, 1)).toEqual(a);
		expect(MatrixPower(a, 10)).toEqual([
			[89, 55],
			[55, 34],
		]);
		ExpectClose(MatrixMultiply(MatrixPower(a, -3), MatrixPower(a, 3)), MatrixIdentity(2));
		expect(MatrixPower([[2]], -2)).toEqual([[0.25]]);
		expect(() => MatrixPower(a, 1.5)).toThrow('Exponent');
	});
});

describe('Gram-Schmidt', () => {
	it('orthonormalizes columns', () => {
		ExpectOrthonormalColumns(MatrixGramSchmidt(RandomMatrix(Random(4), 5, 3)));
		ExpectClose(MatrixGramSchmidt(MatrixIdentity(3)), MatrixIdentity(3));
	});

	it('replaces dependent columns', () => {
		ExpectOrthonormalColumns(MatrixGramSchmidt(singular));
		ExpectOrthonormalColumns(
			MatrixGramSchmidt([
				[0, 0],
				[0, 0],
			]),
		);
	});

	it('rejects more columns than rows and invalid input', () => {
		expect(() => MatrixGramSchmidt([[1, 2]])).toThrow(MatrixError);
		expect(() => MatrixGramSchmidt([])).toThrow(MatrixError);
	});
});

describe('pseudoinverse and friends', () => {
	it.each([
		[4, 2],
		[2, 4],
		[1, 3],
		[3, 1],
		[3, 3],
	])('satisfies the Penrose conditions for %i×%i', (m, n) => {
		const x = RandomMatrix(Random(m * 10 + n), m, n);
		const p = MatrixPseudoInverse(x);
		ExpectClose(MatrixMultiply(MatrixMultiply(x, p), x), x);
		ExpectClose(MatrixMultiply(MatrixMultiply(p, x), p), p);
		ExpectClose(MatrixMultiply(x, p), MatrixTranspose(MatrixMultiply(x, p)));
		ExpectClose(MatrixMultiply(p, x), MatrixTranspose(MatrixMultiply(p, x)));
	});

	it('handles rank deficiency', () => {
		const p = MatrixPseudoInverse(singular);
		ExpectClose(MatrixMultiply(MatrixMultiply(singular, p), singular), singular);
		ExpectClose(MatrixPseudoInverse([[0, 0]]), [[0], [0]]);
	});

	it.each([
		[[[1, 2, 3]], 2],
		[singular, 1],
		[
			[
				[1, 0, 0],
				[0, 1, 0],
			],
			1,
		],
		[[[0, 0]], 2],
	])('finds the null space of %j', (matrix, dimension) => {
		const basis = MatrixNullSpace(matrix);
		expect(basis[0].length).toBe(dimension);
		ExpectOrthonormalColumns(basis);
		MatrixMultiply(matrix, basis)
			.flat()
			.forEach((value) => expect(Math.abs(value)).toBeLessThan(1e-9));
	});

	it('returns an empty null space at full column rank', () => {
		expect(MatrixNullSpace(MatrixIdentity(3))).toEqual([]);
		expect(MatrixNullSpace([[1], [2]])).toEqual([]);
	});

	it('computes condition numbers and invertibility', () => {
		expect(MatrixConditionNumber(MatrixIdentity(3))).toBeCloseTo(1);
		expect(
			MatrixConditionNumber([
				[10, 0],
				[0, 1],
			]),
		).toBeCloseTo(10);
		expect(MatrixConditionNumber(singular)).toBe(Infinity);
		expect(MatrixIsInvertible(MatrixIdentity(3))).toBe(true);
		expect(MatrixIsInvertible(singular)).toBe(false);
		expect(MatrixIsInvertible([[1, 2]])).toBe(false);
		expect(MatrixIsInvertible(MatrixIdentity(2), 2)).toBe(false);
	});

	it('solves least-squares problems', () => {
		ExpectClose(
			MatrixLeastSquares(
				[
					[1, 0],
					[1, 1],
					[1, 2],
				],
				[1, 3, 5],
			),
			[1, 2],
		);
		ExpectClose(MatrixLeastSquares([[1, 1]], [2]), [1, 1]);
		expect(() => MatrixLeastSquares([[1]], [1, 2])).toThrow('Dimension');
		expect(() => MatrixLeastSquares([[1]], 1 as never)).toThrow('array');
		expect(() => MatrixLeastSquares([[1]], [NaN])).toThrow(MatrixError);
	});

	it('computes the Kronecker product', () => {
		expect(
			MatrixKronecker(
				[[1, 2]],
				[
					[1, 0],
					[0, 1],
				],
			),
		).toEqual([
			[1, 0, 2, 0],
			[0, 1, 0, 2],
		]);
	});
});
