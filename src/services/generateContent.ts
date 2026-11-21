import { supabase } from '../lib/supabase';

export type CampaignInput = {
  business: string;
  product: string;
  description: string;
  audience: string;
  platform: string;
  goal: string;
  tone?: string;
  ratio?: string;
  mode?: string;
};

export async function generateContent(input: CampaignInput) {
  const { data, error } = await supabase.functions.invoke('generate-content', {
    body: input,
  });

  if (error) {
    let message = error.message || 'تعذر إنشاء المحتوى.';
    try {
      const detail = await error.context?.json?.();
      message = detail?.error || detail?.message || message;
    } catch {}
    throw new Error(message);
  }

  if (!data) throw new Error('لم يصل رد من خدمة إنشاء المحتوى.');
  return data.result ?? data;
}
