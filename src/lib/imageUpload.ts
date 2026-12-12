import { supabase } from '@/integrations/supabase/client';

export const IMAGE_UPLOAD_ACCEPT = 'image/jpeg,image/png,image/webp';

export function validateImageFile(file: File) {
  if (!IMAGE_UPLOAD_ACCEPT.split(',').includes(file.type)) throw new Error(`${file.name}: choose a JPG, PNG or WebP image.`);
  if (!file.size || file.size > 5 * 1024 * 1024) throw new Error(`${file.name}: image must be between 1 byte and 5MB.`);
}

export async function uploadImage(file: File, folder: string) {
  validateImageFile(file);
  const safeName = file.name.replace(/[^a-zA-Z0-9_.-]/g, '_');
  const path = `${folder}/${crypto.randomUUID()}_${safeName}`;
  const { error } = await supabase.storage.from('uploads').upload(path, file, {
    upsert: false, cacheControl: '3600', contentType: file.type,
  });
  if (error) throw error;
  return supabase.storage.from('uploads').getPublicUrl(path).data.publicUrl;
}
