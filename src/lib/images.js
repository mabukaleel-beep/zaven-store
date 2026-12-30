import sharp from 'sharp';
import { one } from '../db.js';

// Re-encoding drops metadata and guarantees that whatever was uploaded is a real image.
export async function storeImage(buffer) {
  const base = sharp(buffer, { limitInputPixels: 50_000_000 }).rotate();
  const [large, small] = await Promise.all([
    base.clone().resize(1400, 1400, { fit: 'inside', withoutEnlargement: true }).webp({ quality: 84 }).toBuffer(),
    base.clone().resize(520, 520, { fit: 'inside', withoutEnlargement: true }).webp({ quality: 80 }).toBuffer(),
  ]);
  const row = await one('INSERT INTO media (large, small) VALUES ($1, $2) RETURNING id', [large, small]);
  return row.id;
}
export const mediaUrl = (id, size = 'small') => `/media/${id}/${size}.webp`;
