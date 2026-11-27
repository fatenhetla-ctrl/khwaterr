import { supabase } from '../lib/supabase';

export async function saveGeneratedContent(input: any, result: any) {
  const { data: authData, error: authError } = await supabase.auth.getUser();
  if (authError) throw authError;
  if (!authData.user) throw new Error('سجّل الدخول أولاً لحفظ المحتوى.');

  const { data, error } = await supabase
    .from('generated_contents')
    .insert({
      user_id: authData.user.id,
      business: input.business,
      product: input.product,
      audience: input.audience,
      tone: input.tone || 'احترافي',
      platform: input.platform,
      posts: result.posts ?? [],
      titles: result.titles ?? [],
      video_ideas: result.videoIdeas ?? result.video_ideas ?? [],
      customer_replies: result.customerReplies ?? result.customer_replies ?? [],
      campaign_idea: result.campaignIdea ?? result.campaign_idea ?? '',
      hooks: result.hooks ?? [],
      video_ad: result.videoAd ?? result.video_ad ?? null,
    })
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function getMyCampaigns() {
  const { data: authData, error: authError } = await supabase.auth.getUser();
  if (authError) throw authError;
  if (!authData.user) throw new Error('سجّل الدخول لعرض أعمالك.');

  const { data, error } = await supabase
    .from('generated_contents')
    .select('*')
    .eq('user_id', authData.user.id)
    .order('created_at', { ascending: false });

  if (error) throw error;
  return data ?? [];
}

export async function getCampaign(id: string) {
  const { data: authData, error: authError } = await supabase.auth.getUser();
  if (authError) throw authError;
  if (!authData.user) throw new Error('سجّل الدخول أولاً.');

  const { data, error } = await supabase
    .from('generated_contents')
    .select('*')
    .eq('id', id)
    .eq('user_id', authData.user.id)
    .single();

  if (error) throw error;
  return data;
}


export async function updateCampaignVideo(id: string, videoData: any) {
  const { data: authData, error: authError } = await supabase.auth.getUser();
  if (authError) throw authError;
  if (!authData.user) throw new Error('سجّل الدخول أولاً.');

  const { data: current, error: readError } = await supabase
    .from('generated_contents')
    .select('video_ad')
    .eq('id', id)
    .eq('user_id', authData.user.id)
    .single();

  if (readError) throw readError;

  const currentVideoAd = current?.video_ad ?? {};
  const nextVideoAd = {
    ...(typeof currentVideoAd === 'object' && currentVideoAd ? currentVideoAd : { content: currentVideoAd }),
    studio: {
      ...((currentVideoAd as any)?.studio ?? {}),
      video: videoData,
    },
  };

  const { error } = await supabase
    .from('generated_contents')
    .update({ video_ad: nextVideoAd })
    .eq('id', id)
    .eq('user_id', authData.user.id);

  if (error) throw error;
}

export async function saveCampaign(input: {
  business: string;
  product: string;
  audience: string;
  tone: string;
  platform: string;
  result: any;
}) {
  const result = input.result || {};

  const videoAd = (result.videoAd || result.studio)
    ? {
        ...(result.videoAd || {}),
        studio: result.studio || null,
      }
    : null;

  return saveGeneratedContent(input, {
    ...result,
    videoAd,
  });
}
