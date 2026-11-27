import { FunctionsHttpError } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';

type PromptInput = {
  idea: string;
  type: string;
  style?: string;
  details?: string;
  ratio?: string;
  lighting?: string;
  camera?: string;
  negative?: string;
};

export async function improvePrompt(input: PromptInput) {
  const { data, error } = await supabase.functions.invoke('improve-prompt', {
    body: input,
  });

  if (error instanceof FunctionsHttpError) {
    const payload = await error.context.json().catch(() => null);
    throw new Error(payload?.error || error.message || 'تعذر تحسين البرومبت.');
  }

  if (error) throw new Error(error.message || 'تعذر الاتصال بمحرك تحسين البرومبت.');
  if (data?.error) throw new Error(data.error);
  if (!data?.result?.prompt) throw new Error('لم تصل نتيجة صالحة من المحرك.');

  return data.result;
}
