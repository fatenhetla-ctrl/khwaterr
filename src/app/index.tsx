import React from 'react';
import { useRouter } from 'expo-router';
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  StatusBar,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Colors } from '../theme/colors';

export default function HomeScreen() {
  const router = useRouter();

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="dark-content" />
      <View style={styles.container}>
        <Text style={styles.logo}>محتواي</Text>
        <View style={styles.hero}>
          <Text style={styles.title}>أنشئ محتواك</Text>
          <Text style={styles.subtitle}>اختر الأداة المناسبة لمشروعك.</Text>
          <Pressable style={styles.button} onPress={() => router.push('/create')}>
            <Text style={styles.buttonText}>إنشاء محتوى نصي ←</Text>
          </Pressable>
          <Pressable style={styles.studioButton} onPress={() => router.push('/studio')}>
            <Text style={styles.studioButtonText}>استوديو الإعلانات المرئية ←</Text>
          </Pressable>
          <Pressable style={styles.promptButton} onPress={() => router.push('/prompt-studio')}>
            <Text style={styles.promptButtonText}>استوديو توليد البرومبت ←</Text>
          </Pressable>
        </View>
      </View>
      <View style={styles.bottomBar}>
        <View style={styles.tab}>
          <Text style={styles.activeIcon}>⌂</Text>
          <Text style={styles.activeText}>الرئيسية</Text>
        </View>
        <Pressable style={styles.tab} onPress={() => router.push('/my-works')}>
          <Text style={styles.icon}>▤</Text>
          <Text style={styles.tabText}>أعمالي</Text>
        </Pressable>
        <Pressable style={styles.tab} onPress={() => router.push('/account')}>
          <Text style={styles.icon}>☻</Text>
          <Text style={styles.tabText}>حسابي</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },
  container: { flex: 1, padding: 22, paddingTop: 18 },
  logo: { color: Colors.dark, fontSize: 25, fontWeight: '900', textAlign: 'right' },
  hero: { flex: 1, justifyContent: 'center', alignItems: 'stretch' },
  title: { color: Colors.dark, fontSize: 29, fontWeight: '900', textAlign: 'right' },
  subtitle: { color: Colors.muted, fontSize: 14, textAlign: 'right', marginTop: 9 },
  button: { backgroundColor: Colors.primary, borderRadius: 15, padding: 17, alignItems: 'center', marginTop: 25 },
  buttonText: { color: '#FFFFFF', fontSize: 16, fontWeight: '800' },
  studioButton: { backgroundColor: Colors.light, borderColor: Colors.primary, borderWidth: 1, borderRadius: 15, padding: 17, alignItems: 'center', marginTop: 12 },
  studioButtonText: { color: Colors.primary, fontSize: 16, fontWeight: '800' },
  promptButton: { backgroundColor: Colors.primary, borderRadius: 15, padding: 17, alignItems: 'center', marginTop: 12 },
  promptButtonText: { color: '#FFFFFF', fontSize: 16, fontWeight: '800' },
  bottomBar: { backgroundColor: Colors.surface, borderTopWidth: 1, borderTopColor: Colors.border, flexDirection: 'row-reverse', justifyContent: 'space-around', paddingTop: 10, paddingBottom: 9 },
  tab: { alignItems: 'center', minWidth: 65, gap: 3 },
  icon: { fontSize: 22, color: Colors.muted },
  activeIcon: { fontSize: 23, color: Colors.primary, fontWeight: '900' },
  tabText: { fontSize: 10, color: Colors.muted },
  activeText: { fontSize: 10, color: Colors.primary, fontWeight: '800' },
});
