import React, { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import { Image } from 'expo-image';
import { useLocalSearchParams } from 'expo-router';
import { Card, ErrorText, Heading, Muted, Screen } from '../../components/ui';
import { getCampaign } from '../../services/savedContents';
import { getStudioImageUrls } from '../../services/adStudioStorage';
import { Colors } from '../../theme/colors';

export default function WorkDetailsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [item, setItem] = useState<any>(null);
  const [imageUrls, setImageUrls] = useState<string[]>([]);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    async function load() {
      if (!id) return;

      try {
        const campaign = await getCampaign(String(id));
        if (!active) return;

        setItem(campaign);

        const videoAd = campaign.video_ad;
        const paths = videoAd?.studio?.imagePaths;

        if (Array.isArray(paths) && paths.length) {
          const urls = await getStudioImageUrls(paths);
          if (active) setImageUrls(urls);
        }
      } catch (e: any) {
        if (active) setError(e.message || 'تعذر تحميل العمل.');
      }
    }

    load();
    return () => { active = false; };
  }, [id]);

  function section(title: string, value: any) {
    if (!value) return null;

    const body = Array.isArray(value)
      ? value.map((v, i) =>
          `${i + 1}. ${typeof v === 'string' ? v : JSON.stringify(v)}`
        ).join('\n\n')
      : typeof value === 'string'
        ? value
        : JSON.stringify(value, null, 2);

    return (
      <Card key={title}>
        <Text style={{
          color: Colors.dark,
          fontWeight: '800',
          textAlign: 'right',
          fontSize: 17,
        }}>{title}</Text>
        <Text selectable style={{
          color: Colors.text,
          textAlign: 'right',
          lineHeight: 25,
        }}>{body}</Text>
      </Card>
    );
  }

  const videoAd = item?.video_ad;
  const studio = videoAd?.studio;
  const adContent = videoAd?.content ?? videoAd;

  return (
    <Screen>
      <Heading>تفاصيل العمل</Heading>

      {!item && !error && <Muted>جارٍ تحميل العمل...</Muted>}
      {!!error && <ErrorText>{error}</ErrorText>}

      {item && (
        <>
          <Card>
            <Heading>{item.business || 'المحتوى'}</Heading>
            <Muted>{item.product}</Muted>
            <Muted>{item.platform}</Muted>
          </Card>

          {studio && (
            <Card>
              <Heading>إعدادات الإعلان</Heading>
              <Muted>المنصة: {studio.platform}</Muted>
              <Muted>النبرة: {studio.tone}</Muted>
              <Muted>المقاس: {studio.ratio}</Muted>
              <Muted>النوع: {studio.mode}</Muted>
            </Card>
          )}

          {imageUrls.length > 0 && (
            <Card>
              <Heading>صور الحملة</Heading>
              <View style={{ gap: 10 }}>
                {imageUrls.map((url, index) => (
                  <Image
                    key={`${index}-${url}`}
                    source={{ uri: url }}
                    style={{ width: '100%', height: 220, borderRadius: 12 }}
                    contentFit="contain"
                  />
                ))}
              </View>
            </Card>
          )}

          {section('فكرة الحملة', item.campaign_idea)}
          {section('عبارات الجذب', item.hooks)}
          {section('العناوين', item.titles)}
          {section('المنشورات', item.posts)}
          {section('أفكار الفيديو', item.video_ideas)}
          {section('الردود على العملاء', item.customer_replies)}
          {section('الإعلان', adContent)}
        </>
      )}
    </Screen>
  );
}
