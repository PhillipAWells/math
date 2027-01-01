# @pawells/math

Matrix math for TypeScript: arithmetic, decompositions, linear algebra, norms and 2D/3D transformations.

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](./LICENSE)
[![Sponsor](https://img.shields.io/github/sponsors/PhillipAWells)](https://github.com/sponsors/PhillipAWells)

There is no stable release of 4.0.0 yet, only dev builds. It contains the matrix module only.

## Installation

Install the dev build. Without `@dev` you get an empty placeholder until the first release.

```bash
yarn add @pawells/math@dev
```

The package is ESM-only and supports Node.js 22 and later.

## Usage

```ts
import { MatrixInverse, MatrixMultiply, MatrixTransform3D, MatrixTRS } from '@pawells/math';

const a = [
	[4, 7],
	[2, 6],
];
MatrixMultiply(a, MatrixInverse(a)); // identity, within rounding

const model = MatrixTRS([1, 2, 3], [0, 0, Math.PI / 2], [1, 1, 1]);
MatrixTransform3D([1, 0, 0], model); // [1, 3, 3], within rounding
```

Matrices are `number[][]`, stored by row. Vectors are `number[]` and are multiplied as columns. Functions do not change their arguments.

Invalid matrices and impossible operations throw `MatrixError`; invalid vectors throw `VectorError`. Both have a `Code`, and a singular matrix gives `MatrixError.Code.SINGULAR_MATRIX` from `MatrixInverse`, `MatrixLU` and `MatrixSolve`. Invalid numeric options (sizes, tolerances, angles, distances) throw `Error`.

## API

| Group | Exports |
| --- | --- |
| Types | `TMatrix`, `TMatrix1` to `TMatrix4`, `TMatrixSquare`, `TMatrixAll`, `TMatrixResult`, `TVector`, `TVector2` to `TVector4`, `TAnyVector` |
| Schemas (Zod) | `MATRIX_SCHEMA`, `MATRIX1_SCHEMA` to `MATRIX4_SCHEMA`, `MATRIX_SQUARE_SCHEMA` |
| Guards | `AssertMatrix`, `AssertMatrix1` to `AssertMatrix4`, `AssertMatrixSquare`, `AssertMatricesCompatible`, and a `ValidateX` for each `AssertMatrixX` |
| Errors | `MatrixError`, `TMatrixErrorMetadata`, `VectorError` |
| Creation and shape | `MatrixCreate`, `MatrixIdentity`, `MatrixClone`, `MatrixSize`, `MatrixSizeSquare`, `MatrixTranspose`, `MatrixMap`, `MatrixToString` |
| Predicates and measures | `MatrixIsZero`, `MatrixIsIdentity`, `MatrixIsFinite`, `MatrixIsSymmetric`, `MatrixIsDiagonal`, `MatrixEquals`, `MatrixRank`, `MatrixTrace` |
| Arithmetic and blocks | `MatrixAdd`, `MatrixSubtract`, `MatrixMultiply`, `MatrixSubmatrix`, `MatrixPad`, `MatrixCombine` |
| Linear algebra | `MatrixDeterminant`, `MatrixMinor`, `MatrixCofactorElement`, `MatrixCofactor`, `MatrixAdjoint`, `MatrixInverse`, `MatrixPseudoInverse`, `MatrixGramSchmidt`, `MatrixNullSpace`, `MatrixConditionNumber`, `MatrixIsInvertible`, `MatrixLeastSquares`, `MatrixPower`, `MatrixKronecker` |
| Decompositions | `MatrixLU`, `MatrixQR`, `MatrixCholesky`, `MatrixEigen`, `MatrixSVD`, `MatrixSolve`, and the result types `TLUDecompositionResult`, `TQRDecompositionResult`, `TEigenDecompositionResult`, `TSVDDecompositionResult` |
| Norms and properties | `MatrixFrobeniusNorm`, `MatrixSpectralNorm`, `MatrixNuclearNorm`, `Matrix1Norm`, `MatrixInfinityNorm`, `MatrixMaxNorm`, `MatrixPNorm`, `MatrixNormalize`, `MatrixIsOrthogonal`, `MatrixIsPositiveDefinite` |
| Transformations | `MatrixRotation2D`, `MatrixRotation3D`, `MatrixRotation3DRoll`, `MatrixRotation3DPitch`, `MatrixRotation3DYaw`, `MatrixRotation3DEulerAngles`, `MatrixScale2D`, `MatrixScale3D`, `MatrixShear2D`, `MatrixShear3D`, `MatrixReflection2D`, `MatrixTranslation2D`, `MatrixTranslation3D`, `MatrixTransform2D`, `MatrixTransform3D`, `MatrixDirection3D`, `MatrixView`, `MatrixLookAt`, `MatrixTRS`, `MatrixDecomposeTRS`, `MatrixPerspective`, `MatrixOrthographic` |

Angles are in radians, except for `MatrixRotation3DEulerAngles`, which takes degrees.

## Numerical limits

- `MatrixLU`, and so `MatrixSolve` and `MatrixInverse` above 3×3, treat a pivot below `1e-12` as singular. The limit is absolute, so scale very small matrices first.
- `MatrixInverse` up to 3×3 rejects only a determinant of exactly zero. Use `MatrixIsInvertible` to detect a nearly singular matrix.
- `MatrixEigen` returns real eigenvalues only. A repeated eigenvalue of a defective, non-triangular matrix can be reported as complex because of rounding.

## License

[MIT](./LICENSE)
