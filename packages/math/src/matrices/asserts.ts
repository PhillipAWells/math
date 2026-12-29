import { CodedError, type IErrorMetadata } from '../internal/coded-error.js';
import { MakeValidate } from '../internal/guards.js';
import type { TMatrix, TMatrix1, TMatrix2, TMatrix3, TMatrix4, TMatrixSquare } from './types.js';

export type TMatrixErrorMetadata = IErrorMetadata;

/** Thrown when a matrix is invalid or an operation on it is not possible. */
export class MatrixError extends CodedError {
	public static readonly Code = Object.freeze({
		MATRIX_ERROR: 'MATRIX_ERROR',
		SINGULAR_MATRIX: 'SINGULAR_MATRIX',
	});

	constructor(message: string, options?: { code?: string; cause?: Error }) {
		super(message, { code: options?.code ?? MatrixError.Code.MATRIX_ERROR, cause: options?.cause });
	}
}

function assertRow(row: unknown, label: string): asserts row is unknown[] {
	if (!Array.isArray(row)) {
		throw new MatrixError(`Invalid ${label}: Expected array, got ${typeof row}`);
	}
}

function assertElements(row: unknown[], label: string): void {
	// An indexed loop, so that the holes of a sparse array are rejected.
	for (let j = 0; j < row.length; j++) {
		const element = row[j];
		if (typeof element !== 'number') {
			throw new MatrixError(`Invalid ${label}: Expected number, got ${typeof element}`);
		}
		if (!Number.isFinite(element)) {
			throw new MatrixError(`Invalid ${label}: Expected finite number, got ${element}`);
		}
	}
}

/** Checks a non-empty rectangular matrix, without checking the elements. */
export function AssertMatrixShape(matrix: unknown, label = 'matrix'): asserts matrix is unknown[][] {
	assertRow(matrix, label);
	const empty = `Invalid ${label}: Matrix must have at least one row and one column`;
	if (matrix.length === 0) throw new MatrixError(empty);
	const first = matrix[0];
	assertRow(first, label);
	if (first.length === 0) throw new MatrixError(empty);
	for (let i = 0; i < matrix.length; i++) {
		const row = matrix[i];
		assertRow(row, label);
		if (row.length !== first.length) {
			throw new MatrixError(`Invalid ${label}: All matrix rows must have the same length`);
		}
	}
}

function assertSized(matrix: unknown, size: number): void {
	const label = `${size}x${size} matrix`;
	assertRow(matrix, label);
	const wrongSize = `Invalid ${label}: Matrix must be exactly ${size}×${size}`;
	if (matrix.length !== size) throw new MatrixError(wrongSize);
	for (let i = 0; i < size; i++) {
		const row = matrix[i];
		assertRow(row, label);
		if (row.length !== size) throw new MatrixError(wrongSize);
		assertElements(row, label);
	}
}

/** Asserts a non-empty, rectangular matrix of finite numbers. */
export function AssertMatrix(matrix: unknown): asserts matrix is TMatrix {
	AssertMatrixShape(matrix);
	for (const row of matrix) assertElements(row, 'matrix');
}

export function AssertMatrix1(matrix: unknown): asserts matrix is TMatrix1 {
	assertSized(matrix, 1);
}

export function AssertMatrix2(matrix: unknown): asserts matrix is TMatrix2 {
	assertSized(matrix, 2);
}

export function AssertMatrix3(matrix: unknown): asserts matrix is TMatrix3 {
	assertSized(matrix, 3);
}

export function AssertMatrix4(matrix: unknown): asserts matrix is TMatrix4 {
	assertSized(matrix, 4);
}

export function AssertMatrixSquare(matrix: unknown): asserts matrix is TMatrixSquare {
	const label = 'square matrix';
	assertRow(matrix, label);
	const notSquare = `Invalid ${label}: Matrix must be square (m×m)`;
	if (matrix.length === 0) throw new MatrixError(notSquare);
	for (let i = 0; i < matrix.length; i++) {
		const row = matrix[i];
		assertRow(row, label);
		if (row.length !== matrix.length) throw new MatrixError(notSquare);
		assertElements(row, label);
	}
}

/** Asserts one or more matrices that all have the same dimensions. */
export function AssertMatricesCompatible(...matrices: unknown[]): void {
	if (matrices.length === 0) throw new MatrixError('At least one matrix must be provided');
	for (const matrix of matrices) AssertMatrix(matrix);
	const [first, ...rest] = matrices as TMatrix[];
	rest.forEach((matrix, index) => {
		if (matrix.length !== first.length || matrix[0].length !== first[0].length) {
			throw new MatrixError(
				`All matrices must have the same dimensions. Expected [${first.length}, ${first[0].length}], but got [${matrix.length}, ${matrix[0].length}] at index ${index + 1}`,
			);
		}
	});
}

export const ValidateMatrix = MakeValidate<TMatrix>(AssertMatrix);
export const ValidateMatrix1 = MakeValidate<TMatrix1>(AssertMatrix1);
export const ValidateMatrix2 = MakeValidate<TMatrix2>(AssertMatrix2);
export const ValidateMatrix3 = MakeValidate<TMatrix3>(AssertMatrix3);
export const ValidateMatrix4 = MakeValidate<TMatrix4>(AssertMatrix4);
export const ValidateMatrixSquare = MakeValidate<TMatrixSquare>(AssertMatrixSquare);
