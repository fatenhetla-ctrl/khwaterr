import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useVideoPlayer, VideoView } from 'expo-video';

export default function VideoPreview({ source }: { source: any }) {
  const player = useVideoPlayer(source, p => {
    p.loop = false;
    p.play();
  });

  return (
    <View style={styles.container}>
      <Text style={styles.title}>فيديو الإعلان</Text>
      <VideoView player={player} style={styles.video} nativeControls contentFit="contain" />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { marginTop: 20, marginBottom: 24 },
  title: { fontSize: 18, fontWeight: 'bold', marginBottom: 10, color: '#222' },
  video: { width: '100%', aspectRatio: 9 / 16, backgroundColor: '#000', borderRadius: 12 },
});
