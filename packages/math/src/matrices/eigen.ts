/** Eigen decomposition of a validated square matrix. Internal; see `MatrixEigen`. */
import { EPSILON_DECOMPOSITION } from '../constants.js';
import { Dot } from '../vectors/internal.js';
import { MatrixError } from './asserts.js';
import { MatrixClone, MatrixIdentity } from './core.js';
import type { TEigenDecompositionResult } from './decompositions.js';
import { Column, MaxAbs, Norm } from './internal.js';
import type { TMatrix } from './types.js';

const MAX_ITERATIONS = 100;
/** Eigenvalues this close, relative to the matrix, are treated as one repeated eigenvalue. */
const CLUSTER_TOLERANCE = 1e-7;

const complex = () => new MatrixError('Complex eigenvalues not supported in this implementation');

export function Eigen(matrix: TMatrix): TEigenDecompositionResult {
	const n = matrix.length;
	if (n === 1) return { eigenvalues: [matrix[0][0]], eigenvectors: [[1]] };
	if (n === 2) return eigen2(matrix);
	const limit = EPSILON_DECOMPOSITION * MaxAbs(matrix);
	const symmetric = matrix.every((row, i) => row.every((value, j) => Math.abs(value - matrix[j][i]) <= limit));
	return symmetric ? jacobi(matrix) : general(matrix);
}

function result(eigenvalues: number[], vectors: number[][]): TEigenDecompositionResult {
	return { eigenvalues, eigenvectors: vectors.map((_, i) => vectors.map((vector) => vector[i])) };
}

function eigen2(matrix: TMatrix): TEigenDecompositionResult {
	const [[a, b], [c, d]] = matrix;
	const discriminant = (a - d) * (a - d) + 4 * b * c;
	if (discriminant < 0) throw complex();
	const root = Math.sqrt(discriminant);
	const eigenvalues = [(a + d + root) / 2, (a + d - root) / 2];
	const limit = EPSILON_DECOMPOSITION * MaxAbs(matrix);
	if (Math.abs(b) <= limit && Math.abs(c) <= limit) {
		return result(
			eigenvalues,
			a >= d
				? [
						[1, 0],
						[0, 1],
					]
				: [
						[0, 1],
						[1, 0],
					],
		);
	}
	const vectors = eigenvalues.map((lambda) => {
		// Both rows of (A − λI) give the eigenvector; the longer solution is the accurate one.
		const first = [lambda - d, c];
		const second = [b, lambda - a];
		const vector = Norm(second) > Norm(first) ? second : first;
		const norm = Norm(vector);
		return vector.map((value) => value / norm);
	});
	return result(eigenvalues, vectors);
}

/** Cyclic Jacobi rotations, for symmetric matrices. */
function jacobi(matrix: TMatrix): TEigenDecompositionResult {
	const n = matrix.length;
	const scale = MaxAbs(matrix) || 1;
	const a = matrix.map((row, i) => row.map((value, j) => (value + matrix[j][i]) / 2 / scale));
	const v: number[][] = MatrixIdentity(n);
	for (let sweep = 0; sweep < MAX_ITERATIONS; sweep++) {
		let rotated = false;
		for (let p = 0; p < n - 1; p++) {
			for (let q = p + 1; q < n; q++) {
				if (Math.abs(a[p][q]) <= Number.EPSILON) continue;
				const theta = (a[q][q] - a[p][p]) / (2 * a[p][q]);
				const t = (theta < 0 ? -1 : 1) / (Math.abs(theta) + Math.hypot(1, theta));
				const c = 1 / Math.hypot(1, t);
				const s = c * t;
				for (const rows of [a, v]) {
					for (const row of rows) [row[p], row[q]] = [c * row[p] - s * row[q], s * row[p] + c * row[q]];
				}
				for (let k = 0; k < n; k++) [a[p][k], a[q][k]] = [c * a[p][k] - s * a[q][k], s * a[p][k] + c * a[q][k]];
				rotated = true;
			}
		}
		if (!rotated) break;
	}
	const order = a.map((_, i) => i).sort((i, j) => a[j][j] - a[i][i]);
	return result(
		order.map((i) => a[i][i] * scale),
		order.map((i) => {
			const vector = Column(v, i);
			// Fixed sign: the largest component is positive.
			const largest = vector.reduce((best, value) => (Math.abs(value) > Math.abs(best) ? value : best), 0);
			return largest < 0 ? vector.map((value) => 0 - value) : vector;
		}),
	);
}

/** Applies the reflection that maps `x` onto its first axis to `h`, from both sides, at index `start`. */
function reflect(h: number[][], start: number, x: number[]): void {
	const norm = Norm(x);
	if (norm === 0) return;
	const u = [...x];
	u[0] += x[0] < 0 ? -norm : norm;
	const beta = 2 / Dot(u, u);
	for (let col = 0; col < h.length; col++) {
		const dot = beta * u.reduce((sum, value, i) => sum + value * h[start + i][col], 0);
		for (let i = 0; i < u.length; i++) h[start + i][col] -= dot * u[i];
	}
	for (const row of h) {
		const dot = beta * u.reduce((sum, value, i) => sum + value * row[start + i], 0);
		for (let i = 0; i < u.length; i++) row[start + i] -= dot * u[i];
	}
}

/** Francis double-shift QR on the Hessenberg form. */
function realEigenvalues(matrix: TMatrix): number[] {
	const n = matrix.length;
	const h: number[][] = MatrixClone(matrix);
	for (let k = 0; k < n - 2; k++) {
		reflect(h, k + 1, Column(h, k).slice(k + 1));
		for (let i = k + 2; i < n; i++) h[i][k] = 0;
	}
	const norm = MaxAbs(h);
	const values: number[] = [];
	let high = n - 1;
	let iterations = 0;
	while (high >= 0) {
		let low = high;
		while (low > 0) {
			const local = Math.abs(h[low - 1][low - 1]) + Math.abs(h[low][low]);
			if (Math.abs(h[low][low - 1]) <= Number.EPSILON * (local || norm)) break;
			low--;
		}
		if (low === high) {
			values.push(h[high][high]);
			high--;
			iterations = 0;
			continue;
		}
		const [a, b, c, d] = [h[high - 1][high - 1], h[high - 1][high], h[high][high - 1], h[high][high]];
		if (low === high - 1) {
			const discriminant = (a - d) * (a - d) + 4 * b * c;
			if (discriminant < -EPSILON_DECOMPOSITION * norm * norm) throw complex();
			const root = Math.sqrt(Math.max(discriminant, 0));
			values.push((a + d + root) / 2, (a + d - root) / 2);
			high -= 2;
			iterations = 0;
			continue;
		}
		if (++iterations > MAX_ITERATIONS) throw new MatrixError('Eigenvalue iteration did not converge');
		let trace = a + d;
		let det = a * d - b * c;
		if (iterations % 10 === 0) {
			// Exceptional shift, to leave a cycle.
			const size = Math.abs(c) + Math.abs(h[high - 1][high - 2]);
			const center = d + 0.75 * size;
			trace = 2 * center;
			det = center * center + 0.4375 * size * size;
		}
		let x = h[low][low] * h[low][low] + h[low][low + 1] * h[low + 1][low] - trace * h[low][low] + det;
		let y = h[low + 1][low] * (h[low][low] + h[low + 1][low + 1] - trace);
		let z = h[low + 1][low] * h[low + 2][low + 1];
		for (let k = low; k < high - 1; k++) {
			reflect(h, k, [x, y, z]);
			// Clear the rounding residue: it would swamp the next, possibly tiny, bulge.
			if (k > 0) h[k + 1][k - 1] = h[k + 2][k - 1] = 0;
			x = h[k + 1][k];
			y = h[k + 2][k];
			z = k + 3 <= high ? h[k + 3][k] : 0;
		}
		reflect(h, high - 1, [x, y]);
		h[high][high - 2] = 0;
	}
	return values.sort((p, q) => q - p);
}

/** Up to `count` unit vectors spanning the null space of the (near-)singular `matrix`; at least one. */
function kernel(matrix: number[][], count: number, tolerance: number): number[][] {
	const n = matrix.length;
	const a = matrix;
	const columns = a.map((_, i) => i);
	let rank = 0;
	// Gauss-Jordan elimination with full pivoting.
	while (rank < n - 1) {
		let row = rank;
		let col = rank;
		for (let i = rank; i < n; i++) {
			for (let j = rank; j < n; j++) {
				if (Math.abs(a[i][j]) > Math.abs(a[row][col])) [row, col] = [i, j];
			}
		}
		if (a[row][col] === 0 || (rank >= n - count && Math.abs(a[row][col]) <= tolerance)) break;
		[a[rank], a[row]] = [a[row], a[rank]];
		for (const values of a) [values[rank], values[col]] = [values[col], values[rank]];
		[columns[rank], columns[col]] = [columns[col], columns[rank]];
		a[rank] = a[rank].map((value, _, values) => value / values[rank]);
		for (let i = 0; i < n; i++) {
			const factor = a[i][rank];
			if (i !== rank && factor !== 0) a[i] = a[i].map((value, j) => value - factor * a[rank][j]);
		}
		rank++;
	}
	const vectors: number[][] = [];
	for (let free = rank; free < n && vectors.length < count; free++) {
		const vector = new Array<number>(n).fill(0);
		vector[columns[free]] = 1;
		for (let i = 0; i < rank; i++) vector[columns[i]] = 0 - a[i][free];
		const norm = Norm(vector);
		vectors.push(vector.map((value) => value / norm));
	}
	return vectors;
}

function general(matrix: TMatrix): TEigenDecompositionResult {
	const eigenvalues = realEigenvalues(matrix);
	const tolerance = CLUSTER_TOLERANCE * MaxAbs(matrix);
	const vectors: number[][] = [];
	for (let start = 0; start < eigenvalues.length;) {
		let end = start + 1;
		while (end < eigenvalues.length && eigenvalues[end - 1] - eigenvalues[end] <= tolerance) end++;
		const count = end - start;
		const lambda = eigenvalues.slice(start, end).reduce((sum, value) => sum + value, 0) / count;
		const shifted = matrix.map((row, i) => row.map((value, j) => (i === j ? value - lambda : value)));
		const found = kernel(shifted, count, tolerance);
		for (let i = 0; i < count; i++) vectors.push(found[Math.min(i, found.length - 1)]);
		start = end;
	}
	return result(eigenvalues, vectors);
}
