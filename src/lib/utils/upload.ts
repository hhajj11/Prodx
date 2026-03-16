// FILE: src/lib/utils/upload.ts

import { createClient } from '@/lib/supabase/client';

export async function uploadProductImage(
  file: File,
  productId: string
): Promise<{ url: string; error: string | null }> {
  const supabase = createClient();

  // Validate file
  if (!file.type.startsWith('image/')) {
    return { url: '', error: 'File must be an image' };
  }

  if (file.size > 5 * 1024 * 1024) {
    return { url: '', error: 'Image must be less than 5MB' };
  }

  // Generate unique filename
  const fileExt = file.name.split('.').pop();
  const fileName = `${productId}/${Date.now()}.${fileExt}`;

  // Upload to Supabase Storage
  const { error: uploadError } = await supabase.storage
    .from('product-images')
    .upload(fileName, file);

  if (uploadError) {
    return { url: '', error: uploadError.message };
  }

  // Get public URL
  const { data } = supabase.storage
    .from('product-images')
    .getPublicUrl(fileName);

  return { url: data.publicUrl, error: null };
}

export async function deleteProductImage(imageUrl: string): Promise<boolean> {
  const supabase = createClient();

  // Extract file path from URL
  const urlParts = imageUrl.split('/product-images/');
  if (urlParts.length < 2) return false;

  const filePath = urlParts[1];

  const { error } = await supabase.storage
    .from('product-images')
    .remove([filePath]);

  return !error;
}