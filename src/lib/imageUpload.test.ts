import { beforeEach, describe, expect, it, vi } from 'vitest';
const mocks = vi.hoisted(() => ({ upload: vi.fn(), from: vi.fn() }));
vi.mock('@/integrations/supabase/client', () => ({ supabase: { storage: { from: mocks.from } } }));
import { uploadImage, validateImageFile } from './imageUpload';

beforeEach(() => {
  vi.clearAllMocks();
  mocks.upload.mockResolvedValue({ error: null });
  mocks.from.mockReturnValue({ upload: mocks.upload, getPublicUrl: (path: string) => ({ data: { publicUrl: `https://example.test/${path}` } }) });
});
describe('image uploads', () => {
  it('rejects unsupported, empty and oversized files before network writes', async () => {
    for (const file of [new File(['<svg/>'], 'image.svg', { type: 'image/svg+xml' }), new File([], 'empty.png', { type: 'image/png' }), new File([new Uint8Array(5 * 1024 * 1024 + 1)], 'large.png', { type: 'image/png' })]) {
      await expect(uploadImage(file, 'products')).rejects.toThrow();
    }
    expect(mocks.upload).not.toHaveBeenCalled();
  });
  it('uses unique non-overwriting paths in the public uploads bucket', async () => {
    const file = new File(['fixture'], 'same image.png', { type: 'image/png' });
    const first = await uploadImage(file, 'products');
    const second = await uploadImage(file, 'products');
    expect(first).not.toBe(second);
    expect(mocks.from).toHaveBeenCalledWith('uploads');
    expect(mocks.upload).toHaveBeenCalledWith(expect.stringMatching(/^products\/[\w-]+_same_image.png$/), file, { upsert: false, cacheControl: '3600', contentType: 'image/png' });
  });
  it('propagates storage rejection without returning a fake public URL', async () => {
    mocks.upload.mockResolvedValue({ error: new Error('Storage denied') });
    await expect(uploadImage(new File(['fixture'], 'valid.webp', { type: 'image/webp' }), 'products')).rejects.toThrow('Storage denied');
  });
  it.each(['image/jpeg', 'image/png', 'image/webp'])('accepts the advertised format %s', type => {
    expect(() => validateImageFile(new File(['fixture'], 'image', { type }))).not.toThrow();
  });
});
