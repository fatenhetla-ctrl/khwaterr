import VideoPreview from '../components/VideoPreview';
import { createAgnesVideo, getAgnesVideoStatus, uploadCommonsSceneImage } from '../services/generateVideo';
import { getCampaign, updateCampaignVideo } from '../services/savedContents';
import React, { useState } from 'react';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { Text, TouchableOpacity, View, Linking } from 'react-native';
import { ActionButton, Card, ErrorText, Field, Heading, Muted, Screen } from '../components/ui';
import { generateContent } from '../services/generateContent';
import { saveGeneratedContent } from '../services/savedContents';
import {
  uploadStudioImages,
  deleteStudioImages,
  getStudioImageUrls,
} from '../services/adStudioStorage';
import { Colors } from '../theme/colors';
import { searchCommonsImages, type CommonsImage } from '../services/commonsImages';

export default function StudioScreen() {
  const [business, setBusiness] = useState('');
  const [product, setProduct] = useState('');
  const [description, setDescription] = useState('');
  const [audience, setAudience] = useState('');
  const [platform, setPlatform] = useState('إنستغرام');
  const [tone, setTone] = useState('حماسي');
  const [ratio, setRatio] = useState('9:16 عمودي');
  const [mode, setMode] = useState('تلقائي');
  const [images, setImages] = useState<string[]>([]);
  const [sceneImages, setSceneImages] = useState<Record<number, { uri: string; source: 'remote' | 'local' }>>({});
  const [sceneSearchResults, setSceneSearchResults] = useState<Record<number, CommonsImage[]>>({});
  const [searchingScene, setSearchingScene] = useState<number | null>(null);
  const [result, setResult] = useState<any>(null);
  const [campaignId, setCampaignId] = useState<string | null>(null);
  const [videoSource, setVideoSource] = useState<any>(null);
  const [videoBusy, setVideoBusy] = useState(false);

  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  async function chooseImages() {
    setError('');
    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        throw new Error('اسمح للتطبيق بالوصول إلى الصور أولاً.');
      }

      const remaining = 5 - images.length;
      if (remaining <= 0) {
        throw new Error('وصلت إلى الحد الأقصى: خمس صور.');
      }

      const picked = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsMultipleSelection: true,
        selectionLimit: remaining,
        quality: 0.85,
      });

      if (!picked.canceled) {
        const next = picked.assets.map(asset => asset.uri);
        setImages(current => [...current, ...next].slice(0, 5));
      }
    } catch (e: any) {
      setError(e.message || 'تعذر اختيار الصور.');
    }
  }

  function removeImage(uri: string) {
    setImages(current => current.filter(item => item !== uri));
  }

  async function searchScene(index: number, visual?: string, screenText?: string) {
    setSearchingScene(index);
    setError('');
    try {
      const query = [product, visual, screenText].filter(Boolean).join(' ');
      const results = await searchCommonsImages(query);
      setSceneSearchResults(current => ({ ...current, [index]: results }));
      setMessage(results.length
        ? `تم العثور على ${results.length} صور للمشهد ${index + 1}.`
        : `لم نعثر على صور للمشهد ${index + 1}. جرّب وصفاً آخر.`
      );
    } catch (e: any) {
      setError(e.message || 'تعذر البحث عن صور المشهد.');
    } finally {
      setSearchingScene(null);
    }
  }

  async function chooseSceneImage(index: number) {
    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        throw new Error('اسمح للتطبيق بالوصول إلى الصور أولاً.');
      }

      const picked = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsMultipleSelection: false,
        quality: 0.85,
      });

      if (!picked.canceled && picked.assets[0]) {
        setSceneImages(current => ({
          ...current,
          [index]: { uri: picked.assets[0].uri, source: 'local' },
        }));
      }
    } catch (e: any) {
      setError(e.message || 'تعذر اختيار صورة المشهد.');
    }
  }

  async function createAd() {
    setBusy(true);
    setError('');
    setMessage('');
    setResult(null);

    let uploaded: string[] = [];

    try {
      if (!business.trim() || !product.trim() ||
          !description.trim() || !audience.trim()) {
        throw new Error('أكمل بيانات النشاط والمنتج والوصف والجمهور.');
      }

      const input = {
        business,
        product,
        description,
        audience,
        platform,
        goal: 'إنشاء إعلان تسويقي',
        tone,
        ratio,
        mode,
      };

      const generated = await generateContent(input);

      if (images.length) {
        uploaded = await uploadStudioImages(images);
      }

      const originalVideoAd = generated.videoAd ?? generated.video_ad ?? null;
      const resultWithStudio = {
        ...generated,
        videoAd: {
          content: originalVideoAd,
          studio: {
            platform,
            tone,
            ratio,
            mode,
            imagePaths: uploaded,
          },
        },
      };

      try {
        const savedCampaign = await saveGeneratedContent(input, resultWithStudio);
        setCampaignId(savedCampaign.id);
        setVideoSource(null);
      } catch (saveError) {
        if (uploaded.length) {
          await deleteStudioImages(uploaded).catch(() => {});
        }
        throw saveError;
      }

      setSceneImages({});
      setSceneSearchResults({});
      setResult(generated);
      setMessage('تم إنشاء الإعلان وحفظ الحملة في أعمالك.');
    } catch (e: any) {
      setError(e.message || 'تعذر إنشاء الإعلان.');
    } finally {
      setBusy(false);
    }
  }


  async function createVideo() {
    if (!result || !campaignId) {
      setError('أنشئ الإعلان واحفظ الحملة أولاً.');
      return;
    }

    const videoAd = result.videoAd ?? result.video_ad;
    const scenes = videoAd?.scenes;

    if (!Array.isArray(scenes) || !scenes.length) {
      setError('سيناريو الإعلان لا يحتوي على مشاهد صالحة.');
      return;
    }

    setVideoBusy(true);
    setError('');
    setMessage('جارٍ تجهيز صور المشاهد وإرسال طلب الفيديو...');

    try {
      const campaign = await getCampaign(campaignId);
      const productPaths = campaign?.video_ad?.studio?.imagePaths;

      if (!Array.isArray(productPaths) || !productPaths.length) {
        throw new Error('لم يتم العثور على صور المنتج المحفوظة للحملة.');
      }

      const scenePaths = await Promise.all(
        scenes.map(async (_scene: any, index: number) => {
          // المشهد الأول يحتفظ دائماً بصورة المنتج الأساسية المختارة من الهاتف.
          if (index === 0) {
            return productPaths[0];
          }

          const selected = sceneImages[index];

          if (!selected) {
            return productPaths[index % productPaths.length];
          }

          if (selected.source === 'remote') {
            return await uploadCommonsSceneImage(selected.uri);
          }

          const uploaded = await uploadStudioImages([selected.uri]);
          if (!uploaded.length) {
            throw new Error(`تعذر رفع صورة المشهد ${index + 1}.`);
          }
          return uploaded[0];
        })
      );

      const imageUrls = await getStudioImageUrls(scenePaths);

      if (imageUrls.length !== scenes.length) {
        throw new Error('تعذر تجهيز صورة صالحة لكل مشهد.');
      }

      const job = await createAgnesVideo(videoAd, imageUrls);
      const jobId = job.job_id;

      await updateCampaignVideo(campaignId, {
        jobId,
        status: 'processing',
      });

      setMessage('بدأ إنتاج الفيديو. جارٍ متابعة الحالة...');

      let completedData: any = null;

      for (let attempt = 0; attempt < 90; attempt++) {
        await new Promise(resolve => setTimeout(resolve, 5000));

        const statusData = await getAgnesVideoStatus(jobId);
        const status = String(statusData?.status ?? '').toLowerCase();

        if (status === 'completed' || status === 'done' || status === 'success') {
          completedData = statusData;
          break;
        }

        if (status === 'failed' || status === 'error') {
          throw new Error(statusData?.error || 'تعذر إنشاء الفيديو لدى خدمة الإنتاج.');
        }
      }

      if (!completedData) {
        throw new Error('ما زال الفيديو قيد المعالجة. يمكنك المحاولة لاحقاً.');
      }

      if (!completedData.video_url) {
        throw new Error('اكتمل التصيير، لكن خدمة الفيديو لم تُرجع رابط الفيديو.');
      }

      await updateCampaignVideo(campaignId, {
        jobId,
        status: 'completed',
        videoUrl: completedData.video_url,
        storagePath: completedData.storage_path || null,
      });

      setVideoSource({ uri: completedData.video_url });
      setMessage('اكتمل فيديو الإعلان وحُفظ رابط تشغيله في الحملة.');
    } catch (e: any) {
      setError(e.message || 'تعذر إنشاء فيديو الإعلان.');
      setMessage('');
    } finally {
      setVideoBusy(false);
    }
  }

  function ChoiceGroup({
    title,
    items,
    selected,
    onSelect,
  }: {
    title: string;
    items: string[];
    selected: string;
    onSelect: (value: string) => void;
  }) {
    return (
      <View style={{ gap: 9 }}>
        <Text style={{ color: Colors.text, fontSize: 14, fontWeight: '800', textAlign: 'right' }}>
          {title}
        </Text>
        <View style={{ flexDirection: 'row-reverse', flexWrap: 'wrap', gap: 8 }}>
          {items.map(item => {
            const active = selected === item;
            return (
              <TouchableOpacity
                key={item}
                activeOpacity={0.8}
                onPress={() => onSelect(item)}
                style={{
                  borderWidth: 1,
                  borderColor: active ? Colors.primary : Colors.border,
                  borderRadius: 20,
                  paddingVertical: 9,
                  paddingHorizontal: 13,
                  backgroundColor: active ? Colors.light : Colors.background,
                }}
              >
                <Text style={{
                  color: active ? Colors.primary : Colors.muted,
                  fontSize: 12,
                  fontWeight: '800',
                }}>
                  {item}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>
    );
  }

  function output(title: string, value: any) {
    if (!value) return null;
    const body = Array.isArray(value)
      ? value.map((item, index) =>
          `${index + 1}. ${typeof item === 'string' ? item : JSON.stringify(item)}`
        ).join('\n\n')
      : typeof value === 'string' ? value : JSON.stringify(value, null, 2);

    return (
      <Card key={title}>
        <Text style={{ color: Colors.dark, fontSize: 17, fontWeight: '800', textAlign: 'right' }}>
          {title}
        </Text>
        <Text selectable style={{ color: Colors.text, textAlign: 'right', lineHeight: 25 }}>
          {body}
        </Text>
      </Card>
    );
  }

  return (
    <Screen>
      <Heading>استوديو الإعلانات</Heading>
      <Muted>جهّز إعلانك وحدد المنصة والأسلوب والصور.</Muted>

      <Card>
        <Field label="اسم النشاط" value={business} onChangeText={setBusiness} />
        <Field label="المنتج أو الخدمة" value={product} onChangeText={setProduct} />
        <Field label="وصف الإعلان" value={description} onChangeText={setDescription} multiline />
        <Field label="الجمهور المستهدف" value={audience} onChangeText={setAudience} />
        <ChoiceGroup
          title="منصة الإعلان"
          items={['فيسبوك', 'إنستغرام', 'تيك توك', 'واتساب']}
          selected={platform}
          onSelect={setPlatform}
        />
        <ChoiceGroup
          title="أسلوب الإعلان"
          items={['حماسي', 'احترافي', 'بسيط', 'فاخر']}
          selected={tone}
          onSelect={setTone}
        />
        <ChoiceGroup
          title="مقاس الفيديو"
          items={['9:16 عمودي', '1:1 مربع', '16:9 أفقي']}
          selected={ratio}
          onSelect={setRatio}
        />
        <ChoiceGroup
          title="طريقة العمل"
          items={['تلقائي', 'مختلط', 'يدوي']}
          selected={mode}
          onSelect={setMode}
        />

        <ActionButton
          title={`اختيار الصور (${images.length}/5)`}
          secondary
          onPress={chooseImages}
          disabled={busy || images.length >= 5}
        />

        {images.length > 0 && (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 9 }}>
            {images.map(uri => (
              <View key={uri} style={{ width: '30%', gap: 5 }}>
                <Image
                  source={{ uri }}
                  style={{ width: '100%', height: 95, borderRadius: 10 }}
                  contentFit="cover"
                />
                <TouchableOpacity onPress={() => removeImage(uri)} disabled={busy}>
                  <Text style={{ color: Colors.danger, textAlign: 'center' }}>إزالة</Text>
                </TouchableOpacity>
              </View>
            ))}
          </View>
        )}

        <ActionButton title="إنشاء الإعلان وحفظه" onPress={createAd} loading={busy} />
      </Card>

      {!!message && <Text style={{ color: Colors.primary, textAlign: 'right' }}>{message}</Text>}
      {!!error && <ErrorText>{error}</ErrorText>}

      {result && (
        <>
          <Heading>نتيجة الإعلان</Heading>
          {output('فكرة الحملة', result.campaignIdea ?? result.campaign_idea)}
          {output('عبارات الجذب', result.hooks)}
          {output('العناوين', result.titles)}
          {output('المنشورات', result.posts)}
          {output('أفكار الفيديو', result.videoIdeas ?? result.video_ideas)}
          {output('الردود على العملاء', result.customerReplies ?? result.customer_replies)}
          {output('نص الإعلان', result.videoAd ?? result.video_ad)}
          {(result.videoAd ?? result.video_ad)?.scenes?.map((scene: any, index: number) => (
            <Card key={`scene-${index}`}>
              <Text style={{ color: Colors.dark, fontSize: 18, fontWeight: '800', textAlign: 'right' }}>
                المشهد {index + 1}{scene.time ? ` · ${scene.time}` : ''}
              </Text>

              {!!scene.visual && (
                <Text style={{ color: Colors.text, textAlign: 'right', lineHeight: 24 }}>
                  الصورة: {scene.visual}
                </Text>
              )}
              {!!scene.screenText && (
                <Text style={{ color: Colors.text, textAlign: 'right', lineHeight: 24 }}>
                  النص على الشاشة: {scene.screenText}
                </Text>
              )}
              {!!scene.voiceover && (
                <Text style={{ color: Colors.text, textAlign: 'right', lineHeight: 24 }}>
                  التعليق الصوتي: {scene.voiceover}
                </Text>
              )}

              {index === 0 ? (
                <Text style={{ color: Colors.primary, textAlign: 'right', lineHeight: 24 }}>
                  صورة المنتج الأساسية المختارة من الهاتف ستظهر دائماً في هذا المشهد.
                </Text>
              ) : (
                <>
                  {sceneImages[index] && (
                    <Image
                      source={{ uri: sceneImages[index].uri }}
                      style={{ width: '100%', height: 180, borderRadius: 12 }}
                      contentFit="cover"
                    />
                  )}

                  <ActionButton
                    title={searchingScene === index ? 'جارٍ البحث...' : 'البحث عن صور للمشهد'}
                    secondary
                    onPress={() => searchScene(index, scene.visual, scene.screenText)}
                    loading={searchingScene === index}
                  />
                  <ActionButton
                    title="اختيار صورة من الهاتف"
                    secondary
                    onPress={() => chooseSceneImage(index)}
                  />

                  {(sceneSearchResults[index] || []).map(item => (
                    <View
                      key={`${index}-${item.id}`}
                      style={{ gap: 7, paddingVertical: 10, borderTopWidth: 1, borderTopColor: Colors.border }}
                    >
                      <Image
                        source={{ uri: item.imageUrl }}
                        style={{ width: '100%', height: 150, borderRadius: 10, backgroundColor: '#E8EFEF' }}
                        contentFit="cover"
                        cachePolicy="none"
                        onLoad={() => console.log('[Mohtaway] Image loaded:', item.id)}
                        onError={(event) => {
                          console.warn('[Mohtaway] Image load failed:', item.imageUrl, event.error);
                          setError('تعذر تحميل صورة المشهد: ' + event.error);
                        }}
                      />
                      <Text style={{ color: Colors.text, textAlign: 'right' }}>
                        {item.title.replace(/^File:/, '')}
                      </Text>
                      <Text style={{ color: Colors.muted, textAlign: 'right' }}>
                        الترخيص: {item.license}
                      </Text>
                      <Text style={{ color: Colors.muted, textAlign: 'right' }}>
                        المؤلف: {item.author}
                      </Text>
                      <ActionButton
                        title="استخدام هذه الصورة"
                        onPress={() => setSceneImages(current => ({
                          ...current,
                          [index]: { uri: item.imageUrl, source: 'remote' },
                        }))}
                      />
                      {!!item.pageUrl && (
                        <TouchableOpacity onPress={() => Linking.openURL(item.pageUrl)}>
                          <Text style={{ color: Colors.primary, textAlign: 'center' }}>
                            صفحة المصدر والترخيص
                          </Text>
                        </TouchableOpacity>
                      )}
                    </View>
                  ))}
                </>
              )}
            </Card>
          ))}

          <ActionButton
            title="إنشاء فيديو الإعلان"
            onPress={createVideo}
            loading={videoBusy}
          />
          {videoSource && <VideoPreview source={videoSource} />}
        </>
      )}
    </Screen>
  );
}