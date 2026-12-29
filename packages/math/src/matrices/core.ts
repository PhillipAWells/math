import { EPSILON, EPSILON_COMPARISON, EPSILON_STRUCTURAL } from '../constants.js';
import { AssertNumber } from '../internal/guards.js';
import { AssertMatrix, AssertMatrixShape, AssertMatrixSquare, MatrixError } from './asserts.js';
import type { TMatrix, TMatrix1, TMatrix2, TMatrix3, TMatrix4, TMatrixResult } from './types.js';

/** Creates a zero matrix. One argument gives a square matrix, none gives `[[0]]`. */
export function MatrixCreate(): TMatrix1;
export function MatrixCreate(size: 1): TMatrix1;
export function MatrixCreate(size: 2): TMatrix2;
export function MatrixCreate(size: 3): TMatrix3;
export function MatrixCreate(size: 4): TMatrix4;
export function MatrixCreate(size: number): TMatrix;
export function MatrixCreate(rows: number, cols: number): TMatrix;
export function MatrixCreate(rows?: number, cols?: number): TMatrix {
	if (rows === undefined) return [[0]];
	const width = cols ?? rows;
	AssertNumber(rows, { integer: true, gte: 0 }, 'Rows must be a non-negative integer');
	AssertNumber(width, { integer: true, gte: 0 }, 'Columns must be a non-negative integer');
	return Array.from({ length: rows }, () => new Array<number>(width).fill(0));
}

/** Returns `[rows, columns]`, or `[0, 0]` for an empty array. */
export function MatrixSize(matrix: TMatrix): [number, number] {
	if (!Array.isArray(matrix)) throw new MatrixError('Input must be an array');
	if (matrix.length === 0 || !Array.isArray(matrix[0])) return [0, 0];
	return [matrix.length, matrix[0].length];
}

/** Returns the number of rows of a square matrix. */
export function MatrixSizeSquare(matrix: TMatrix): number {
	AssertMatrixSquare(matrix);
	return matrix.length;
}

export function MatrixIsZero(matrix: TMatrix, threshold = EPSILON_STRUCTURAL): boolean {
	AssertMatrix(matrix);
	return matrix.every((row) => row.every((value) => Math.abs(value) <= threshold));
}

export function MatrixIsIdentity(matrix: TMatrix, threshold = EPSILON_STRUCTURAL): boolean {
	AssertMatrix(matrix);
	if (matrix.length !== matrix[0].length) return false;
	return matrix.every((row, i) => row.every((value, j) => Math.abs(value - (i === j ? 1 : 0)) <= threshold));
}

/** Returns `false` if an element is `NaN` or infinite. Throws if the input is not a matrix of numbers. */
export function MatrixIsFinite(matrix: unknown): boolean {
	AssertMatrixShape(matrix);
	for (const row of matrix) {
		for (const element of row) {
			if (typeof element !== 'number') throw new MatrixError(`Invalid matrix: Expected number, got ${typeof element}`);
			if (!Number.isFinite(element)) return false;
		}
	}
	return true;
}

export function MatrixIsSymmetric(matrix: TMatrix, threshold = EPSILON_STRUCTURAL): boolean {
	AssertMatrix(matrix);
	if (matrix.length !== matrix[0].length) return false;
	return matrix.every((row, i) => row.every((value, j) => j <= i || Math.abs(value - matrix[j][i]) <= threshold));
}

export function MatrixIsDiagonal(matrix: TMatrix, threshold = EPSILON_STRUCTURAL): boolean {
	AssertMatrix(matrix);
	if (matrix.length !== matrix[0].length) return false;
	return matrix.every((row, i) => row.every((value, j) => i === j || Math.abs(value) <= threshold));
}

export function MatrixIdentity(size: 0): TMatrix;
export function MatrixIdentity(size: 1): TMatrix1;
export function MatrixIdentity(size: 2): TMatrix2;
export function MatrixIdentity(size: 3): TMatrix3;
export function MatrixIdentity(size: 4): TMatrix4;
export function MatrixIdentity(size: number): TMatrix;
export function MatrixIdentity(size: number): TMatrix {
	AssertNumber(size, { integer: true, gte: 0 }, 'Size must be a non-negative integer');
	const result = MatrixCreate(size, size);
	for (let i = 0; i < size; i++) result[i][i] = 1;
	return result;
}

export function MatrixClone<T extends TMatrix>(matrix: T): TMatrixResult<T> {
	AssertMatrix(matrix);
	return (matrix as TMatrix).map((row) => [...row]) as TMatrixResult<T>;
}

/** `false` if the shapes differ or any element differs by more than `tolerance`. */
export function MatrixEquals(a: TMatrix, b: TMatrix, tolerance = EPSILON_COMPARISON): boolean {
	AssertMatrix(a);
	AssertMatrix(b);
	AssertNumber(tolerance, { gte: 0 }, 'Tolerance must be a non-negative number');
	if (a.length !== b.length || a[0].length !== b[0].length) return false;
	return a.every((row, i) => row.every((value, j) => Math.abs(value - b[i][j]) <= tolerance));
}

export function MatrixToString(matrix: TMatrix, precision = 2): string {
	AssertMatrix(matrix);
	AssertNumber(precision, { integer: true, gte: 0 }, 'Precision must be a non-negative integer');
	return matrix.map((row) => `[ ${row.map((value) => value.toFixed(precision)).join(', ')} ]`).join('\n');
}

/** Rank by Gaussian elimination with partial pivoting. Values up to `tolerance` count as zero. */
export function MatrixRank(matrix: TMatrix, tolerance = EPSILON): number {
	AssertMatrix(matrix);
	AssertNumber(tolerance, { gte: 0 }, 'Tolerance must be a non-negative number');
	const work = matrix.map((row) => [...row]);
	const rows = work.length;
	const cols = work[0].length;
	let rank = 0;
	for (let col = 0; col < cols && rank < rows; col++) {
		let pivot = rank;
		for (let row = rank + 1; row < rows; row++) {
			if (Math.abs(work[row][col]) > Math.abs(work[pivot][col])) pivot = row;
		}
		if (Math.abs(work[pivot][col]) <= tolerance) continue;
		[work[rank], work[pivot]] = [work[pivot], work[rank]];
		for (let row = rank + 1; row < rows; row++) {
			const factor = work[row][col] / work[rank][col];
			for (let k = col; k < cols; k++) work[row][k] -= factor * work[rank][k];
		}
		rank++;
	}
	return rank;
}

/** Sum of the main diagonal, also for a rectangular matrix. */
export function MatrixTrace(matrix: TMatrix): number {
	AssertMatrix(matrix);
	let trace = 0;
	for (let i = 0; i < Math.min(matrix.length, matrix[0].length); i++) trace += matrix[i][i];
	return trace;
}

export function MatrixTranspose<T extends TMatrix>(matrix: T): TMatrixResult<T> {
	AssertMatrix(matrix);
	const source: TMatrix = matrix;
	return source[0].map((_, col) => source.map((row) => row[col])) as TMatrixResult<T>;
}

export function MatrixMap<T extends TMatrix>(matrix: T, fn: (value: number, row: number, col: number) => number): TMatrixResult<T> {
	AssertMatrix(matrix);
	return (matrix as TMatrix).map((values, row) => values.map((value, col) => fn(value, row, col))) as TMatrixResult<T>;
}
