import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Stack } from 'expo-router';
import { useVideoPlayer, VideoView } from 'expo-video';

export default function VideoPreview() {
  const player = useVideoPlayer(require('../../assets/video-preview.mp4'), p => {
    p.loop = true;
    p.play();
  });

  return (
    <View style={styles.container}>
      <Stack.Screen options={{ title: 'معاينة الفيديو' }} />
      <Text style={styles.title}>محتواي</Text>
      <VideoView
        player={player}
        style={styles.video}
        nativeControls
        contentFit="contain"
      />
      <Text style={styles.caption}>الفيديو التجريبي</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#101810', justifyContent: 'center', padding: 16 },
  title: { color: '#fff', fontSize: 24, textAlign: 'center', marginBottom: 20, fontWeight: 'bold' },
  video: { width: '100%', aspectRatio: 16 / 9, backgroundColor: '#000' },
  caption: { color: '#fff', textAlign: 'center', marginTop: 16, fontSize: 16 },
});
