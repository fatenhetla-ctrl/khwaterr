import React, { useState } from 'react';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { Text, TouchableOpacity, View } from 'react-native';
import { ActionButton, Card, ErrorText, Field, Heading, Muted, Screen } from '../components/ui';
import { generateContent } from '../services/generateContent';
import { saveGeneratedContent } from '../services/savedContents';
import {
  uploadStudioImages,
  deleteStudioImages,
} from '../services/adStudioStorage';
import { Colors } from '../theme/colors';

export default function StudioScreen() {
  const [business, setBusiness] = useState('');
  const [product, setProduct] = useState('');
  const [description, setDescription] = useState('');
  const [audience, setAudience] = useState('');
  const [platform, setPlatform] = useState('إنستغرام');
  const [tone, setTone] = useState('احترافي');
  const [ratio, setRatio] = useState('4:5');
  const [mode, setMode] = useState('إعلان صورة');
  const [images, setImages] = useState<string[]>([]);
  const [result, setResult] = useState<any>(null);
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
        await saveGeneratedContent(input, resultWithStudio);
      } catch (saveError) {
        if (uploaded.length) {
          await deleteStudioImages(uploaded).catch(() => {});
        }
        throw saveError;
      }

      setResult(generated);
      setMessage('تم إنشاء الإعلان وحفظ الحملة في أعمالك.');
    } catch (e: any) {
      setError(e.message || 'تعذر إنشاء الإعلان.');
    } finally {
      setBusy(false);
    }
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
        <Field label="المنصة" value={platform} onChangeText={setPlatform} />
        <Field label="نبرة الإعلان" value={tone} onChangeText={setTone} />
        <Field label="مقاس التصميم" value={ratio} onChangeText={setRatio} />
        <Field label="نوع الإعلان" value={mode} onChangeText={setMode} />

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
        </>
      )}
    </Screen>
  );
}
