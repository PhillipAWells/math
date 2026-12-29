import { describe, expect, it } from 'vitest';

import {
	MatrixDecomposeTRS,
	MatrixDirection3D,
	MatrixError,
	MatrixIdentity,
	MatrixInverse,
	MatrixIsOrthogonal,
	MatrixLookAt,
	MatrixMultiply,
	MatrixOrthographic,
	MatrixPerspective,
	MatrixReflection2D,
	MatrixRotation2D,
	MatrixRotation3D,
	MatrixRotation3DEulerAngles,
	MatrixRotation3DPitch,
	MatrixRotation3DRoll,
	MatrixRotation3DYaw,
	MatrixScale2D,
	MatrixScale3D,
	MatrixShear2D,
	MatrixShear3D,
	MatrixTransform2D,
	MatrixTransform3D,
	MatrixTranslation2D,
	MatrixTranslation3D,
	MatrixTRS,
	MatrixView,
	VectorError,
} from '../src/index.js';
import { ExpectClose } from './helpers.js';

const quarter = Math.PI / 2;

describe('2D transformations', () => {
	it('moves points as expected', () => {
		ExpectClose(MatrixTransform2D([1, 0], MatrixRotation2D(quarter)), [0, 1]);
		ExpectClose(MatrixTransform2D([1, 2], MatrixScale2D(3)), [3, 6]);
		ExpectClose(MatrixTransform2D([1, 2], MatrixScale2D(3, 4)), [3, 8]);
		ExpectClose(MatrixTransform2D([1, 2], MatrixScale2D([3, 4])), [3, 8]);
		ExpectClose(MatrixTransform2D([1, 2], MatrixTranslation2D(3, 4)), [4, 6]);
		ExpectClose(MatrixTransform2D([1, 2], MatrixTranslation2D([3, 4])), [4, 6]);
		ExpectClose(MatrixTransform2D([1, 2], MatrixShear2D(2, 3)), [5, 5]);
		ExpectClose(MatrixTransform2D([1, 0], MatrixReflection2D(Math.PI / 4)), [0, 1]);
	});

	it('composes and inverts', () => {
		ExpectClose(MatrixMultiply(MatrixRotation2D(0.3), MatrixRotation2D(0.4)), MatrixRotation2D(0.7));
		ExpectClose(MatrixInverse(MatrixRotation2D(0.3)), MatrixRotation2D(-0.3));
		ExpectClose(MatrixMultiply(MatrixReflection2D(1), MatrixReflection2D(1)), MatrixIdentity(3));
	});

	it('rejects a zero w', () => {
		expect(() =>
			MatrixTransform2D(
				[1, 1],
				[
					[1, 0, 0],
					[0, 1, 0],
					[0, 0, 0],
				],
			),
		).toThrow(MatrixError);
	});
});

describe('3D transformations', () => {
	it('rotates about each axis', () => {
		ExpectClose(MatrixTransform3D([0, 1, 0], MatrixRotation3DRoll(quarter)), [0, 0, 1]);
		ExpectClose(MatrixTransform3D([0, 0, 1], MatrixRotation3DPitch(quarter)), [1, 0, 0]);
		ExpectClose(MatrixTransform3D([1, 0, 0], MatrixRotation3DYaw(quarter)), [0, 1, 0]);
	});

	it('applies roll, pitch and yaw in order', () => {
		const expected = MatrixMultiply(MatrixRotation3DYaw(0.3), MatrixMultiply(MatrixRotation3DPitch(0.2), MatrixRotation3DRoll(0.1)));
		ExpectClose(MatrixRotation3D(0.1, 0.2, 0.3), expected);
		ExpectClose(MatrixRotation3D([0.1, 0.2, 0.3]), expected);
		ExpectClose(MatrixRotation3DEulerAngles(90, 0, 0), MatrixRotation3DRoll(quarter));
		ExpectClose(MatrixRotation3DEulerAngles([0, 0, 90]), MatrixRotation3DYaw(quarter));
		expect(MatrixIsOrthogonal(expected)).toBe(true);
	});

	it('scales, translates and shears', () => {
		ExpectClose(MatrixTransform3D([1, 2, 3], MatrixScale3D(2)), [2, 4, 6]);
		ExpectClose(MatrixTransform3D([1, 2, 3], MatrixScale3D(2, 3, 4)), [2, 6, 12]);
		ExpectClose(MatrixTransform3D([1, 2, 3], MatrixScale3D([2, 3, 4])), [2, 6, 12]);
		ExpectClose(MatrixTransform3D([1, 2, 3], MatrixTranslation3D(1)), [2, 3, 4]);
		ExpectClose(MatrixTransform3D([1, 2, 3], MatrixTranslation3D(1, 2, 3)), [2, 4, 6]);
		ExpectClose(MatrixTransform3D([1, 2, 3], MatrixTranslation3D([1, 2, 3])), [2, 4, 6]);
		ExpectClose(MatrixTransform3D([1, 1, 1], MatrixShear3D(1, 2, 3, 4, 5, 6)), [4, 8, 12]);
		ExpectClose(
			MatrixDirection3D(
				[1, 0, 0],
				[
					[0, -1, 0],
					[1, 0, 0],
					[0, 0, 1],
				],
			),
			[0, 1, 0],
		);
		expect(() =>
			MatrixTransform3D(
				[1, 1, 1],
				MatrixScale3D(1).map((row) => row.map(() => 0)),
			),
		).toThrow(MatrixError);
	});

	it('rejects invalid arguments', () => {
		expect(() => MatrixRotation2D(NaN)).toThrow('angle');
		expect(() => MatrixRotation3D(0, NaN, 0)).toThrow('Pitch');
		expect(() => MatrixRotation3DEulerAngles(0, 0, Infinity)).toThrow('Yaw');
		expect(() => MatrixRotation3D([0, 0])).toThrow(VectorError);
		expect(() => MatrixScale2D(Infinity)).toThrow('Scale');
		expect(() => MatrixScale3D(1, 2, NaN)).toThrow('Z scale');
		expect(() => MatrixShear3D(0, 0, 0, 0, 0, NaN)).toThrow('ZY');
		expect(() => MatrixTranslation2D(1, undefined as never)).toThrow('Y translation');
		expect(() => MatrixTranslation3D([1] as never)).toThrow(VectorError);
		expect(() => MatrixTransform2D([1, NaN], MatrixIdentity(3))).toThrow(VectorError);
	});
});

describe('TRS', () => {
	const cases: [string, number[], number[], number[]][] = [
		['uniform scale', [1, 2, 3], [0.1, 0.2, 0.3], [2, 2, 2]],
		['non-uniform scale', [-1, 0, 5], [-1.2, 0.7, 2.9], [1, 2, 3]],
		['mirrored', [0, 0, 0], [0.4, -0.3, 0.2], [-1, 2, 3]],
		['one zero scale', [0, 0, 0], [0.4, -0.3, 0.2], [0, 2, 3]],
		['two zero scales', [0, 0, 0], [0, 0, 0.2], [1, 0, 0]],
		['all zero scales', [4, 5, 6], [0, 0, 0], [0, 0, 0]],
		['gimbal lock up', [0, 0, 0], [0.4, quarter, 0.9], [1, 2, 3]],
		['gimbal lock down', [0, 0, 0], [0.4, -quarter, 0.9], [1, 2, 3]],
	];

	it.each(cases)('recomposes: %s', (_, translation, rotation, scale) => {
		const matrix = MatrixTRS(translation, rotation, scale);
		const parts = MatrixDecomposeTRS(matrix);
		ExpectClose(MatrixTRS(parts.translation, parts.rotation, parts.scale), matrix);
	});

	it('recovers the parts', () => {
		const parts = MatrixDecomposeTRS(MatrixTRS([1, 2, 3], [0.1, 0.2, 0.3], [1, 2, 3]));
		ExpectClose(parts.translation, [1, 2, 3]);
		ExpectClose(parts.rotation, [0.1, 0.2, 0.3]);
		ExpectClose(parts.scale, [1, 2, 3]);
		expect(MatrixDecomposeTRS(MatrixScale3D(-1, 1, 1)).scale).toEqual([-1, 1, 1]);
		expect(MatrixDecomposeTRS(MatrixScale3D(0, 1, 1)).scale).toEqual([0, 1, 1]);
	});
});

describe('cameras and projections', () => {
	it('builds a view matrix', () => {
		const view = MatrixView([0, 0, 5], [0, 0, 0], [0, 1, 0]);
		ExpectClose(view, MatrixTranslation3D(0, 0, -5));
		ExpectClose(MatrixLookAt([0, 0, 5], [0, 0, 0], [0, 1, 0]), view);
		ExpectClose(MatrixTransform3D([1, 1, 1], MatrixView([1, 1, 1], [2, 3, 4], [0, 1, 0])), [0, 0, 0]);
		expect(() => MatrixView([0, 0, 0], [0, 0, 0], [0, 1, 0])).toThrow(VectorError);
		expect(() => MatrixView([0, 0, 0], [0, 1, 0], [0, 1, 0])).toThrow(VectorError);
		expect(() => MatrixView([0, 0, 0], [Infinity, 0, 0], [0, 1, 0])).toThrow(VectorError);
	});

	it('maps the near and far planes to −1 and 1', () => {
		const perspective = MatrixPerspective(quarter, 1, 1, 10);
		expect(MatrixTransform3D([0, 0, -1], perspective)[2]).toBeCloseTo(-1);
		expect(MatrixTransform3D([0, 0, -10], perspective)[2]).toBeCloseTo(1);
		const orthographic = MatrixOrthographic(-2, 4, -1, 3, 1, 9);
		ExpectClose(MatrixTransform3D([-2, -1, -1], orthographic), [-1, -1, -1]);
		ExpectClose(MatrixTransform3D([4, 3, -9], orthographic), [1, 1, 1]);
	});

	it('rejects degenerate volumes', () => {
		for (const [fov, aspect, near, far] of [
			[0, 1, 1, 2],
			[Math.PI, 1, 1, 2],
			[1, 0, 1, 2],
			[1, 1, 0, 2],
			[1, 1, 2, 1],
			[1, 1, 1, Infinity],
		]) {
			expect(() => MatrixPerspective(fov, aspect, near, far)).toThrow();
		}
		expect(() => MatrixOrthographic(1, 1, 0, 1, 0, 1)).toThrow('Left');
		expect(() => MatrixOrthographic(0, 1, 1, 1, 0, 1)).toThrow('Bottom');
		expect(() => MatrixOrthographic(0, 1, 0, 1, 1, 1)).toThrow('Near');
		expect(() => MatrixOrthographic(0, NaN, 0, 1, 0, 1)).toThrow('right');
	});
});
