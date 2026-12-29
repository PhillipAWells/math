import { EPSILON_DECOMPOSITION, EPSILON_ORTHOGONAL } from '../constants.js';
import { Dot } from '../vectors/internal.js';
import { AssertMatrix, MatrixError } from './asserts.js';
import { MatrixIsSymmetric } from './core.js';
import { MatrixCholesky, MatrixSVD } from './decompositions.js';
import { MaxAbs } from './internal.js';
import type { TMatrix, TMatrixResult } from './types.js';

/** `(Σ|x|^p)^(1/p)`, rescaled when the direct sum would overflow or underflow. */
function powerNorm(matrix: TMatrix, p: number): number {
	const sum = (scale: number) =>
		matrix.reduce((total, row) => row.reduce((partial, value) => partial + Math.pow(Math.abs(value) / scale, p), total), 0);
	const direct = sum(1);
	if (Number.isFinite(direct) && direct > 1e-290) return p === 2 ? Math.sqrt(direct) : Math.pow(direct, 1 / p);
	const max = MaxAbs(matrix);
	return max === 0 ? 0 : max * Math.pow(sum(max), 1 / p);
}

export function MatrixFrobeniusNorm(matrix: TMatrix): number {
	AssertMatrix(matrix);
	return powerNorm(matrix, 2);
}

/** Largest singular value. */
export function MatrixSpectralNorm(matrix: TMatrix): number {
	return MatrixSVD(matrix).S[0];
}

/** Largest absolute column sum. */
export function Matrix1Norm(matrix: TMatrix): number {
	AssertMatrix(matrix);
	return Math.max(...matrix[0].map((_, col) => matrix.reduce((sum, row) => sum + Math.abs(row[col]), 0)));
}

/** Largest absolute row sum. */
export function MatrixInfinityNorm(matrix: TMatrix): number {
	AssertMatrix(matrix);
	return Math.max(...matrix.map((row) => row.reduce((sum, value) => sum + Math.abs(value), 0)));
}

/** Sum of the singular values. */
export function MatrixNuclearNorm(matrix: TMatrix): number {
	return MatrixSVD(matrix).S.reduce((sum, value) => sum + value, 0);
}

/** Largest absolute element. */
export function MatrixMaxNorm(matrix: TMatrix): number {
	AssertMatrix(matrix);
	return MaxAbs(matrix);
}

/** Entrywise p-norm, for `p >= 1`. */
export function MatrixPNorm(matrix: TMatrix, p: number): number {
	AssertMatrix(matrix);
	if (!(p >= 1)) throw new MatrixError('p-norm parameter must be >= 1');
	return p === Infinity ? MaxAbs(matrix) : powerNorm(matrix, p);
}

/** Scales the matrix to a Frobenius norm of 1. */
export function MatrixNormalize<T extends TMatrix>(matrix: T): TMatrixResult<T> {
	const norm = MatrixFrobeniusNorm(matrix);
	if (norm === 0) throw new MatrixError('Cannot normalize a zero matrix (Frobenius norm is 0)');
	return (matrix as TMatrix).map((row) => row.map((value) => value / norm)) as TMatrixResult<T>;
}

export function MatrixIsOrthogonal(matrix: TMatrix, tolerance = EPSILON_ORTHOGONAL): boolean {
	AssertMatrix(matrix);
	if (matrix.length !== matrix[0].length) return false;
	return matrix.every((a, i) => matrix.every((b, j) => Math.abs(Dot(a, b) - (i === j ? 1 : 0)) <= tolerance));
}

/** `true` for a symmetric matrix with only positive eigenvalues. */
export function MatrixIsPositiveDefinite(matrix: TMatrix): boolean {
	AssertMatrix(matrix);
	if (!MatrixIsSymmetric(matrix, EPSILON_DECOMPOSITION * MaxAbs(matrix))) return false;
	try {
		MatrixCholesky(matrix);
		return true;
	} catch (error) {
		if (error instanceof MatrixError) return false;
		throw error;
	}
}
