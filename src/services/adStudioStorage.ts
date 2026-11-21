import { File } from 'expo-file-system';
import { supabase } from '../lib/supabase';

const BUCKET = 'ad-studio';
const MAX_IMAGES = 5;
const MAX_SIZE = 10 * 1024 * 1024;

export async function uploadStudioImages(uris: string[]) {
  if (!uris.length) return [];

  if (uris.length > MAX_IMAGES) {
    throw new Error('الحد الأقصى خمس صور.');
  }

  const { data: auth, error: authError } = await supabase.auth.getUser();
  if (authError) throw authError;
  if (!auth.user) throw new Error('سجّل الدخول قبل رفع الصور.');

  const uploaded: string[] = [];

  try {
    for (let i = 0; i < uris.length; i++) {
      const file = new File(uris[i]);

      if (file.size > MAX_SIZE) {
        throw new Error('حجم الصورة يتجاوز 10 ميجابايت.');
      }

      const extension = uris[i].split('?')[0].split('.').pop()?.toLowerCase() || 'jpg';
      const safeExtension = ['jpg', 'jpeg', 'png', 'webp', 'heic'].includes(extension)
        ? extension : 'jpg';

      const contentType = safeExtension === 'png' ? 'image/png'
        : safeExtension === 'webp' ? 'image/webp'
        : safeExtension === 'heic' ? 'image/heic' : 'image/jpeg';

      const path = `${auth.user.id}/${Date.now()}-${i}.${safeExtension}`;
      const bytes = await file.bytes();

      const { error } = await supabase.storage
        .from(BUCKET)
        .upload(path, bytes, {
          contentType,
          upsert: false,
        });

      if (error) throw error;
      uploaded.push(path);
    }

    return uploaded;
  } catch (error) {
    if (uploaded.length) {
      await supabase.storage.from(BUCKET).remove(uploaded);
    }
    throw error;
  }
}

export async function deleteStudioImages(paths: string[]) {
  if (!paths.length) return;

  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return;

  const owned = paths.filter(path => path.startsWith(`${auth.user!.id}/`));
  if (owned.length) {
    const { error } = await supabase.storage.from(BUCKET).remove(owned);
    if (error) throw error;
  }
}

export async function getStudioImageUrls(paths: string[]) {
  if (!paths.length) return [];

  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return [];

  const owned = paths.filter(path => path.startsWith(`${auth.user!.id}/`));
  if (!owned.length) return [];

  const { data, error } = await supabase.storage
    .from(BUCKET)
    .createSignedUrls(owned, 3600);

  if (error) throw error;

  return (data ?? [])
    .map(item => item.signedUrl)
    .filter((url): url is string => Boolean(url));
}
