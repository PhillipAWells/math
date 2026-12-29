import { describe, expect, it } from 'vitest';

import {
	Matrix1Norm,
	MatrixError,
	MatrixFrobeniusNorm,
	MatrixIdentity,
	MatrixInfinityNorm,
	MatrixIsOrthogonal,
	MatrixIsPositiveDefinite,
	MatrixMaxNorm,
	MatrixNormalize,
	MatrixNuclearNorm,
	MatrixPNorm,
	MatrixSpectralNorm,
} from '../src/index.js';

const a = [
	[1, -2],
	[3, 4],
];

describe('norms', () => {
	it('knows values', () => {
		expect(MatrixFrobeniusNorm(a)).toBeCloseTo(Math.sqrt(30));
		expect(Matrix1Norm(a)).toBe(6);
		expect(MatrixInfinityNorm(a)).toBe(7);
		expect(MatrixMaxNorm(a)).toBe(4);
		expect(MatrixPNorm(a, 1)).toBe(10);
		expect(MatrixPNorm(a, 2)).toBeCloseTo(Math.sqrt(30));
		expect(MatrixPNorm(a, Infinity)).toBe(4);
		const diagonal = [
			[3, 0],
			[0, 4],
		];
		expect(MatrixSpectralNorm(diagonal)).toBeCloseTo(4);
		expect(MatrixNuclearNorm(diagonal)).toBeCloseTo(7);
	});

	it('does not overflow or underflow', () => {
		expect(MatrixFrobeniusNorm([[3e200, 4e200]]) / 5e200).toBeCloseTo(1);
		expect(MatrixFrobeniusNorm([[3e-200, 4e-200]]) / 5e-200).toBeCloseTo(1);
		expect(MatrixPNorm([[10, 10]], 1000)).toBeCloseTo(10 * 2 ** 0.001);
		expect(MatrixFrobeniusNorm([[0]])).toBe(0);
	});

	it('rejects an invalid p', () => {
		expect(() => MatrixPNorm(a, 0.5)).toThrow(MatrixError);
		expect(() => MatrixPNorm(a, NaN)).toThrow(MatrixError);
	});

	it('normalizes', () => {
		expect(MatrixFrobeniusNorm(MatrixNormalize(a))).toBeCloseTo(1);
		expect(() => MatrixNormalize([[0]])).toThrow('zero matrix');
	});
});

describe('predicates', () => {
	it('recognizes orthogonal matrices', () => {
		expect(MatrixIsOrthogonal(MatrixIdentity(3))).toBe(true);
		expect(MatrixIsOrthogonal(a)).toBe(false);
		expect(MatrixIsOrthogonal([[1, 0]])).toBe(false);
	});

	it('requires symmetry for positive definiteness', () => {
		expect(
			MatrixIsPositiveDefinite([
				[2, 1],
				[1, 2],
			]),
		).toBe(true);
		expect(
			MatrixIsPositiveDefinite([
				[1, 2],
				[2, 1],
			]),
		).toBe(false);
		expect(
			MatrixIsPositiveDefinite([
				[1, 100],
				[0, 1],
			]),
		).toBe(false);
		expect(MatrixIsPositiveDefinite([[1, 2]])).toBe(false);
	});
});
