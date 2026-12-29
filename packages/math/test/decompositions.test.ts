import { describe, expect, it } from 'vitest';

import {
	MatrixCholesky,
	MatrixEigen,
	MatrixError,
	MatrixIdentity,
	MatrixInverse,
	MatrixLU,
	MatrixMultiply,
	MatrixQR,
	MatrixSolve,
	MatrixSVD,
	MatrixTranspose,
} from '../src/index.js';
import { ExpectClose, ExpectOrthonormalColumns, Random, RandomMatrix } from './helpers.js';

function expectEigen(matrix: number[][], expected?: number[], tolerance = 1e-8): void {
	const { eigenvalues, eigenvectors } = MatrixEigen(matrix);
	if (expected) ExpectClose(eigenvalues, expected, tolerance);
	eigenvalues.forEach((value, i) => {
		const vector = eigenvectors.map((row) => row[i]);
		expect(Math.hypot(...vector)).toBeCloseTo(1);
		ExpectClose(
			MatrixMultiply(matrix, vector),
			vector.map((component) => component * value),
			tolerance,
		);
	});
}

describe('Cholesky', () => {
	it('factors a positive definite matrix', () => {
		const x = RandomMatrix(Random(5), 4, 4);
		const spd = MatrixMultiply(x, MatrixTranspose(x)).map((row, i) => row.map((value, j) => value + (i === j ? 1 : 0)));
		const L = MatrixCholesky(spd);
		ExpectClose(MatrixMultiply(L, MatrixTranspose(L)), spd);
		L.forEach((row, i) => row.forEach((value, j) => j > i && expect(value).toBe(0)));
	});

	it('rejects other matrices', () => {
		expect(() =>
			MatrixCholesky([
				[1, 2],
				[2, 1],
			]),
		).toThrow('positive definite');
		expect(() =>
			MatrixCholesky([
				[1e-30, 0],
				[0, 1],
			]),
		).toThrow('Zero diagonal');
		expect(() => MatrixCholesky([[1, 2]])).toThrow(MatrixError);
	});
});

describe('LU', () => {
	it.each([2, 3, 5, 8])('gives P·A = L·U for size %i', (n) => {
		const x = RandomMatrix(Random(n + 20), n, n);
		const { L, U, P } = MatrixLU(x);
		ExpectClose(
			MatrixMultiply(L, U),
			P.map((row) => x[row]),
		);
		L.forEach((row, i) => expect(row[i]).toBe(1));
	});

	it('pivots on the reduced column', () => {
		const a = [
			[1, 1, 0],
			[1, 1, 1],
			[0, 1, 1],
		];
		const { L, U, P } = MatrixLU(a);
		ExpectClose(
			MatrixMultiply(L, U),
			P.map((row) => a[row]),
		);
		ExpectClose(MatrixSolve(a, [2, 3, 2]), [1, 1, 1]);
	});

	it('throws a coded error for singular matrices', () => {
		expect(() =>
			MatrixLU([
				[1, 2],
				[2, 4],
			]),
		).toThrow(expect.objectContaining({ Code: MatrixError.Code.SINGULAR_MATRIX }));
	});
});

describe('solve', () => {
	it('agrees with the inverse', () => {
		const next = Random(6);
		const a = RandomMatrix(next, 5, 5);
		const b = Array.from({ length: 5 }, next);
		ExpectClose(MatrixSolve(a, b), MatrixMultiply(MatrixInverse(a), b));
	});

	it('rejects bad right-hand sides', () => {
		expect(() => MatrixSolve(MatrixIdentity(2), [1])).toThrow('length');
		expect(() => MatrixSolve(MatrixIdentity(2), [NaN, 1])).toThrow('finite');
		expect(() => MatrixSolve(MatrixIdentity(2), new Array(2))).toThrow('finite');
	});
});

describe('QR', () => {
	it.each([
		[3, 3],
		[5, 2],
	])('factors %i×%i', (m, n) => {
		const x = RandomMatrix(Random(m + n), m, n);
		const { Q, R } = MatrixQR(x);
		ExpectClose(MatrixMultiply(Q, R), x);
		ExpectOrthonormalColumns(Q);
		R.forEach((row, i) => row.forEach((value, j) => j < i && expect(value).toBe(0)));
	});

	it('rejects dependent columns and wide matrices', () => {
		expect(() =>
			MatrixQR([
				[1, 1],
				[1, 1],
			]),
		).toThrow('linearly dependent');
		expect(() => MatrixQR([[1, 2]])).toThrow(MatrixError);
	});

	it.each([
		[
			[
				[1, 1, 0],
				[1, 1, 1],
				[0, 0, 1],
			],
		],
		[
			[
				[0, 0],
				[0, 0],
			],
		],
		[
			[
				[1e8, 3e8, 1],
				[2e8, 6e8, 0],
				[3e8, 9e8, 0],
			],
		],
	])('keeps Q orthonormal with dependent columns %j', (x) => {
		const { Q, R } = MatrixQR(x, true);
		ExpectOrthonormalColumns(Q);
		ExpectClose(MatrixMultiply(Q, R), x, 1e-6);
	});
});

describe('SVD', () => {
	it.each([
		[1, 1],
		[1, 4],
		[4, 1],
		[2, 3],
		[3, 2],
		[5, 5],
		[3, 7],
	])('reconstructs %i×%i', (m, n) => {
		const x = RandomMatrix(Random(m * 7 + n), m, n);
		const { U, S, VT } = MatrixSVD(x);
		const k = Math.min(m, n);
		expect(S.length).toBe(k);
		expect([...S].sort((a, b) => b - a)).toEqual(S);
		ExpectOrthonormalColumns(U);
		ExpectOrthonormalColumns(MatrixTranspose(VT));
		ExpectClose(
			MatrixMultiply(
				U.map((row) => row.map((value, j) => value * S[j])),
				VT,
			),
			x,
		);
	});

	it('knows singular values', () => {
		ExpectClose(
			MatrixSVD([
				[3, 0],
				[0, -4],
			]).S,
			[4, 3],
		);
		expect(MatrixSVD([[-2]])).toEqual({ U: [[1]], S: [2], VT: [[-1]] });
	});

	it('gives exact zeros and orthonormal factors for rank-deficient input', () => {
		for (const x of [
			[
				[1, 2],
				[2, 4],
			],
			[
				[0, 0],
				[0, 0],
			],
			[[0], [0]],
		]) {
			const { U, S } = MatrixSVD(x);
			expect(S[S.length - 1]).toBe(0);
			ExpectOrthonormalColumns(U);
		}
	});

	it('survives extreme magnitudes', () => {
		expect(
			MatrixSVD([
				[3e200, 0],
				[0, 4e200],
			]).S[0] / 4e200,
		).toBeCloseTo(1);
	});
});

describe('eigen decomposition', () => {
	it('handles 1×1 and 2×2 matrices', () => {
		expectEigen([[5]], [5]);
		expectEigen(
			[
				[2, 1],
				[1, 2],
			],
			[3, 1],
		);
		for (const matrix of [
			[
				[1, 0],
				[0, 2],
			],
			[
				[2, 0],
				[0, 1],
			],
			[
				[1, 1],
				[0, 2],
			],
			[
				[1, 0],
				[1, 2],
			],
		]) {
			expectEigen(matrix, [2, 1]);
		}
		expectEigen(
			[
				[3, 0],
				[0, 3],
			],
			[3, 3],
		);
		expectEigen(
			[
				[1, 1],
				[0, 1],
			],
			[1, 1],
		);
		expectEigen(
			[
				[1, 1e-11],
				[1e-11, 1],
			],
			[1, 1],
		);
	});

	it('handles symmetric matrices, including indefinite ones', () => {
		expectEigen(
			[
				[0, 1, 0],
				[1, 0, 0],
				[0, 0, 0],
			],
			[1, 0, -1],
		);
		const x = RandomMatrix(Random(8), 6, 6);
		expectEigen(x.map((row, i) => row.map((value, j) => value + x[j][i])));
		expectEigen(MatrixIdentity(4), [1, 1, 1, 1]);
	});

	it('handles non-symmetric matrices with real eigenvalues', () => {
		expectEigen(
			[
				[2, 1, 0],
				[0, 3, 1],
				[0, 0, 4],
			],
			[4, 3, 2],
		);
		const next = Random(9);
		for (const spectrum of [
			[7, 3, 1, -2, -6],
			[5, 5, 2, 2, -1],
			[3, -3, 2, -2, 0],
		]) {
			const p = RandomMatrix(next, 5, 5);
			const d = spectrum.map((value, i) => spectrum.map((_, j) => (i === j ? value : 0)));
			const sorted = [...spectrum].sort((a, b) => b - a);
			expectEigen(MatrixMultiply(MatrixMultiply(p, d), MatrixInverse(p)), sorted, 1e-6);
		}
	});

	it('repeats an eigenvector of a defective matrix', () => {
		expectEigen(
			[
				[2, 1, 0],
				[0, 2, 0],
				[0, 0, 1],
			],
			[2, 2, 1],
		);
	});

	it('rejects complex eigenvalues', () => {
		for (const matrix of [
			[
				[0, -1],
				[1, 0],
			],
			[
				[0, -1, 0],
				[1, 0, 0],
				[0, 0, 1],
			],
			[
				[0, 0, 0, 1],
				[1, 0, 0, 0],
				[0, 1, 0, 0],
				[0, 0, 1, 0],
			],
		]) {
			expect(() => MatrixEigen(matrix)).toThrow('Complex');
		}
	});
});
