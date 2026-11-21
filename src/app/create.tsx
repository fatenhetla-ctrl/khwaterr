import React, { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { router } from 'expo-router';
import { ActionButton, Card, ErrorText, Field, Heading, Muted, Screen } from '../components/ui';
import { generateContent } from '../services/generateContent';
import { saveGeneratedContent } from '../services/savedContents';
import { supabase } from '../lib/supabase';
import { Colors } from '../theme/colors';

const DRAFT_KEY = '@mohtaway/create-draft-v1';

export default function CreateScreen() {
  const [business, setBusiness] = useState('');
  const [product, setProduct] = useState('');
  const [description, setDescription] = useState('');
  const [audience, setAudience] = useState('');
  const [platform, setPlatform] = useState('إنستغرام');
  const [goal, setGoal] = useState('زيادة المبيعات');
  const [result, setResult] = useState<any>(null);
  const [busy, setBusy] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  useEffect(() => {
    (async () => {
      try {
        const draft = await AsyncStorage.getItem(DRAFT_KEY);
        if (draft) {
          const d = JSON.parse(draft);
          setBusiness(d.business ?? '');
          setProduct(d.product ?? '');
          setDescription(d.description ?? '');
          setAudience(d.audience ?? '');
          setPlatform(d.platform ?? 'إنستغرام');
          setGoal(d.goal ?? 'زيادة المبيعات');
          return;
        }
        const { data } = await supabase.auth.getUser();
        if (data.user) {
          const { data: profile } = await supabase.from('profiles')
            .select('business_name,business_description,products_services,target_audience')
            .eq('id', data.user.id).maybeSingle();
          if (profile) {
            setBusiness(profile.business_name ?? '');
            setDescription(profile.business_description ?? '');
            setProduct(profile.products_services ?? '');
            setAudience(profile.target_audience ?? '');
          }
        }
      } catch {}
    })();
  }, []);

  useEffect(() => {
    AsyncStorage.setItem(DRAFT_KEY, JSON.stringify({
      business, product, description, audience, platform, goal,
    })).catch(() => {});
  }, [business, product, description, audience, platform, goal]);

  async function create() {
    setBusy(true); setError(''); setMessage(''); setResult(null);
    try {
      if (!business.trim() || !product.trim() || !description.trim() || !audience.trim()) {
        throw new Error('أكمل بيانات النشاط والمنتج والوصف والجمهور أولاً.');
      }
      const input = { business, product, description, audience, platform, goal };
      const generated = await generateContent(input);
      setResult(generated);
      setMessage('تم إنشاء المحتوى.');
    } catch (e: any) { setError(e.message || 'تعذر إنشاء المحتوى.'); }
    finally { setBusy(false); }
  }

  async function save() {
    setSaving(true); setError(''); setMessage('');
    try {
      await saveGeneratedContent({ business, product, audience, platform }, result);
      setMessage('تم حفظ المحتوى في أعمالك.');
    } catch (e: any) { setError(e.message || 'تعذر حفظ المحتوى.'); }
    finally { setSaving(false); }
  }

  function section(title: string, value: any) {
    if (!value) return null;
    const text = Array.isArray(value) ? value.map((x, i) =>
      typeof x === 'string' ? `${i + 1}. ${x}` : `${i + 1}. ${JSON.stringify(x)}`
    ).join('\n\n') : typeof value === 'string' ? value : JSON.stringify(value, null, 2);
    return (
      <Card key={title}>
        <Text style={{ color: Colors.dark, fontWeight: '800', fontSize: 17, textAlign: 'right' }}>{title}</Text>
        <Text selectable style={{ color: Colors.text, textAlign: 'right', lineHeight: 25 }}>{text}</Text>
      </Card>
    );
  }

  return (
    <Screen>
      <Heading>إنشاء محتوى</Heading>
      <Muted>أدخل تفاصيل نشاطك للحصول على محتوى تسويقي مناسب.</Muted>
      <Card>
        <Field label="اسم النشاط التجاري" value={business} onChangeText={setBusiness} />
        <Field label="المنتج أو الخدمة" value={product} onChangeText={setProduct} />
        <Field label="وصف المنتج أو الخدمة" value={description} onChangeText={setDescription} multiline />
        <Field label="الجمهور المستهدف" value={audience} onChangeText={setAudience} />
        <Field label="المنصة" value={platform} onChangeText={setPlatform} />
        <Field label="هدف المحتوى" value={goal} onChangeText={setGoal} />
        <ActionButton title="إنشاء المحتوى" onPress={create} loading={busy} />
      </Card>

      {!!message && <Text style={{ color: Colors.primary, textAlign: 'right' }}>{message}</Text>}
      {!!error && <ErrorText>{error}</ErrorText>}

      {result && (
        <>
          <Heading>النتائج</Heading>
          {section('فكرة الحملة', result.campaignIdea ?? result.campaign_idea)}
          {section('عبارات الجذب', result.hooks)}
          {section('العناوين', result.titles)}
          {section('المنشورات', result.posts)}
          {section('أفكار الفيديو', result.videoIdeas ?? result.video_ideas)}
          {section('الردود على العملاء', result.customerReplies ?? result.customer_replies)}
          {section('الإعلان المرئي', result.videoAd ?? result.video_ad)}
          <ActionButton title="حفظ في أعمالي" onPress={save} loading={saving} />
          <ActionButton title="الانتقال إلى أعمالي" secondary onPress={() => router.push('/my-works')} />
        </>
      )}
    </Screen>
  );
}
