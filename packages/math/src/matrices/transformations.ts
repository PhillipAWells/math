import { EPSILON } from '../constants.js';
import { AssertNumber } from '../internal/guards.js';
import { AssertVector2, AssertVector3, Vector3Cross, VectorNormalize } from '../vectors/internal.js';
import type { TVector2, TVector3 } from '../vectors/types.js';
import { MatrixMultiply } from './arithmetic.js';
import { AssertMatrix3, AssertMatrix4, MatrixError } from './asserts.js';
import { Column, Norm, OrthonormalComplement } from './internal.js';
import type { TMatrix3, TMatrix4 } from './types.js';

/** Below this cosine of the pitch, roll and yaw cannot be told apart (gimbal lock). */
const GIMBAL_TOLERANCE = 1e-6;

const toRadians = (degrees: number): number => (degrees * Math.PI) / 180;

function finite(value: unknown, message: string): asserts value is number {
	AssertNumber(value, { finite: true }, message);
}

function cosSin(radians: number): [number, number] {
	finite(radians, 'Rotation angle must be a number');
	return [Math.cos(radians), Math.sin(radians)];
}

/** 2D rotation (homogeneous 3×3), counter-clockwise. */
export function MatrixRotation2D(radians: number): TMatrix3 {
	const [cos, sin] = cosSin(radians);
	return [
		[cos, -sin, 0],
		[sin, cos, 0],
		[0, 0, 1],
	];
}

/** Rotation about the X axis. */
export function MatrixRotation3DRoll(radians: number): TMatrix4 {
	const [cos, sin] = cosSin(radians);
	return [
		[1, 0, 0, 0],
		[0, cos, -sin, 0],
		[0, sin, cos, 0],
		[0, 0, 0, 1],
	];
}

/** Rotation about the Y axis. */
export function MatrixRotation3DPitch(radians: number): TMatrix4 {
	const [cos, sin] = cosSin(radians);
	return [
		[cos, 0, sin, 0],
		[0, 1, 0, 0],
		[-sin, 0, cos, 0],
		[0, 0, 0, 1],
	];
}

/** Rotation about the Z axis. */
export function MatrixRotation3DYaw(radians: number): TMatrix4 {
	const [cos, sin] = cosSin(radians);
	return [
		[cos, -sin, 0, 0],
		[sin, cos, 0, 0],
		[0, 0, 1, 0],
		[0, 0, 0, 1],
	];
}

/** Roll, then pitch, then yaw (`Rz·Ry·Rx`), in radians. */
export function MatrixRotation3D(roll: number, pitch: number, yaw: number): TMatrix4;
export function MatrixRotation3D(v: TVector3): TMatrix4;
export function MatrixRotation3D(rollOrVector: number | TVector3, pitch?: number, yaw?: number): TMatrix4 {
	if (typeof rollOrVector !== 'number') {
		AssertVector3(rollOrVector);
		return MatrixRotation3D(rollOrVector[0], rollOrVector[1], rollOrVector[2]);
	}
	finite(rollOrVector, 'Roll angle must be a number');
	finite(pitch, 'Pitch angle must be a number');
	finite(yaw, 'Yaw angle must be a number');
	return MatrixMultiply(MatrixRotation3DYaw(yaw), MatrixMultiply(MatrixRotation3DPitch(pitch), MatrixRotation3DRoll(rollOrVector)));
}

/** `MatrixRotation3D` with angles in degrees. */
export function MatrixRotation3DEulerAngles(roll: number, pitch: number, yaw: number): TMatrix4;
export function MatrixRotation3DEulerAngles(v: TVector3): TMatrix4;
export function MatrixRotation3DEulerAngles(rollOrVector: number | TVector3, pitch?: number, yaw?: number): TMatrix4 {
	if (typeof rollOrVector !== 'number') {
		AssertVector3(rollOrVector);
		return MatrixRotation3DEulerAngles(rollOrVector[0], rollOrVector[1], rollOrVector[2]);
	}
	finite(rollOrVector, 'Roll angle must be a number');
	finite(pitch, 'Pitch angle must be a number');
	finite(yaw, 'Yaw angle must be a number');
	return MatrixRotation3D(toRadians(rollOrVector), toRadians(pitch), toRadians(yaw));
}

/** 2D scale (homogeneous 3×3): uniform, per axis or from a vector. */
export function MatrixScale2D(scale: number): TMatrix3;
export function MatrixScale2D(x: number, y: number): TMatrix3;
export function MatrixScale2D(v: TVector2): TMatrix3;
export function MatrixScale2D(scaleOrX: number | TVector2, y?: number): TMatrix3 {
	let scale: number[];
	if (typeof scaleOrX !== 'number') {
		AssertVector2(scaleOrX);
		scale = scaleOrX;
	} else if (y === undefined) {
		finite(scaleOrX, 'Scale factor must be a finite number');
		scale = [scaleOrX, scaleOrX];
	} else {
		finite(scaleOrX, 'X scale factor must be a finite number');
		finite(y, 'Y scale factor must be a finite number');
		scale = [scaleOrX, y];
	}
	return [
		[scale[0], 0, 0],
		[0, scale[1], 0],
		[0, 0, 1],
	];
}

/** 3D scale (homogeneous 4×4): uniform, per axis or from a vector. */
export function MatrixScale3D(scale: number): TMatrix4;
export function MatrixScale3D(x: number, y: number, z: number): TMatrix4;
export function MatrixScale3D(v: TVector3): TMatrix4;
export function MatrixScale3D(scaleOrX: number | TVector3, y?: number, z?: number): TMatrix4 {
	let scale: number[];
	if (typeof scaleOrX !== 'number') {
		AssertVector3(scaleOrX);
		scale = scaleOrX;
	} else if (y === undefined && z === undefined) {
		finite(scaleOrX, 'Scale factor must be a finite number');
		scale = [scaleOrX, scaleOrX, scaleOrX];
	} else {
		finite(scaleOrX, 'X scale factor must be a finite number');
		finite(y, 'Y scale factor must be a finite number');
		finite(z, 'Z scale factor must be a finite number');
		scale = [scaleOrX, y, z];
	}
	return [
		[scale[0], 0, 0, 0],
		[0, scale[1], 0, 0],
		[0, 0, scale[2], 0],
		[0, 0, 0, 1],
	];
}

export function MatrixShear2D(shearX: number, shearY: number): TMatrix3 {
	finite(shearX, 'X shear factor must be a finite number');
	finite(shearY, 'Y shear factor must be a finite number');
	return [
		[1, shearX, 0],
		[shearY, 1, 0],
		[0, 0, 1],
	];
}

export function MatrixShear3D(xy: number, xz: number, yx: number, yz: number, zx: number, zy: number): TMatrix4 {
	Object.entries({ XY: xy, XZ: xz, YX: yx, YZ: yz, ZX: zx, ZY: zy }).forEach(([name, value]) =>
		finite(value, `${name} shear factor must be a finite number`),
	);
	return [
		[1, xy, xz, 0],
		[yx, 1, yz, 0],
		[zx, zy, 1, 0],
		[0, 0, 0, 1],
	];
}

/** Reflection across the line through the origin at `angle` radians. */
export function MatrixReflection2D(angle: number): TMatrix3 {
	finite(angle, 'Reflection angle must be a finite number');
	const cos = Math.cos(2 * angle);
	const sin = Math.sin(2 * angle);
	return [
		[cos, sin, 0],
		[sin, -cos, 0],
		[0, 0, 1],
	];
}

export function MatrixTranslation2D(x: number, y: number): TMatrix3;
export function MatrixTranslation2D(v: TVector2): TMatrix3;
export function MatrixTranslation2D(translationOrX: number | TVector2, y?: number): TMatrix3 {
	let offset: number[];
	if (typeof translationOrX !== 'number') {
		AssertVector2(translationOrX);
		offset = translationOrX;
	} else {
		finite(translationOrX, 'X translation distance must be a finite number');
		finite(y, 'Y translation distance must be a finite number');
		offset = [translationOrX, y];
	}
	return [
		[1, 0, offset[0]],
		[0, 1, offset[1]],
		[0, 0, 1],
	];
}

/** 3D translation: the same distance on every axis, per axis or from a vector. */
export function MatrixTranslation3D(translation: number): TMatrix4;
export function MatrixTranslation3D(x: number, y: number, z: number): TMatrix4;
export function MatrixTranslation3D(v: TVector3): TMatrix4;
export function MatrixTranslation3D(translationOrX: number | TVector3, y?: number, z?: number): TMatrix4 {
	let offset: number[];
	if (typeof translationOrX !== 'number') {
		AssertVector3(translationOrX);
		offset = translationOrX;
	} else if (y === undefined && z === undefined) {
		finite(translationOrX, 'Translation distance must be a finite number');
		offset = [translationOrX, translationOrX, translationOrX];
	} else {
		finite(translationOrX, 'X translation distance must be a finite number');
		finite(y, 'Y translation distance must be a finite number');
		finite(z, 'Z translation distance must be a finite number');
		offset = [translationOrX, y, z];
	}
	return [
		[1, 0, 0, offset[0]],
		[0, 1, 0, offset[1]],
		[0, 0, 1, offset[2]],
		[0, 0, 0, 1],
	];
}

/** Multiplies `[...point, 1]` by the matrix and divides by the resulting w. */
function transformPoint(point: number[], matrix: number[][], label: string): number[] {
	const homogeneous = [...point, 1];
	const result = matrix.map((row) => row.reduce((sum, value, i) => sum + value * homogeneous[i], 0));
	const w = result[point.length];
	if (Math.abs(w) < EPSILON) throw new MatrixError(`${label} transformation w component near zero`);
	return result.slice(0, point.length).map((value) => value / w);
}

export function MatrixTransform2D(vector: TVector2, matrix: TMatrix3): TVector2 {
	AssertVector2(vector);
	AssertMatrix3(matrix);
	return transformPoint(vector, matrix, '2D');
}

export function MatrixTransform3D(vector: TVector3, transform: TMatrix4): TVector3 {
	AssertMatrix4(transform);
	AssertVector3(vector);
	return transformPoint(vector, transform, '3D');
}

/** Applies a 3×3 matrix to a direction (no translation). */
export function MatrixDirection3D(direction: TVector3, matrix: TMatrix3): TVector3 {
	AssertMatrix3(matrix);
	AssertVector3(direction);
	return MatrixMultiply(matrix, direction);
}

/** Right-handed view matrix: the camera looks down −Z. */
export function MatrixView(eye: TVector3, target: TVector3, up: TVector3): TMatrix4 {
	AssertVector3(eye);
	AssertVector3(target);
	AssertVector3(up);
	const forward = VectorNormalize(target.map((value, i) => value - eye[i]));
	const right = VectorNormalize(Vector3Cross(forward, VectorNormalize(up)));
	const cameraUp = Vector3Cross(right, forward);
	const rotation = [
		[right[0], right[1], right[2], 0],
		[cameraUp[0], cameraUp[1], cameraUp[2], 0],
		[-forward[0], -forward[1], -forward[2], 0],
		[0, 0, 0, 1],
	];
	return MatrixMultiply(rotation, MatrixTranslation3D(-eye[0], -eye[1], -eye[2]));
}

/** Same as `MatrixView`. */
export function MatrixLookAt(eye: TVector3, target: TVector3, up: TVector3): TMatrix4 {
	return MatrixView(eye, target, up);
}

/** `T·R·S`, with the rotation as `[roll, pitch, yaw]` in radians. */
export function MatrixTRS(translation: TVector3, rotation: TVector3, scale: TVector3): TMatrix4 {
	AssertVector3(translation);
	AssertVector3(rotation);
	AssertVector3(scale);
	return MatrixMultiply(MatrixTranslation3D(translation), MatrixMultiply(MatrixRotation3D(rotation), MatrixScale3D(scale)));
}

/** The three axes of a rotation; axes collapsed by a zero scale are filled in. */
function rotationAxes(columns: number[][], scale: number[]): number[][] {
	const axes = columns.map((column, i) => (scale[i] === 0 ? undefined : column.map((value) => value / scale[i])));
	for (let i = 0; i < 3; i++) {
		if (axes[i]) continue;
		const next = axes[(i + 1) % 3];
		const last = axes[(i + 2) % 3];
		axes[i] =
			next && last
				? Vector3Cross(next, last)
				: OrthonormalComplement(
						axes.filter((axis) => axis !== undefined),
						3,
					);
	}
	return axes as number[][];
}

/**
 * Splits a `T·R·S` matrix into its parts. A mirrored matrix gets a negative X
 * scale. Shear is not supported.
 */
export function MatrixDecomposeTRS(matrix: TMatrix4): {
	readonly translation: TVector3;
	readonly rotation: TVector3;
	readonly scale: TVector3;
} {
	AssertMatrix4(matrix);
	const translation = [matrix[0][3], matrix[1][3], matrix[2][3]];
	const columns = [0, 1, 2].map((i) => Column(matrix, i).slice(0, 3));
	const scale = columns.map(Norm);
	const [x, y, z] = columns;
	const mirrored = Vector3Cross(x, y).reduce((sum, value, i) => sum + value * z[i], 0) < 0;
	if (mirrored) scale[0] = -scale[0];
	const [xAxis, yAxis, zAxis] = rotationAxes(columns, scale);

	const cosPitch = Math.hypot(xAxis[0], xAxis[1]);
	const pitch = Math.atan2(-xAxis[2], cosPitch);
	let roll = 0;
	let yaw: number;
	if (cosPitch > GIMBAL_TOLERANCE) {
		roll = Math.atan2(yAxis[2], zAxis[2]);
		yaw = Math.atan2(xAxis[1], xAxis[0]);
	} else {
		yaw = Math.atan2(-yAxis[0], yAxis[1]);
	}
	return { translation, rotation: [roll, pitch, yaw], scale };
}

/** Right-handed perspective projection to clip space with z in [−1, 1]. `fovY` is in radians. */
export function MatrixPerspective(fovY: number, aspect: number, near: number, far: number): TMatrix4 {
	AssertNumber(fovY, { gt: 0, lt: Math.PI }, 'Vertical field of view must be between 0 and π radians');
	AssertNumber(near, { finite: true, gt: 0 }, 'Near clipping plane must be greater than 0');
	AssertNumber(far, { finite: true, gt: 0 }, 'Far clipping plane must be greater than 0');
	AssertNumber(near, { lt: far }, 'Near clipping plane must be less than far clipping plane');
	AssertNumber(aspect, { finite: true, gt: 0 }, 'Aspect ratio must be greater than 0');
	const tan = Math.tan(fovY / 2);
	return [
		[1 / (aspect * tan), 0, 0, 0],
		[0, 1 / tan, 0, 0],
		[0, 0, -(far + near) / (far - near), -(2 * far * near) / (far - near)],
		[0, 0, -1, 0],
	];
}

/** Orthographic projection of the box to [−1, 1]³. */
export function MatrixOrthographic(left: number, right: number, bottom: number, top: number, near: number, far: number): TMatrix4 {
	Object.entries({ left, right, bottom, top, near, far }).forEach(([name, value]) => finite(value, `${name} must be a finite number`));
	if (left === right) throw new Error('Left and right bounds must not be equal');
	if (bottom === top) throw new Error('Bottom and top bounds must not be equal');
	if (near === far) throw new Error('Near and far clipping planes must not be equal');
	return [
		[2 / (right - left), 0, 0, -(right + left) / (right - left)],
		[0, 2 / (top - bottom), 0, -(top + bottom) / (top - bottom)],
		[0, 0, -2 / (far - near), -(far + near) / (far - near)],
		[0, 0, 0, 1],
	];
}
