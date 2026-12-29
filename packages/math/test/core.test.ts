import { describe, expect, it } from 'vitest';

import {
	MATRIX1_SCHEMA,
	MATRIX2_SCHEMA,
	MATRIX3_SCHEMA,
	MATRIX4_SCHEMA,
	MATRIX_SCHEMA,
	MATRIX_SQUARE_SCHEMA,
	MatrixClone,
	MatrixCreate,
	MatrixEquals,
	MatrixIdentity,
	MatrixIsDiagonal,
	MatrixIsFinite,
	MatrixIsIdentity,
	MatrixIsSymmetric,
	MatrixIsZero,
	MatrixMap,
	MatrixRank,
	MatrixSize,
	MatrixSizeSquare,
	MatrixToString,
	MatrixTrace,
	MatrixTranspose,
	MatrixError,
} from '../src/index.js';

describe('creation and shape', () => {
	it('creates zero and identity matrices', () => {
		expect(MatrixCreate()).toEqual([[0]]);
		expect(MatrixCreate(2)).toEqual([
			[0, 0],
			[0, 0],
		]);
		expect(MatrixCreate(2, 3)).toEqual([
			[0, 0, 0],
			[0, 0, 0],
		]);
		expect(MatrixCreate(0)).toEqual([]);
		expect(MatrixIdentity(0)).toEqual([]);
		expect(MatrixIdentity(2)).toEqual([
			[1, 0],
			[0, 1],
		]);
		expect(() => MatrixCreate(-1)).toThrow('Rows');
		expect(() => MatrixCreate(1, 1.5)).toThrow('Columns');
		expect(() => MatrixIdentity(Infinity)).toThrow('Size');
	});

	it('reports sizes', () => {
		expect(MatrixSize([[1, 2, 3]])).toEqual([1, 3]);
		expect(MatrixSize([])).toEqual([0, 0]);
		expect(() => MatrixSize(1 as never)).toThrow(MatrixError);
		expect(MatrixSizeSquare(MatrixIdentity(3))).toBe(3);
		expect(() => MatrixSizeSquare([[1, 2]])).toThrow(MatrixError);
	});
});

describe('predicates', () => {
	it('recognizes zero, identity, diagonal and symmetric matrices', () => {
		expect(MatrixIsZero([[1e-15, 0]])).toBe(true);
		expect(MatrixIsZero([[0.1]])).toBe(false);
		expect(MatrixIsIdentity(MatrixIdentity(4))).toBe(true);
		expect(
			MatrixIsIdentity([
				[1, 1],
				[0, 1],
			]),
		).toBe(false);
		expect(MatrixIsIdentity([[1, 0]])).toBe(false);
		expect(
			MatrixIsDiagonal([
				[3, 0],
				[0, 7],
			]),
		).toBe(true);
		expect(
			MatrixIsDiagonal([
				[1, 2],
				[0, 1],
			]),
		).toBe(false);
		expect(MatrixIsDiagonal([[1, 0]])).toBe(false);
		expect(
			MatrixIsSymmetric([
				[1, 2],
				[2, 1],
			]),
		).toBe(true);
		expect(
			MatrixIsSymmetric([
				[1, 2],
				[3, 1],
			]),
		).toBe(false);
		expect(MatrixIsSymmetric([[1, 2]])).toBe(false);
	});

	it('checks finiteness without rejecting non-finite values', () => {
		expect(MatrixIsFinite([[1, 2]])).toBe(true);
		expect(MatrixIsFinite([[1, NaN]])).toBe(false);
		expect(MatrixIsFinite([[Infinity]])).toBe(false);
		for (const bad of [1, [], [1], [[]], [[1], [1, 2]], [[1], 2], [['a']]]) expect(() => MatrixIsFinite(bad)).toThrow(MatrixError);
	});

	it('compares within a tolerance', () => {
		expect(MatrixEquals([[1, 2]], [[1.0001, 2]], 0.001)).toBe(true);
		expect(MatrixEquals([[1, 2]], [[1, 3]])).toBe(false);
		expect(MatrixEquals([[1]], [[1, 1]])).toBe(false);
		expect(() => MatrixEquals([[1]], [[1]], -1)).toThrow('Tolerance');
	});
});

describe('element operations', () => {
	const a = [
		[1, 2, 3],
		[4, 5, 6],
	];

	it('clones, maps and transposes without mutating', () => {
		const copy = MatrixClone(a);
		copy[0][0] = 9;
		expect(a[0][0]).toBe(1);
		expect(MatrixTranspose(a)).toEqual([
			[1, 4],
			[2, 5],
			[3, 6],
		]);
		expect(MatrixTranspose(MatrixTranspose(a))).toEqual(a);
		expect(MatrixMap(a, (value, row, col) => value + row + col)).toEqual([
			[1, 3, 5],
			[5, 7, 9],
		]);
	});

	it('formats and traces', () => {
		expect(MatrixToString([[1.23, 2.7]])).toBe('[ 1.23, 2.70 ]');
		expect(
			MatrixToString(
				[
					[1, 2],
					[3, 4],
				],
				0,
			),
		).toBe('[ 1, 2 ]\n[ 3, 4 ]');
		expect(() => MatrixToString(a, -1)).toThrow('Precision');
		expect(MatrixTrace(a)).toBe(6);
	});

	it('computes rank', () => {
		expect(
			MatrixRank([
				[1, 2],
				[2, 4],
			]),
		).toBe(1);
		expect(MatrixRank(MatrixIdentity(3))).toBe(3);
		expect(MatrixRank(a)).toBe(2);
		expect(MatrixRank([[0, 0]])).toBe(0);
		expect(
			MatrixRank([
				[0, 1],
				[1, 0],
				[1, 1],
			]),
		).toBe(2);
		expect(() => MatrixRank(a, -1)).toThrow('Tolerance');
	});
});

describe('schemas', () => {
	it('accepts and rejects by shape', () => {
		expect(MATRIX_SCHEMA.safeParse([[1, 2]]).success).toBe(true);
		for (const bad of [[], [[]], [[1], [1, 2]], [[NaN]], [[Infinity]]]) expect(MATRIX_SCHEMA.safeParse(bad).success).toBe(false);
		const schemas = [MATRIX1_SCHEMA, MATRIX2_SCHEMA, MATRIX3_SCHEMA, MATRIX4_SCHEMA];
		schemas.forEach((schema, i) => {
			expect(schema.safeParse(MatrixIdentity(i + 1)).success).toBe(true);
			expect(schema.safeParse(MatrixIdentity(i + 2)).success).toBe(false);
		});
		expect(MATRIX_SQUARE_SCHEMA.safeParse(MatrixIdentity(5)).success).toBe(true);
		expect(MATRIX_SQUARE_SCHEMA.safeParse([[1, 2]]).success).toBe(false);
	});
});
