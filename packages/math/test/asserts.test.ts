import { describe, expect, it } from 'vitest';

import {
	AssertMatricesCompatible,
	MatrixError,
	MatrixIdentity,
	ValidateMatrix,
	ValidateMatrix1,
	ValidateMatrix2,
	ValidateMatrix3,
	ValidateMatrix4,
	ValidateMatrixSquare,
	VectorError,
	MatrixMultiply,
} from '../src/index.js';

describe('matrix guards', () => {
	// eslint-disable-next-line no-sparse-arrays
	const invalid = [null, 1, [], [[]], [1], [[1], 1], [[1, 2], [1]], [['1']], [[NaN]], [[Infinity]], [[1, , 3]]];

	it('rejects invalid input', () => {
		for (const value of invalid) {
			expect(ValidateMatrix(value)).toBe(false);
			expect(ValidateMatrixSquare(value)).toBe(false);
		}
	});

	it('checks the exact size', () => {
		[ValidateMatrix1, ValidateMatrix2, ValidateMatrix3, ValidateMatrix4].forEach((validate, i) => {
			const size = i + 1;
			expect(validate(MatrixIdentity(size))).toBe(true);
			expect(validate(MatrixIdentity(size + 1))).toBe(false);
			expect(validate(1)).toBe(false);
			expect(validate(new Array(size).fill(1))).toBe(false);
			expect(validate(Array.from({ length: size }, () => []))).toBe(false);
			expect(validate(Array.from({ length: size }, () => new Array(size).fill('a')))).toBe(false);
			expect(validate(Array.from({ length: size }, () => new Array(size).fill(NaN)))).toBe(false);
		});
	});

	it('requires equal dimensions', () => {
		expect(() => AssertMatricesCompatible([[1]], [[2]])).not.toThrow();
		expect(() => AssertMatricesCompatible()).toThrow('At least one');
		expect(() => AssertMatricesCompatible([[1]], [[1, 2]])).toThrow('at index 1');
	});

	it('throws coded errors', () => {
		const cause = new Error('root');
		const error = new MatrixError('failed', { cause });
		expect(error).toMatchObject({ name: 'MatrixError', Code: 'MATRIX_ERROR', Cause: cause, cause });
		expect(error.Metadata.code).toBe(MatrixError.Code.MATRIX_ERROR);
		expect(() => MatrixMultiply([[1]], ['a'] as never)).toThrow(VectorError);
		expect(() => MatrixMultiply([[1]], null as never)).toThrow(VectorError);
		expect(new VectorError('bad')).toMatchObject({ name: 'VectorError', Code: 'VECTOR_ERROR' });
	});
});
