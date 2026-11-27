import { supabase } from '../lib/supabase';

async function getFunctionErrorMessage(error: any, fallback: string) {
  const response = error?.context;

  if (response && typeof response.clone === 'function') {
    const copy = response.clone();
    const status = copy.status;
    const body = await copy.text().catch(() => '');

    if (body) {
      try {
        const data = JSON.parse(body);
        const detail = data.error || data.message || data.details || body;
        return `${fallback} (HTTP ${status}): ${detail}`;
      } catch {
        return `${fallback} (HTTP ${status}): ${body}`;
      }
    }

    return `${fallback} (HTTP ${status})`;
  }

  return error?.message || fallback;
}


export async function createAgnesVideo(videoAd: any, imageUrls: string[]) {
  if (!Array.isArray(videoAd?.scenes) || !videoAd.scenes.length) {
    throw new Error('إعلان الفيديو لا يحتوي على مشاهد صالحة.');
  }

  if (!Array.isArray(imageUrls) || imageUrls.length !== videoAd.scenes.length ||
      imageUrls.some(url => typeof url !== 'string' || !url)) {
    throw new Error('يجب تجهيز صورة صالحة لكل مشهد.');
  }

  const scenes = videoAd.scenes.map((scene: any, index: number) => {
    const time = String(scene.time || '');
    const match = time.match(/(\d+)\s*[-–]\s*(\d+)/);
    const duration = match
      ? Number(match[2]) - Number(match[1])
      : Number(scene.duration || 3);

    if (!Number.isFinite(duration) || duration < 2 || duration > 30) {
      throw new Error('مدة أحد مشاهد الإعلان غير صالحة.');
    }

    return {
      image_url: imageUrls[index],
      duration,
      caption: String(
        scene.screenText || scene.voiceover || scene.visual || ''
      ).slice(0, 300),
    };
  });

  const totalDuration = scenes.reduce(
    (sum: number, scene: any) => sum + scene.duration,
    0
  );

  if (totalDuration > 180) {
    throw new Error('مدة الفيديو تتجاوز الحد المسموح.');
  }

  const { data, error } = await supabase.functions.invoke('video-proxy', {
    body: {
      action: 'generate',
      title: String(videoAd.hook || videoAd.title || 'إعلان محتواي'),
      scenes,
    },
  });

  if (error) throw new Error(await getFunctionErrorMessage(error, 'تعذر إرسال طلب الفيديو.'));

  if (!data?.job_id) {
    throw new Error(data?.error || 'لم تُرجع خدمة الفيديو معرّف المهمة.');
  }

  return data;
}

export async function getAgnesVideoStatus(jobId: string) {
  const { data, error } = await supabase.functions.invoke('video-proxy', {
    body: { action: 'status', jobId },
  });

  if (error) throw new Error(await getFunctionErrorMessage(error, 'تعذر معرفة حالة الفيديو.'));
  return data;
}

export async function uploadCommonsSceneImage(imageUrl: string) {
  const { data, error } = await supabase.functions.invoke('video-proxy', {
    body: { action: 'upload-scene-image', imageUrl },
  });

  if (error) throw new Error(await getFunctionErrorMessage(error, 'تعذر رفع صورة المشهد.'));
  if (!data?.path) throw new Error(data?.error || 'لم يُحفظ ملف صورة المشهد.');
  return data.path as string;
}
