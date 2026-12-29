import { describe, expect, it } from 'vitest';

import * as math from '../src/index.js';

describe('public API', () => {
	it('exports exactly these names', () => {
		expect(Object.keys(math).sort()).toMatchSnapshot();
	});
});
