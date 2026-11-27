import React, { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import { Image } from 'expo-image';
import { useLocalSearchParams } from 'expo-router';
import { Card, ErrorText, Heading, Muted, Screen } from '../../components/ui';
import { getCampaign } from '../../services/savedContents';
import { getStudioImageUrls } from '../../services/adStudioStorage';

import VideoPreview from '../../components/VideoPreview';
import { Colors } from '../../theme/colors';

export default function WorkDetailsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [item, setItem] = useState<any>(null);
  const [imageUrls, setImageUrls] = useState<string[]>([]);
  const [videoSource, setVideoSource] = useState<any>(null);
  const [videoLoading, setVideoLoading] = useState(false);
  const [videoError, setVideoError] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    async function load() {
      if (!id) return;

      setItem(null);
      setImageUrls([]);
      setVideoSource(null);
      setVideoError('');
      setError('');

      try {
        const campaign = await getCampaign(String(id));
        if (!active) return;

        setItem(campaign);

        const videoAd = campaign.video_ad;
        const paths = videoAd?.studio?.imagePaths;

        if (Array.isArray(paths) && paths.length) {
          try {
            const urls = await getStudioImageUrls(paths);
            if (active) setImageUrls(urls);
          } catch {
            if (active) setImageUrls([]);
          }
        }

        const savedVideo = videoAd?.studio?.video;
        const videoUrl = savedVideo?.videoUrl;
        const status = String(savedVideo?.status ?? '').toLowerCase();

        if (status === 'completed' && videoUrl) {
          if (active) setVideoSource({ uri: videoUrl });
        }
      } catch (e: any) {
        if (active) setError(e.message || 'تعذر تحميل العمل.');
      }
    }

    load();

    return () => {
      active = false;
    };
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
  const savedVideo = studio?.video;
  const videoStatus = String(savedVideo?.status ?? '').toLowerCase();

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

          {videoLoading && (
            <Card>
              <Muted>جارٍ استرجاع فيديو الإعلان...</Muted>
            </Card>
          )}

          {videoStatus === 'processing' && (
            <Card>
              <Muted>فيديو الإعلان قيد المعالجة.</Muted>
            </Card>
          )}

          {!!videoError && (
            <Card>
              <ErrorText>{videoError}</ErrorText>
            </Card>
          )}

          {videoSource && <VideoPreview source={videoSource} />}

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
