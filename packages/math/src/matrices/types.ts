import { z } from 'zod';

const ROWS = z.array(z.array(z.number()));
const isSize = (size: number) => (rows: number[][]) => rows.length === size && rows.every((row) => row.length === size);

/** Any non-empty, rectangular matrix of finite numbers (m×n), stored by row. */
export const MATRIX_SCHEMA = ROWS.refine((rows) => rows.length > 0 && rows.every((row) => row.length > 0), {
	message: 'Matrix must have at least one row and one column',
}).refine((rows) => rows.every((row) => row.length === rows[0]?.length), { message: 'All matrix rows must have the same length' });
export type TMatrix = z.infer<typeof MATRIX_SCHEMA>;

export const MATRIX1_SCHEMA = ROWS.refine(isSize(1), { message: 'Matrix must be exactly 1×1' });
export type TMatrix1 = z.infer<typeof MATRIX1_SCHEMA>;

export const MATRIX2_SCHEMA = ROWS.refine(isSize(2), { message: 'Matrix must be exactly 2×2' });
export type TMatrix2 = z.infer<typeof MATRIX2_SCHEMA>;

export const MATRIX3_SCHEMA = ROWS.refine(isSize(3), { message: 'Matrix must be exactly 3×3' });
export type TMatrix3 = z.infer<typeof MATRIX3_SCHEMA>;

export const MATRIX4_SCHEMA = ROWS.refine(isSize(4), { message: 'Matrix must be exactly 4×4' });
export type TMatrix4 = z.infer<typeof MATRIX4_SCHEMA>;

export const MATRIX_SQUARE_SCHEMA = ROWS.refine((rows) => rows.length > 0 && rows.every((row) => row.length === rows.length), {
	message: 'Matrix must be square (m×m)',
});
export type TMatrixSquare = z.infer<typeof MATRIX_SQUARE_SCHEMA>;

export type TMatrixAll = TMatrix1 | TMatrix2 | TMatrix3 | TMatrix4 | TMatrix;

/** The matrix type of the result of an operation that keeps the shape of `T`. */
export type TMatrixResult<T extends TMatrix> = T extends TMatrix1
	? TMatrix1
	: T extends TMatrix2
		? TMatrix2
		: T extends TMatrix3
			? TMatrix3
			: T extends TMatrix4
				? TMatrix4
				: TMatrix;
