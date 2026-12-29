import { EPSILON } from '../constants.js';
import { AssertNumber } from '../internal/guards.js';
import { MatrixMultiply } from './arithmetic.js';
import { AssertMatrix, AssertMatrixSquare, MatrixError } from './asserts.js';
import { MatrixClone, MatrixCreate, MatrixIdentity, MatrixTranspose } from './core.js';
import { MatrixLU, MatrixSolve, MatrixSVD } from './decompositions.js';
import { Column, Norm, Orthogonalize, OrthonormalComplement } from './internal.js';
import type { TMatrix } from './types.js';

const positiveZero = (value: number): number => (value === 0 ? 0 : value);

/** Sign (1 or -1) of a permutation given as a vector. */
function parity(permutation: readonly number[]): number {
	const seen = new Set<number>();
	let sign = 1;
	for (let start = 0; start < permutation.length; start++) {
		if (seen.has(start)) continue;
		let length = 0;
		for (let i = start; !seen.has(i); i = permutation[i]) {
			seen.add(i);
			length++;
		}
		if (length % 2 === 0) sign = -sign;
	}
	return sign;
}

export function MatrixDeterminant(matrix: TMatrix): number {
	AssertMatrixSquare(matrix);
	const m = matrix;
	if (m.length === 1) return m[0][0];
	if (m.length === 2) return m[0][0] * m[1][1] - m[0][1] * m[1][0];
	if (m.length === 3) {
		return (
			m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) -
			m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) +
			m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0])
		);
	}
	try {
		const { U, P } = MatrixLU(m);
		return U.reduce((product, row, i) => product * row[i], parity(P));
	} catch (error) {
		if (error instanceof MatrixError && error.Code === MatrixError.Code.SINGULAR_MATRIX) return 0;
		throw error;
	}
}

/** Determinant of the matrix without column `x` and row `y`. Needs at least 2×2. */
export function MatrixMinor(matrix: TMatrix, x: number, y: number): number {
	AssertMatrixSquare(matrix);
	const size = matrix.length;
	AssertNumber(size, { gte: 2 }, 'Matrix must be at least 2x2 to compute minor');
	AssertNumber(x, { integer: true, gte: 0, lt: size }, `Column index x must be in range [0, ${size})`);
	AssertNumber(y, { integer: true, gte: 0, lt: size }, `Row index y must be in range [0, ${size})`);
	return MatrixDeterminant(matrix.filter((_, i) => i !== y).map((row) => row.filter((_, j) => j !== x)));
}

/** Signed minor for column `x`, row `y`. */
export function MatrixCofactorElement(matrix: TMatrix, x: number, y: number): number {
	return ((x + y) % 2 === 0 ? 1 : -1) * MatrixMinor(matrix, x, y);
}

export function MatrixCofactor(matrix: TMatrix): TMatrix {
	AssertMatrixSquare(matrix);
	if (matrix.length === 1) return [[1]];
	return matrix.map((row, i) => row.map((_, j) => positiveZero(MatrixCofactorElement(matrix, j, i))));
}

/** Adjugate: the transpose of the cofactor matrix. */
export function MatrixAdjoint(matrix: TMatrix): TMatrix {
	return MatrixTranspose(MatrixCofactor(matrix));
}

/** Inverse: by the adjugate up to 3×3, by LU decomposition above that. */
export function MatrixInverse(matrix: TMatrix): TMatrix {
	AssertMatrixSquare(matrix);
	const size = matrix.length;
	if (size <= 3) {
		const det = MatrixDeterminant(matrix);
		if (det === 0) {
			throw new MatrixError('Matrix is not invertible (determinant is zero)', { code: MatrixError.Code.SINGULAR_MATRIX });
		}
		const scale = 1 / det;
		return MatrixAdjoint(matrix).map((row) => row.map((value) => positiveZero(value * scale)));
	}
	// Column i of the inverse solves A·x = eᵢ; the columns are then transposed into place.
	return MatrixTranspose(MatrixIdentity(size).map((unit) => MatrixSolve(matrix, unit)));
}

/**
 * Orthonormalizes the columns, left to right. A column that depends on earlier
 * ones is replaced by some unit vector orthogonal to them.
 */
export function MatrixGramSchmidt(matrix: TMatrix): TMatrix {
	AssertMatrix(matrix);
	const rows = matrix.length;
	const cols = matrix[0].length;
	if (cols > rows) throw new MatrixError(`Cannot orthonormalize ${cols} columns of size ${rows}`);
	const basis: number[][] = [];
	for (let j = 0; j < cols; j++) {
		const vector = Orthogonalize(Column(matrix, j), basis);
		const norm = Norm(vector);
		basis.push(norm > EPSILON ? vector.map((value) => value / norm) : OrthonormalComplement(basis, rows));
	}
	return matrix.map((_, i) => basis.map((vector) => vector[i]));
}

function defaultTolerance(matrix: TMatrix, singularValues: readonly number[]): number {
	return Math.max(matrix.length, matrix[0].length) * singularValues[0] * Number.EPSILON;
}

/** Moore-Penrose pseudoinverse. Singular values up to `tolerance` count as zero. */
export function MatrixPseudoInverse(matrix: TMatrix, tolerance?: number): TMatrix {
	AssertMatrix(matrix);
	const { U, S, VT } = MatrixSVD(matrix);
	const limit = tolerance ?? defaultTolerance(matrix, S);
	const result = MatrixCreate(matrix[0].length, matrix.length);
	S.forEach((sigma, k) => {
		if (!(sigma > limit)) return;
		for (let i = 0; i < result.length; i++) {
			for (let j = 0; j < result[i].length; j++) result[i][j] += (VT[k][i] * U[j][k]) / sigma;
		}
	});
	return result;
}

/** Orthonormal basis of the null space as columns, or `[]` if there is only the zero vector. */
export function MatrixNullSpace(matrix: TMatrix, tolerance?: number): TMatrix {
	AssertMatrix(matrix);
	const { S, VT } = MatrixSVD(matrix);
	const limit = tolerance ?? defaultTolerance(matrix, S);
	const cols = matrix[0].length;
	const basis = VT.filter((_, k) => S[k] <= limit);
	// A wide matrix has more columns than singular values; the rest of the space is null too.
	const all = [...VT];
	while (all.length < cols) {
		const vector = OrthonormalComplement(all, cols);
		all.push(vector);
		basis.push(vector);
	}
	if (basis.length === 0) return [];
	return Array.from({ length: cols }, (_, i) => basis.map((vector) => vector[i]));
}

/** Largest singular value divided by the smallest; `Infinity` for a rank-deficient matrix. */
export function MatrixConditionNumber(matrix: TMatrix): number {
	const { S } = MatrixSVD(matrix);
	const smallest = S[S.length - 1];
	return smallest === 0 ? Infinity : S[0] / smallest;
}

export function MatrixIsInvertible(matrix: TMatrix, tolerance?: number): boolean {
	AssertMatrix(matrix);
	if (matrix.length !== matrix[0].length) return false;
	const { S } = MatrixSVD(matrix);
	const limit = tolerance ?? defaultTolerance(matrix, S);
	return S.every((sigma) => sigma > limit);
}

/** Minimum-norm least-squares solution of `a·x = b`. */
export function MatrixLeastSquares(a: TMatrix, b: number[]): number[] {
	AssertMatrix(a);
	if (!Array.isArray(b)) throw new MatrixError('Right-hand side b must be an array');
	if (b.length !== a.length) {
		throw new MatrixError(`Dimension mismatch: A has ${a.length} rows but b has ${b.length} elements`);
	}
	const column = b.map((value) => [value]);
	AssertMatrix(column);
	return Column(MatrixMultiply(MatrixPseudoInverse(a), column), 0);
}

/** Integer power; a negative exponent raises the inverse. */
export function MatrixPower(matrix: TMatrix, exponent: number): TMatrix {
	AssertMatrixSquare(matrix);
	AssertNumber(exponent, { integer: true }, 'Exponent must be an integer');
	let result: TMatrix = MatrixIdentity(matrix.length);
	if (exponent === 0) return result;
	let base: TMatrix = exponent < 0 ? MatrixInverse(matrix) : MatrixClone(matrix);
	for (let remaining = Math.abs(exponent); ;) {
		if (remaining % 2 === 1) result = MatrixMultiply(result, base);
		remaining = Math.floor(remaining / 2);
		if (remaining === 0) return result;
		base = MatrixMultiply(base, base);
	}
}

export function MatrixKronecker(a: TMatrix, b: TMatrix): TMatrix {
	AssertMatrix(a);
	AssertMatrix(b);
	return a.flatMap((aRow) => b.map((bRow) => aRow.flatMap((aValue) => bRow.map((bValue) => aValue * bValue))));
}
