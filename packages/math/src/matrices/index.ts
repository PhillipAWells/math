export * from './types.js';
export * from './core.js';
export * from './arithmetic.js';
// Named, so that the internal `AssertMatrixShape` stays private.
export {
	AssertMatricesCompatible,
	AssertMatrix,
	AssertMatrix1,
	AssertMatrix2,
	AssertMatrix3,
	AssertMatrix4,
	AssertMatrixSquare,
	MatrixError,
	ValidateMatrix,
	ValidateMatrix1,
	ValidateMatrix2,
	ValidateMatrix3,
	ValidateMatrix4,
	ValidateMatrixSquare,
	type TMatrixErrorMetadata,
} from './asserts.js';
export * from './decompositions.js';
export * from './linear-algebra.js';
export * from './normalization.js';
export * from './transformations.js';
