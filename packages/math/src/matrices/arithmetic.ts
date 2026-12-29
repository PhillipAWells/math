import { AssertNumber } from '../internal/guards.js';
import { AssertVector, Dot } from '../vectors/internal.js';
import type { TVector, TVector2, TVector3, TVector4 } from '../vectors/types.js';
import { AssertMatricesCompatible, AssertMatrix, MatrixError } from './asserts.js';
import { MatrixCreate } from './core.js';
import type { TMatrix, TMatrix1, TMatrix2, TMatrix3, TMatrix4, TMatrixResult } from './types.js';

/** Square matrices of this size and larger are multiplied with Strassen's algorithm. */
const STRASSEN_SIZE = 32;

export function MatrixAdd<T extends TMatrix>(a: T, b: T): TMatrixResult<T> {
	AssertMatricesCompatible(a, b);
	const right: TMatrix = b;
	return (a as TMatrix).map((row, i) => row.map((value, j) => value + right[i][j])) as TMatrixResult<T>;
}

export function MatrixSubtract<T extends TMatrix>(a: T, b: T): TMatrixResult<T> {
	AssertMatricesCompatible(a, b);
	const right: TMatrix = b;
	return (a as TMatrix).map((row, i) => row.map((value, j) => value - right[i][j])) as TMatrixResult<T>;
}

/** Multiplies a matrix by a scalar, a column vector or another matrix. */
export function MatrixMultiply(a: TMatrix1, b: number): TMatrix1;
export function MatrixMultiply(a: TMatrix2, b: number): TMatrix2;
export function MatrixMultiply(a: TMatrix3, b: number): TMatrix3;
export function MatrixMultiply(a: TMatrix4, b: number): TMatrix4;
export function MatrixMultiply(a: TMatrix2, b: TVector2): TVector2;
export function MatrixMultiply(a: TMatrix3, b: TVector3): TVector3;
export function MatrixMultiply(a: TMatrix4, b: TVector4): TVector4;
export function MatrixMultiply(a: TMatrix1, b: TMatrix1): TMatrix1;
export function MatrixMultiply(a: TMatrix2, b: TMatrix2): TMatrix2;
export function MatrixMultiply(a: TMatrix3, b: TMatrix3): TMatrix3;
export function MatrixMultiply(a: TMatrix4, b: TMatrix4): TMatrix4;
export function MatrixMultiply(a: TMatrix, b: TVector): TVector;
export function MatrixMultiply(a: TMatrix, b: TMatrix): TMatrix;
export function MatrixMultiply(a: TMatrix, b: number): TMatrix;
export function MatrixMultiply(a: TMatrix, b: number | TVector | TMatrix): TMatrix | TVector {
	AssertMatrix(a);
	if (typeof b === 'number') {
		AssertNumber(b, { finite: true }, 'Scalar multiplier must be a valid number');
		return a.map((row) => row.map((value) => value * b));
	}
	if (Array.isArray(b) && Array.isArray(b[0])) {
		AssertMatrix(b);
		if (a[0].length !== b.length) {
			throw new MatrixError(
				`Cannot multiply matrices: [${a.length}×${a[0].length}] × [${b.length}×${b[0].length}] - columns of first matrix must equal rows of second matrix`,
			);
		}
		const n = a.length;
		const square = a[0].length === n && b[0].length === n;
		return square && n >= STRASSEN_SIZE ? strassen(a, b) : multiply(a, b);
	}
	AssertVector(b);
	if (a[0].length !== b.length) {
		throw new MatrixError(`Matrix-vector multiplication requires matrix columns (${a[0].length}) to equal vector length (${b.length})`);
	}
	return a.map((row) => Dot(row, b));
}

function multiply(a: TMatrix, b: TMatrix): TMatrix {
	return a.map((row) => {
		const result = new Array<number>(b[0].length).fill(0);
		for (let k = 0; k < row.length; k++) {
			for (let j = 0; j < result.length; j++) result[j] += row[k] * b[k][j];
		}
		return result;
	});
}

function strassen(a: TMatrix, b: TMatrix): TMatrix {
	const n = a.length;
	if (n < STRASSEN_SIZE) return multiply(a, b);
	if (n % 2 !== 0) {
		return MatrixSubmatrix(strassen(MatrixPad(a, n + 1, n + 1), MatrixPad(b, n + 1, n + 1)), 0, 0, n, n);
	}
	const half = n / 2;
	const quadrant = (m: TMatrix, col: number, row: number) => MatrixSubmatrix(m, col * half, row * half, half, half);
	const [a11, a12, a21, a22] = [quadrant(a, 0, 0), quadrant(a, 1, 0), quadrant(a, 0, 1), quadrant(a, 1, 1)];
	const [b11, b12, b21, b22] = [quadrant(b, 0, 0), quadrant(b, 1, 0), quadrant(b, 0, 1), quadrant(b, 1, 1)];
	const m1 = strassen(MatrixAdd(a11, a22), MatrixAdd(b11, b22));
	const m2 = strassen(MatrixAdd(a21, a22), b11);
	const m3 = strassen(a11, MatrixSubtract(b12, b22));
	const m4 = strassen(a22, MatrixSubtract(b21, b11));
	const m5 = strassen(MatrixAdd(a11, a12), b22);
	const m6 = strassen(MatrixSubtract(a21, a11), MatrixAdd(b11, b12));
	const m7 = strassen(MatrixSubtract(a12, a22), MatrixAdd(b21, b22));
	return MatrixCombine(
		MatrixAdd(MatrixSubtract(MatrixAdd(m1, m4), m5), m7),
		MatrixAdd(m3, m5),
		MatrixAdd(m2, m4),
		MatrixAdd(MatrixSubtract(MatrixAdd(m1, m3), m2), m6),
	);
}

/** Copies the `width` × `height` region that starts at (`startCol`, `startRow`). */
export function MatrixSubmatrix(matrix: TMatrix, startCol: number, startRow: number, width: number, height: number): TMatrix {
	AssertMatrix(matrix);
	const region = [startCol, startRow, width, height];
	if (
		!region.every((value) => Number.isInteger(value) && value >= 0) ||
		startCol + width > matrix[0].length ||
		startRow + height > matrix.length
	) {
		throw new MatrixError(
			`Submatrix ${width}×${height} at column ${startCol}, row ${startRow} is outside a ${matrix.length}×${matrix[0].length} matrix`,
		);
	}
	return matrix.slice(startRow, startRow + height).map((row) => row.slice(startCol, startCol + width));
}

/** Resizes to `newRows` × `newCols`, keeping the top-left corner and filling with zeros. */
export function MatrixPad(matrix: TMatrix, newRows: number, newCols: number): TMatrix {
	AssertMatrix(matrix);
	return MatrixCreate(newRows, newCols).map((row, i) => row.map((_, j) => matrix[i]?.[j] ?? 0));
}

/** Joins four square quadrants of the same size. */
export function MatrixCombine(c11: TMatrix, c12: TMatrix, c21: TMatrix, c22: TMatrix): TMatrix {
	AssertMatricesCompatible(c11, c12, c21, c22);
	if (c11.length !== c11[0].length) throw new MatrixError('Quadrants must be square matrices of the same size');
	return [...c11.map((row, i) => [...row, ...c12[i]]), ...c21.map((row, i) => [...row, ...c22[i]])];
}
