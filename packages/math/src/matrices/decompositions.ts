import { EPSILON_DECOMPOSITION } from '../constants.js';
import { Dot } from '../vectors/internal.js';
import { AssertMatrix, AssertMatrixSquare, MatrixError } from './asserts.js';
import { MatrixClone, MatrixCreate, MatrixIdentity, MatrixTranspose } from './core.js';
import { Eigen } from './eigen.js';
import { Column, MaxAbs, Norm, OrthonormalComplement } from './internal.js';
import type { TMatrix } from './types.js';

export type TEigenDecompositionResult = {
	/** Eigenvalues, largest first. */
	eigenvalues: number[];
	/** Column `i` is a unit eigenvector of `eigenvalues[i]`. */
	eigenvectors: TMatrix;
};

/** `P·A = L·U`: row `i` of `P·A` is row `P[i]` of `A`. */
export type TLUDecompositionResult = {
	readonly L: TMatrix;
	readonly U: TMatrix;
	readonly P: number[];
};

export type TQRDecompositionResult = {
	readonly Q: TMatrix;
	readonly R: TMatrix;
};

/** `A = U·diag(S)·VT`, with `k = min(m, n)`: `U` is m×k, `S` has k values, `VT` is k×n. */
export type TSVDDecompositionResult = {
	readonly U: TMatrix;
	readonly S: number[];
	readonly VT: TMatrix;
};

const SVD_MAX_SWEEPS = 60;

/** Lower triangular `L` with `L·Lᵀ = A`. Only the lower triangle of `A` is read. */
export function MatrixCholesky(matrix: TMatrix): TMatrix {
	AssertMatrixSquare(matrix);
	const n = matrix.length;
	const L = MatrixCreate(n, n);
	for (let i = 0; i < n; i++) {
		for (let j = 0; j <= i; j++) {
			let sum = 0;
			for (let k = 0; k < j; k++) sum += L[i][k] * L[j][k];
			if (i === j) {
				const diagonal = matrix[i][i] - sum;
				if (diagonal <= 0) throw new MatrixError(`Matrix is not positive definite at element [${i},${i}]`);
				L[i][i] = Math.sqrt(diagonal);
			} else {
				if (Math.abs(L[j][j]) < EPSILON_DECOMPOSITION) {
					throw new MatrixError(`Zero diagonal element at [${j},${j}] - matrix not positive definite`);
				}
				L[i][j] = (matrix[i][j] - sum) / L[j][j];
			}
		}
	}
	return L;
}

/**
 * Real eigenvalues and eigenvectors. Throws `MatrixError` for complex
 * eigenvalues. A defective matrix repeats an eigenvector.
 */
export function MatrixEigen(matrix: TMatrix): TEigenDecompositionResult {
	AssertMatrixSquare(matrix);
	return Eigen(matrix);
}

/** LU decomposition with partial pivoting. A singular matrix throws with code `SINGULAR_MATRIX`. */
export function MatrixLU(matrix: TMatrix): TLUDecompositionResult {
	AssertMatrixSquare(matrix);
	const n = matrix.length;
	const U: TMatrix = MatrixClone(matrix);
	const L: TMatrix = MatrixIdentity(n);
	const P = Array.from({ length: n }, (_, i) => i);
	for (let i = 0; i < n; i++) {
		let pivot = i;
		for (let row = i + 1; row < n; row++) {
			if (Math.abs(U[row][i]) > Math.abs(U[pivot][i])) pivot = row;
		}
		if (Math.abs(U[pivot][i]) < EPSILON_DECOMPOSITION) {
			throw new MatrixError('Matrix is singular (zero pivot element)', { code: MatrixError.Code.SINGULAR_MATRIX });
		}
		if (pivot !== i) {
			[U[i], U[pivot]] = [U[pivot], U[i]];
			[P[i], P[pivot]] = [P[pivot], P[i]];
			for (let col = 0; col < i; col++) [L[i][col], L[pivot][col]] = [L[pivot][col], L[i][col]];
		}
		for (let row = i + 1; row < n; row++) {
			const factor = U[row][i] / U[i][i];
			L[row][i] = factor;
			U[row][i] = 0;
			for (let col = i + 1; col < n; col++) U[row][col] -= factor * U[i][col];
		}
	}
	return { L, U, P };
}

/**
 * Gram-Schmidt QR of an m×n matrix with m ≥ n. A dependent column throws unless
 * `allowDependentColumns` is set; its diagonal element of `R` is then zero.
 */
export function MatrixQR(matrix: TMatrix, allowDependentColumns = false): TQRDecompositionResult {
	AssertMatrix(matrix);
	const m = matrix.length;
	const n = matrix[0].length;
	if (m < n) throw new MatrixError('QR decomposition requires matrix to have at least as many rows as columns');
	const R = MatrixCreate(n, n);
	const basis: number[][] = [];
	for (let k = 0; k < n; k++) {
		const column = Column(matrix, k);
		const vector = [...column];
		// Two passes: the second removes what rounding left behind in the first.
		for (let pass = 0; pass < 2; pass++) {
			basis.forEach((unit, j) => {
				const dot = Dot(unit, vector);
				R[j][k] += dot;
				for (let i = 0; i < m; i++) vector[i] -= dot * unit[i];
			});
		}
		const norm = Norm(vector);
		if (norm < EPSILON_DECOMPOSITION * Math.max(1, Norm(column))) {
			if (!allowDependentColumns) throw new MatrixError(`Column ${k} is linearly dependent on previous columns`);
			basis.push(OrthonormalComplement(basis, m));
		} else {
			R[k][k] = norm;
			basis.push(vector.map((value) => value / norm));
		}
	}
	return { Q: matrix.map((_, i) => basis.map((unit) => unit[i])), R };
}

/** One-sided Jacobi SVD of a matrix with at least as many rows as columns. */
function jacobiSVD(matrix: TMatrix): TSVDDecompositionResult {
	const m = matrix.length;
	const n = matrix[0].length;
	const scale = MaxAbs(matrix) || 1;
	const columns = matrix[0].map((_, j) => matrix.map((row) => row[j] / scale));
	const v: number[][] = MatrixIdentity(n);
	const rotate = (vectors: number[][], p: number, q: number, c: number, s: number) => {
		const left = vectors[p];
		const right = vectors[q];
		for (let i = 0; i < left.length; i++) {
			[left[i], right[i]] = [c * left[i] - s * right[i], s * left[i] + c * right[i]];
		}
	};
	for (let sweep = 0; sweep < SVD_MAX_SWEEPS; sweep++) {
		let rotated = false;
		for (let p = 0; p < n - 1; p++) {
			for (let q = p + 1; q < n; q++) {
				const alpha = Dot(columns[p], columns[p]);
				const beta = Dot(columns[q], columns[q]);
				const gamma = Dot(columns[p], columns[q]);
				if (Math.abs(gamma) <= Number.EPSILON * Math.sqrt(alpha * beta)) continue;
				const zeta = (beta - alpha) / (2 * gamma);
				const t = (zeta < 0 ? -1 : 1) / (Math.abs(zeta) + Math.hypot(1, zeta));
				const c = 1 / Math.hypot(1, t);
				rotate(columns, p, q, c, c * t);
				rotate(v, p, q, c, c * t);
				rotated = true;
			}
		}
		if (!rotated) break;
	}
	const norms = columns.map(Norm);
	const order = norms.map((_, i) => i).sort((a, b) => norms[b] - norms[a]);
	const limit = m * Number.EPSILON * norms[order[0]];
	const S = order.map((i) => (norms[i] > limit ? norms[i] * scale : 0));
	const left: number[][] = [];
	order.forEach((i, k) => {
		left.push(S[k] > 0 ? columns[i].map((value) => value / norms[i]) : OrthonormalComplement(left, m));
	});
	return {
		U: matrix.map((_, row) => left.map((column) => column[row])),
		S,
		VT: order.map((i) => v[i]),
	};
}

/** Singular value decomposition, singular values largest first. */
export function MatrixSVD(matrix: TMatrix): TSVDDecompositionResult {
	AssertMatrix(matrix);
	const m = matrix.length;
	const n = matrix[0].length;
	if (m === 1 && n === 1) {
		const value = matrix[0][0];
		return { U: [[1]], S: [Math.abs(value)], VT: [[value >= 0 ? 1 : -1]] };
	}
	if (m >= n) return jacobiSVD(matrix);
	const { U, S, VT } = jacobiSVD(MatrixTranspose(matrix));
	return { U: MatrixTranspose(VT), S, VT: MatrixTranspose(U) };
}

/** Solves the square system `a·x = b`. */
export function MatrixSolve(a: TMatrix, b: number[]): number[] {
	AssertMatrixSquare(a);
	const n = a.length;
	if (b.length !== n) {
		throw new MatrixError(`Right-hand side vector length (${b.length}) must match matrix dimension (${n})`);
	}
	if (!Array.from(b).every((value) => Number.isFinite(value))) {
		throw new MatrixError('Right-hand side vector must contain only finite numbers');
	}
	const { L, U, P } = MatrixLU(a);
	const y = P.map((row) => b[row]);
	for (let i = 0; i < n; i++) {
		for (let j = 0; j < i; j++) y[i] -= L[i][j] * y[j];
	}
	const x = [...y];
	for (let i = n - 1; i >= 0; i--) {
		for (let j = i + 1; j < n; j++) x[i] -= U[i][j] * x[j];
		x[i] /= U[i][i];
	}
	return x;
}
