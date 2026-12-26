import { village } from './village.mjs';
import { city, forest, mountains, road, castle, meadow } from './outdoor.mjs';
import { house, apartment, school, shop, interior } from './indoor.mjs';
export const ENVIRONMENTS = { village, city, house, apartment, school, forest, mountains, road, shop, castle, meadow, interior };
export const INDOOR = new Set(['house', 'apartment', 'school', 'shop', 'interior']);
